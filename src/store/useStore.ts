import { create } from 'zustand';
import { persist, createJSONStorage, devtools } from 'zustand/middleware';

export interface StoreState {
  count: number;
  user: string | null;
  increment: () => void;
  decrement: () => void;
  setUser: (user: string | null) => void;
  reset: () => void;
}

const initialState = {
  count: 0,
  user: null as string | null,
};

export const useStore = create<StoreState>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,
        increment: () => set((state) => ({ count: state.count + 1 }), false, 'increment'),
        decrement: () => set((state) => ({ count: state.count - 1 }), false, 'decrement'),
        setUser: (user) => set({ user }, false, 'setUser'),
        reset: () => set(initialState, false, 'reset'),
      }),
      {
        name: 'app-store',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({ count: state.count, user: state.user }),
      }
    ),
    { name: 'AppStore' }
  )
);
