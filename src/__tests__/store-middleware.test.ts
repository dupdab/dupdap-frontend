import { act } from '@testing-library/react';

// Mock the store module so we can control middleware behavior per test.
// The real store is imported dynamically after setting up mocks.

describe('Zustand store middleware', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetModules();
  });

  it('persists state to localStorage via persist middleware', async () => {
    const { useStore } = await import('@/store/useStore');

    act(() => {
      useStore.setState({ theme: 'dark' });
    });

    const persisted = localStorage.getItem('app-store');
    expect(persisted).not.toBeNull();
    const parsed = JSON.parse(persisted as string);
    expect(parsed.state.theme).toBe('dark');
  });

  it('does not break the store when devtools middleware is active in test env', async () => {
    const { useStore } = await import('@/store/useStore');

    expect(() => {
      act(() => {
        useStore.setState({ theme: 'light' });
      });
    }).not.toThrow();

    expect(useStore.getState().theme).toBe('light');
  });

  it('rehydrates correctly with partial stored state', async () => {
    localStorage.setItem(
      'app-store',
      JSON.stringify({ state: { theme: 'dark' }, version: 0 })
    );

    const { useStore } = await import('@/store/useStore');

    // Allow persist rehydration to settle.
    await act(async () => {
      await Promise.resolve();
    });

    const state = useStore.getState();
    expect(state.theme).toBe('dark');
    // Unspecified fields should retain their defaults.
    expect(state).toHaveProperty('sidebarOpen');
  });
});
