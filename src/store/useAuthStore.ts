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
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  fetchMe: () => Promise<User | null>;
  logout: () => void;
  clearError: () => void;
}

const AUTH_STORAGE_KEY = "nexusai-auth";
const STORAGE_KEYS_TO_CLEAR = [
  "token",
  AUTH_STORAGE_KEY,
  "nexus_active_workspace_id",
  "nexus_workspace_cache_v1",
] as const;

const clearAuthAndWorkspaceStorage = (): void => {
  if (typeof window === "undefined") return;
  try {
    for (const key of STORAGE_KEYS_TO_CLEAR) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in private mode
  }
};

export const hasStoredAuthToken = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem("token")) return true;
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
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

      clearError: () => set({ error: null }),

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<ApiSuccessResponse<AuthResponseData>>(
            "/auth/login",
            credentials
          );
          const { token, user } = response.data.data;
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
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<ApiSuccessResponse<AuthResponseData>>(
            "/auth/register",
            credentials
          );
          const { token, user } = response.data.data;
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
              clearAuthAndWorkspaceStorage();
              disconnectSocket();
              useWorkspaceStore.getState().reset();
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
        inFlightFetchMe = null;

        // 1. Immediately disconnect real-time socket & wipe client state/storage
        disconnectSocket();
        clearAuthAndWorkspaceStorage();
        useWorkspaceStore.getState().reset();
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
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const hasToken = Boolean(state.token);
        state.setHydrated(true);
        if (!hasToken) {
          state.setLoading(false);
        }
        // Keep isAuthenticated synced with persisted token
        useAuthStore.setState({
          isAuthenticated: hasToken,
          isHydrated: true,
          isLoading: false,
        });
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
