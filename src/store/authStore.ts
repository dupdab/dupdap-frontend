import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type MerchantRole = 'merchant' | 'admin' | 'staff';

export type PlanStatus = 'active' | 'trial' | 'past_due' | 'canceled';

/**
 * Non-sensitive fields that are safe to persist to browser storage.
 * Sensitive PII (business address, phone number, bank details, etc.)
 * must NEVER be persisted and should be fetched on-demand.
 */
export interface PersistedProfile {
  merchantId: string | null;
  displayName: string | null;
  role: MerchantRole | null;
  planStatus: PlanStatus | null;
}

/**
 * Full merchant profile including sensitive PII.
 * Kept in memory only; never written to localStorage.
 */
export interface MerchantProfile extends PersistedProfile {
  businessAddress?: string;
  phoneNumber?: string;
  bankDetails?: {
    accountName?: string;
    accountNumber?: string;
    routingNumber?: string;
  };
}

export interface AuthState {
  // Persisted (non-sensitive)
  merchantId: string | null;
  displayName: string | null;
  role: MerchantRole | null;
  planStatus: PlanStatus | null;

  // In-memory only (sensitive PII, fetched on-demand)
  profile: MerchantProfile | null;
  profileLoading: boolean;
  profileError: string | null;

  setPersistedProfile: (profile: PersistedProfile) => void;
  setProfile: (profile: MerchantProfile | null) => void;
  setProfileLoading: (loading: boolean) => void;
  setProfileError: (error: string | null) => void;
  fetchProfile: (merchantId: string) => Promise<void>;
  clearAuth: () => void;
}

const initialPersisted: PersistedProfile = {
  merchantId: null,
  displayName: null,
  role: null,
  planStatus: null,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...initialPersisted,

      profile: null,
      profileLoading: false,
      profileError: null,

      setPersistedProfile: (profile) =>
        set({
          merchantId: profile.merchantId,
          displayName: profile.displayName,
          role: profile.role,
          planStatus: profile.planStatus,
        }),

      setProfile: (profile) => set({ profile }),
      setProfileLoading: (loading) => set({ profileLoading: loading }),
      setProfileError: (error) => set({ profileError: error }),

      fetchProfile: async (merchantId) => {
        set({ profileLoading: true, profileError: null });
        try {
          const res = await fetch(`/api/merchants/${merchantId}/profile`, {
            credentials: 'include',
          });
          if (!res.ok) {
            throw new Error(`Failed to fetch profile: ${res.status}`);
          }
          const data = (await res.json()) as MerchantProfile;
          set({ profile: data, profileLoading: false });
        } catch (err) {
          set({
            profileError:
              err instanceof Error ? err.message : 'Failed to fetch profile',
            profileLoading: false,
          });
        }
      },

      clearAuth: () =>
        set({
          ...initialPersisted,
          profile: null,
          profileLoading: false,
          profileError: null,
        }),
    }),
    {
      name: 'auth-profile',
      storage: createJSONStorage(() => localStorage),
      // Only persist non-sensitive fields. Sensitive PII (business address,
      // phone number, bank details) is intentionally excluded and fetched
      // on-demand via fetchProfile().
      partialize: (state): PersistedProfile => ({
        merchantId: state.merchantId,
        displayName: state.displayName,
        role: state.role,
        planStatus: state.planStatus,
      }),
    }
  )
);
