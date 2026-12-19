import React from 'react';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock next/navigation so we can assert navigation attempts and control the router.
const pushMock = vi.fn();
const replaceMock = vi.fn();
const backMock = vi.fn();
let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    back: backMock,
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

// The notifications preferences page is expected to expose unsaved-change
// detection. Import it lazily so the mock above is applied first.
import NotificationsPreferencesPage from '@/app/dashboard/notifications/page';
import DashboardLayout from '@/app/dashboard/layout';

const stubAuth = () => {
  vi.mock('@/lib/auth', () => ({
    useAuth: () => ({ user: { id: 'user-1', name: 'Test User' }, isLoading: false }),
  }));
};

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

describe('DashboardLayout — header quick-action menu (#1004)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/dashboard';
    stubAuth();
  });

  afterEach(cleanup);

  const renderDashboard = () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
  };

  it('renders the quick-action menu items when opened', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    const items = screen.getAllByRole('menuitem').map((el) => el.textContent?.trim());
    expect(items).toEqual(['Create payment', 'Copy payment link', 'View latest settlement']);
  });

  it('opens with Enter and closes with Escape, returning focus to the trigger', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('supports arrow-key navigation between menu items', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(trigger);

    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();

    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(items[1], { key: 'ArrowUp' });
    expect(items[0]).toHaveFocus();
  });
});

describe('DashboardLayout — sidebar nav aria-current (#976)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/dashboard';
    stubAuth();
  });

  afterEach(cleanup);

  const renderDashboard = () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
  };

  it('marks the active sidebar nav link with aria-current="page"', () => {
    renderDashboard();
    const nav = screen.getByRole('navigation');
    const links = Array.from(nav.querySelectorAll('a'));
    const activeLinks = links.filter((link) => link.getAttribute('aria-current') === 'page');

    expect(activeLinks).toHaveLength(1);
    expect(activeLinks[0]).toHaveAttribute('href', '/dashboard');
  });

  it('does not set aria-current on inactive sidebar nav links', () => {
    renderDashboard();
    const nav = screen.getByRole('navigation');
    const links = Array.from(nav.querySelectorAll('a'));
    const inactiveLinks = links.filter((link) => link.getAttribute('href') !== '/dashboard');

    expect(inactiveLinks.length).toBeGreaterThan(0);
    inactiveLinks.forEach((link) => {
      expect(link).not.toHaveAttribute('aria-current');
    });
  });
});
