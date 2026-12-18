import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type MerchantRole = 'owner' | 'admin' | 'staff';

export type PlanStatus = 'active' | 'trial' | 'past_due' | 'canceled';

/**
 * Non-sensitive fields that are safe to persist to browser storage.
 * Sensitive PII (business address, phone number, bank details) must NEVER
 * be persisted and should be fetched on-demand from the server.
 */
export interface PersistedMerchantProfile {
  merchantId: string | null;
  displayName: string | null;
  role: MerchantRole | null;
  planStatus: PlanStatus | null;
}

/**
 * Full merchant profile including sensitive PII. Kept in memory only and
 * populated via `fetchSensitiveProfile` on demand.
 */
export interface SensitiveMerchantProfile {
  businessAddress?: string;
  phoneNumber?: string;
  bankDetails?: {
    accountName?: string;
    accountNumber?: string;
    routingNumber?: string;
  };
}

export interface MerchantState extends PersistedMerchantProfile {
  sensitiveProfile: SensitiveMerchantProfile | null;
  setProfile: (profile: Partial<PersistedMerchantProfile>) => void;
  fetchSensitiveProfile: (merchantId: string) => Promise<void>;
  clearSensitiveProfile: () => void;
  reset: () => void;
}

const initialState: PersistedMerchantProfile = {
  merchantId: null,
  displayName: null,
  role: null,
  planStatus: null,
};

export const useMerchantStore = create<MerchantState>()(
  persist(
    (set) => ({
      ...initialState,
      sensitiveProfile: null,
      setProfile: (profile) =>
        set((state) => ({
          merchantId: profile.merchantId ?? state.merchantId,
          displayName: profile.displayName ?? state.displayName,
          role: profile.role ?? state.role,
          planStatus: profile.planStatus ?? state.planStatus,
        })),
      fetchSensitiveProfile: async (merchantId) => {
        const response = await fetch(`/api/merchants/${merchantId}/profile`);
        if (!response.ok) {
          throw new Error('Failed to fetch merchant profile');
        }
        const data = (await response.json()) as SensitiveMerchantProfile;
        set({ sensitiveProfile: data });
      },
      clearSensitiveProfile: () => set({ sensitiveProfile: null }),
      reset: () => set({ ...initialState, sensitiveProfile: null }),
    }),
    {
      name: 'merchant-profile',
      storage: createJSONStorage(() => localStorage),
      // Only persist non-sensitive identifiers. PII is never written to storage.
      partialize: (state): PersistedMerchantProfile => ({
        merchantId: state.merchantId,
        displayName: state.displayName,
        role: state.role,
        planStatus: state.planStatus,
      }),
    }
  )
);
