import { describe, it, expect, beforeEach, vi } from 'vitest';

// Capture the storage option passed to zustand's persist middleware.
const persistMock = vi.fn((config: unknown) => config);

vi.mock('zustand/middleware', () => ({
  persist: (config: unknown, options: unknown) => {
    persistMock(config, options);
    return config;
  },
  createJSONStorage: (getStorage: () => Storage) => ({ getStorage }),
}));

const sessionStorageMock = { name: 'sessionStorage' } as unknown as Storage;
const localStorageMock = { name: 'localStorage' } as unknown as Storage;

vi.stubGlobal('sessionStorage', sessionStorageMock);
vi.stubGlobal('localStorage', localStorageMock);

const getPersistStorage = () => {
  const call = persistMock.mock.calls[persistMock.mock.calls.length - 1];
  const options = call?.[1] as { storage?: { getStorage?: () => Storage } } | undefined;
  return options?.storage?.getStorage?.();
};

describe('auth store persistence', () => {
  beforeEach(() => {
    persistMock.mockClear();
    vi.resetModules();
  });

  it('uses sessionStorage when "Stay logged in" is not checked', async () => {
    await import('./auth');
    expect(getPersistStorage()).toBe(sessionStorageMock);
  });

  it('uses localStorage when "Stay logged in" is checked', async () => {
    localStorage.setItem('stayLoggedIn', 'true');
    await import('./auth');
    expect(getPersistStorage()).toBe(localStorageMock);
    localStorage.removeItem('stayLoggedIn');
  });
});
