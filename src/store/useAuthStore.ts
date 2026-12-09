import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api, getApiErrorMessage, registerApiAuthHandlers } from "@/lib/api";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import type { ApiSuccessResponse, User } from "@/types";
import { useWorkspaceStore } from "./useWorkspaceStore";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

interface AuthResponseData {
  token: string;
  user: User;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  setHydrated: (hydrated: boolean) => void;
  setLoading: (loading: boolean) => void;
  completeHydration: (hasToken: boolean) => void;
  clearAuthState: () => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  fetchMe: () => Promise<User | null>;
  logout: () => void;
  clearError: () => void;
}

const AUTH_STORAGE_KEY = "nexusai-auth";

export const getStoredAuthToken = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("token");
    const trimmed = raw?.trim() ?? "";
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
};

export const hasStoredAuthToken = (): boolean => Boolean(getStoredAuthToken());

const writeSessionAuth = (token: string | null, user?: User | null): void => {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem("token", token);
    } else {
      window.sessionStorage.removeItem("token");
    }

    if (user !== undefined) {
      if (user) {
        window.sessionStorage.setItem("user", JSON.stringify(user));
      } else {
        window.sessionStorage.removeItem("user");
      }
    }
  } catch {
    // Ignore storage access errors in private mode
  }
};

const clearSessionAuthStorage = (): void => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem("token");
    window.sessionStorage.removeItem("user");
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    // Clean up any legacy unscoped localStorage keys
    window.localStorage.removeItem("token");
    window.localStorage.removeItem("user");
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem("nexus_active_workspace_id");
    window.localStorage.removeItem("nexus_workspace_cache_v1");
  } catch {
    // Ignore storage access errors in private mode
  }
};

