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
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  fetchMe: () => Promise<User | null>;
  logout: () => void;
  clearError: () => void;
}

const AUTH_STORAGE_KEY = "nexusai-auth";

const writeSessionToken = (token: string | null): void => {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem("token", token);
    } else {
      window.sessionStorage.removeItem("token");
    }
  } catch {
    // Ignore storage access errors in private mode
  }
};

const clearSessionAuthStorage = (): void => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem("token");
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    // Clean up legacy unscoped localStorage keys if present
    window.localStorage.removeItem("token");
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem("nexus_active_workspace_id");
    window.localStorage.removeItem("nexus_workspace_cache_v1");
  } catch {
    // Ignore storage access errors in private mode
  }
};

export const hasStoredAuthToken = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    if (window.sessionStorage.getItem("token")) return true;
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { state?: { token?: string | null } };
    return Boolean(parsed?.state?.token);
  } catch {
    return false;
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

      completeHydration: (hasToken) =>
        set({
          isAuthenticated: hasToken,
          isHydrated: true,
          isLoading: false,
        }),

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
          writeSessionToken(token);

          set({
            token,
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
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
          writeSessionToken(token);

          set({
            token,
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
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
        const token = get().token;
        if (!token) {
          set({ isAuthenticated: false, isLoading: false });
          return null;
        }

        if (inFlightFetchMe) {
          return inFlightFetchMe;
        }

        const hasCachedUser = Boolean(get().user);
        if (!hasCachedUser) {
          set({ isLoading: true, error: null });
        }

        const request = (async (): Promise<User | null> => {
          try {
            const response = await api.get<ApiSuccessResponse<{ user: User }>>(
              "/auth/me"
            );
            const { user } = response.data.data;
            set({
              user,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            return user;
          } catch (err) {
            const message = getApiErrorMessage(err, "Session expired");
            const isUnauthorized =
              typeof err === "object" &&
              err !== null &&
              "response" in err &&
              (err as { response?: { status?: number } }).response?.status ===
                401;

            if (isUnauthorized || !hasCachedUser) {
              const prevUserId = get().user?.id ?? null;
              clearSessionAuthStorage();
              disconnectSocket();
              useWorkspaceStore.getState().reset(prevUserId, {
                clearPersistedCache: true,
              });
              set({
                user: null,
                token: null,
                isAuthenticated: false,
                isLoading: false,
                error: message,
              });
              return null;
            }

            set({ isLoading: false });
            return get().user;
          } finally {
            inFlightFetchMe = null;
          }
        })();

        inFlightFetchMe = request;
        return request;
      },

      logout: () => {
        const previousToken = get().token;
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
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const hasToken = Boolean(state.token);
        writeSessionToken(state.token ?? null);
        state.completeHydration(hasToken);
      },
    }
  )
);

registerApiAuthHandlers({
  getToken: () => useAuthStore.getState().token,
  onUnauthorized: () => {
    useAuthStore.getState().logout();
  },
});
