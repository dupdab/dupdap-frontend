import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface MerchantMetadata {
  id: string;
  name: string;
  [key: string]: unknown;
}

export interface AuthState {
  token: string | null;
  merchant: MerchantMetadata | null;
  stayLoggedIn: boolean;
  setAuth: (token: string, merchant: MerchantMetadata | null, stayLoggedIn?: boolean) => void;
  setStayLoggedIn: (stayLoggedIn: boolean) => void;
  logout: () => void;
}

/**
 * Resolve the storage backend for persisted auth state.
 *
 * Security (#1015): auth state must not survive a browser restart unless the
 * user explicitly opted into "Stay logged in". When that option is off we use
 * sessionStorage; when it is on we use localStorage.
 */
export function resolveAuthStorage(stayLoggedIn: boolean): Storage {
  if (typeof window === 'undefined') {
    // SSR / non-browser environments: fall back to an in-memory no-op storage.
    return {
      length: 0,
      clear: () => {},
      getItem: () => null,
      key: () => null,
      removeItem: () => {},
      setItem: () => {},
    } as Storage;
  }
  return stayLoggedIn ? window.localStorage : window.sessionStorage;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      merchant: null,
      stayLoggedIn: false,
      setAuth: (token, merchant, stayLoggedIn) =>
        set((state) => ({
          token,
          merchant,
          stayLoggedIn: stayLoggedIn ?? state.stayLoggedIn,
        })),
      setStayLoggedIn: (stayLoggedIn) => set({ stayLoggedIn }),
      logout: () => set({ token: null, merchant: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() =>
        resolveAuthStorage(useAuthStore.getState().stayLoggedIn),
      ),
      partialize: (state) => ({
        token: state.token,
        merchant: state.merchant,
        stayLoggedIn: state.stayLoggedIn,
      }),
    },
  ),
);