let inFlightFetchMe: Promise<User | null> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isHydrated: false,
      isLoading: false,
      error: null,

      setHydrated: (hydrated) => set({ isHydrated: hydrated }),

      setLoading: (loading) => set({ isLoading: loading }),

      completeHydration: () => {
        // Strict source of truth: token MUST exist in sessionStorage.getItem('token')
        const storedToken = getStoredAuthToken();
        if (!storedToken) {
          clearSessionAuthStorage();
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isHydrated: true,
            isLoading: false,
          });
          return;
        }

        const currentUser = get().user;
        set({
          token: storedToken,
          // On hard reload, `user` is null in memory so `isAuthenticated` stays false until /api/auth/me verifies
          isAuthenticated: Boolean(currentUser),
          isHydrated: true,
          isLoading: false,
        });
      },

      clearAuthState: () => {
        const previousUserId = get().user?.id ?? null;
        inFlightFetchMe = null;
        disconnectSocket();
        clearSessionAuthStorage();
        useWorkspaceStore.getState().reset(previousUserId, {
          clearPersistedCache: false,
        });
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isHydrated: true,
          isLoading: false,
          error: null,
        });
      },

      clearError: () => set({ error: null }),

      login: async (credentials) => {
        const prevUserId = get().user?.id ?? null;
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<ApiSuccessResponse<AuthResponseData>>(
            "/auth/login",
            credentials
          );
          const { token, user } = response.data.data;

          // Clear previous user's in-memory workspace/board state immediately so roles never flash
          disconnectSocket();
          useWorkspaceStore.getState().reset(prevUserId, {
            clearPersistedCache: false,
          });
          writeSessionAuth(token, user);

          set({
            token,
            user,
            isAuthenticated: true,
            isHydrated: true,
            isLoading: false,
            error: null,
          });

          // Pre-hydrate cached workspace data & kick off workspace fetch in background
          const hasCachedWorkspace = useWorkspaceStore
            .getState()
            .hydrateFromCache(user.id);
          void useWorkspaceStore
            .getState()
            .fetchWorkspaces({ silent: hasCachedWorkspace })
            .catch(() => {});
          connectSocket(token);
        } catch (err) {
          const message = getApiErrorMessage(err, "Invalid email or password");
          set({ isLoading: false, error: message });
          throw new Error(message);
        }
      },

      register: async (credentials) => {
        const prevUserId = get().user?.id ?? null;
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<ApiSuccessResponse<AuthResponseData>>(
            "/auth/register",
            credentials
          );
          const { token, user } = response.data.data;

          disconnectSocket();
          useWorkspaceStore.getState().reset(prevUserId, {
            clearPersistedCache: false,
          });
          writeSessionAuth(token, user);

          set({
            token,
            user,
            isAuthenticated: true,
            isHydrated: true,
            isLoading: false,
            error: null,
          });

          const hasCachedWorkspace = useWorkspaceStore
            .getState()
            .hydrateFromCache(user.id);
          void useWorkspaceStore
            .getState()
            .fetchWorkspaces({ silent: hasCachedWorkspace })
            .catch(() => {});
          connectSocket(token);
        } catch (err) {
          const message = getApiErrorMessage(
            err,
            "Unable to create your account"
          );
          set({ isLoading: false, error: message });
          throw new Error(message);
        }
      },

      fetchMe: async () => {
        const storedToken = getStoredAuthToken();
        if (!storedToken) {
          get().clearAuthState();
          return null;
        }

        // Keep Zustand token synchronized with sessionStorage
        if (get().token !== storedToken) {
          set({ token: storedToken });
        }

        if (inFlightFetchMe) {
          return inFlightFetchMe;
        }

        const hasInMemoryUser = Boolean(get().user);
        if (!hasInMemoryUser) {
          set({ isLoading: true, error: null });
        }

        const request = (async (): Promise<User | null> => {
          try {
            const response = await api.get<ApiSuccessResponse<{ user: User }>>(
              "/auth/me",
              {
                headers: { Authorization: `Bearer ${storedToken}` },
              }
            );
            const { user } = response.data.data;

            // Abort if user signed out while request was in flight
            if (getStoredAuthToken() !== storedToken) {
              return null;
            }

            writeSessionAuth(storedToken, user);
            set({
              token: storedToken,
              user,
              isAuthenticated: true,
              isHydrated: true,
              isLoading: false,
              error: null,
            });
            return user;
          } catch (err) {
            const message = getApiErrorMessage(err, "Session expired");
            const prevUserId = get().user?.id ?? null;

            // Strict fail-closed: any 401/403 or verification failure clears sessionStorage and auth state
            clearSessionAuthStorage();
            disconnectSocket();
            useWorkspaceStore.getState().reset(prevUserId, {
              clearPersistedCache: true,
            });
            set({
              user: null,
              token: null,
              isAuthenticated: false,
              isHydrated: true,
              isLoading: false,
              error: message,
            });
            return null;
          } finally {
            inFlightFetchMe = null;
          }
        })();

        inFlightFetchMe = request;
        return request;
      },

      logout: () => {
        const previousToken = get().token ?? getStoredAuthToken();
        const previousUserId = get().user?.id ?? null;
        inFlightFetchMe = null;

        // 1. Immediately disconnect real-time socket & wipe this tab's session + user's workspace cache
        disconnectSocket();
        clearSessionAuthStorage();
        useWorkspaceStore.getState().reset(previousUserId, {
          clearPersistedCache: true,
        });
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          isHydrated: true,
          error: null,
        });

        // 2. Fire background logout notification without blocking redirect
        if (previousToken) {
          void api
            .post("/auth/logout", undefined, {
              headers: { Authorization: `Bearer ${previousToken}` },
              timeout: 3_000,
            })
            .catch(() => {});
        }
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      // Persist ONLY token so hard reloads always require GET /api/auth/me before setting `user` & `isAuthenticated`
      partialize: (state) => ({
        token: state.token,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const storedToken = getStoredAuthToken();
        state.completeHydration(Boolean(storedToken));
      },
    }
  )
);

registerApiAuthHandlers({
  getToken: () => getStoredAuthToken() ?? useAuthStore.getState().token,
  onUnauthorized: () => {
    useAuthStore.getState().logout();
  },
});
