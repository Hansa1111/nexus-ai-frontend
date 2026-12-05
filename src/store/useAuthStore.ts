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
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  setHydrated: (hydrated: boolean) => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  fetchMe: () => Promise<User | null>;
  logout: () => void;
  clearError: () => void;
}

let inFlightFetchMe: Promise<User | null> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isHydrated: false,
      isLoading: false,
      error: null,

      setHydrated: (hydrated) => set({ isHydrated: hydrated }),

      clearError: () => set({ error: null }),

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post<ApiSuccessResponse<AuthResponseData>>(
            "/auth/login",
            credentials
          );
          const { token, user } = response.data.data;
          set({ token, user, isLoading: false, error: null });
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
          set({ token, user, isLoading: false, error: null });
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
        if (!token) return null;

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
            set({ user, isLoading: false, error: null });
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
              set({
                user: null,
                token: null,
                isLoading: false,
                error: message,
              });
              disconnectSocket();
              useWorkspaceStore.getState().reset();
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
        inFlightFetchMe = null;
        disconnectSocket();
        useWorkspaceStore.getState().reset();
        set({ user: null, token: null, isLoading: false, error: null });
      },
    }),
    {
      name: "nexusai-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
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

