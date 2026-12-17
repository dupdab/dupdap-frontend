import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock next/navigation so we can assert navigation attempts and control the router.
const pushMock = vi.fn();
const replaceMock = vi.fn();
const backMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    back: backMock,
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/dashboard/notifications',
  useSearchParams: () => new URLSearchParams(),
}));

// The notifications preferences page is expected to expose unsaved-change
// detection. Import it lazily so the mock above is applied first.
import NotificationsPreferencesPage from '@/app/dashboard/notifications/page';

describe('Notifications preferences unsaved-changes flow', () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    backMock.mockReset();
  });

  it('shows a confirmation dialog when navigating away with unsaved changes', async () => {
    render(<NotificationsPreferencesPage />);

    // Make an unsaved change to a preference control.
    const toggle = await screen.findByRole('checkbox');
    fireEvent.click(toggle);

    // Attempt to navigate away via an in-page link.
    const awayLink = screen.getByRole('link', { name: /dashboard/i });
    fireEvent.click(awayLink);

    // A confirmation dialog should be presented.
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
  });

  it('discards changes and navigates when confirming', async () => {
    render(<NotificationsPreferencesPage />);

    const toggle = await screen.findByRole('checkbox');
    fireEvent.click(toggle);

    const awayLink = screen.getByRole('link', { name: /dashboard/i });
    fireEvent.click(awayLink);

    const confirmButton = await screen.findByRole('button', {
      name: /discard|leave|confirm/i,
    });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('keeps the user on the page with changes intact when cancelling', async () => {
    render(<NotificationsPreferencesPage />);

    const toggle = await screen.findByRole('checkbox');
    const initialChecked = (toggle as HTMLInputElement).checked;
    fireEvent.click(toggle);
    expect((toggle as HTMLInputElement).checked).toBe(!initialChecked);

    const awayLink = screen.getByRole('link', { name: /dashboard/i });
    fireEvent.click(awayLink);

    const cancelButton = await screen.findByRole('button', {
      name: /cancel|stay/i,
    });
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Navigation must not have occurred and the unsaved change must remain.
    expect(pushMock).not.toHaveBeenCalled();
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(
      !initialChecked,
    );
  });
});
