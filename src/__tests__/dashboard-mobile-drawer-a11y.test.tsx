/**
 * Issue #356: the dashboard's mobile off-canvas drawer (the `md:hidden` aside
 * rendered when `mobileNavOpen` is true) had a click-to-close backdrop but no
 * focus trap, no focus move into the drawer on open, and no Escape handler —
 * unlike the app's own Modal/ConfirmDialog components.
 *
 * Issue #993: add explicit coverage for the drawer's open/close state
 * management (hamburger opens, close button closes, route change closes,
 * Escape closes).
 *
 * Issue #980: icon-only buttons must expose a descriptive accessible name
 * (aria-label) so screen readers don't announce just "button".
 *
 * These tests mount the real layout and assert the drawer behaves as a modal:
 *   - focus moves into the drawer when it opens
 *   - Tab / Shift+Tab cycle within the drawer instead of escaping to the page
 *   - focus is restored to the hamburger button on close
 *   - Escape closes the drawer
 *   - backdrop click closes the drawer
 */
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DashboardLayout from '@/app/dashboard/layout';
import { useAuthStore } from '@/lib/store';

const mockPush = vi.fn();
const mockPathname = vi.fn(() => '/dashboard');

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  usePathname: () => mockPathname(),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    onClick,
  }: {
    children: React.ReactNode;
    href: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  }) => <a href={href} onClick={onClick}>{children}</a>,
}));

vi.mock('@/lib/store');
const mockUseAuthStore = vi.mocked(useAuthStore);

function stubAuth() {
  const state = {
    token: 'valid-token',
    merchant: {
      id: 'm1',
      email: 'a@b.c',
      businessName: 'Acme Corp',
      status: 'active',
    },
    hasHydrated: true,
    logout: vi.fn(),
    setAuth: vi.fn(),
    _setHasHydrated: vi.fn(),
  };
  mockUseAuthStore.mockImplementation(
    (selector?: (s: typeof state) => unknown) =>
      selector
        ? (selector(state) as ReturnType<typeof useAuthStore>)
        : (state as never)
  );
}

/** The mobile drawer is the element with role="dialog" (aria-label "Navigation"). */
function drawer() {
  return screen.getByRole('dialog', { name: 'Navigation' });
}

/** Focusable elements inside the drawer, in DOM order. */
function drawerFocusables() {
  return Array.from(
    drawer().querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
  );
}

function openDrawer() {
  render(
    <DashboardLayout>
      <div data-testid="child-content">Content</div>
    </DashboardLayout>
  );
  const hamburger = screen.getByLabelText('Open navigation');
  hamburger.focus();
  fireEvent.click(hamburger);
  return hamburger;
}

/**
 * Issue #980: an icon-only button has no visible text content, so it must
 * carry an aria-label (or aria-labelledby) to give screen readers context.
 * Returns the buttons that are missing an accessible name.
 */
function iconOnlyButtonsMissingLabel(root: ParentNode = document) {
  const buttons = Array.from(root.querySelectorAll<HTMLElement>('button'));
  return buttons.filter((btn) => {
    const hasVisibleText = (btn.textContent ?? '').trim().length > 0;
    const hasAriaLabel = (btn.getAttribute('aria-label') ?? '').trim().length > 0;
    const hasAriaLabelledBy =
      (btn.getAttribute('aria-labelledby') ?? '').trim().length > 0;
    const hasTitle = (btn.getAttribute('title') ?? '').trim().length > 0;
    return !hasVisibleText && !hasAriaLabel && !hasAriaLabelledBy && !hasTitle;
  });
}

describe('DashboardLayout — mobile nav drawer focus management (#356)', () => {
  beforeEach(() => {
    mockPathname.mockReturnValue('/dashboard');
    vi.clearAllMocks();
    document.body.style.overflow = 'visible';
    stubAuth();
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = 'visible';
  });

  it('does not render the drawer until it is opened', () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('exposes the drawer as a modal dialog', () => {
    openDrawer();
    expect(drawer()).toHaveAttribute('aria-modal', 'true');
  });

  it('moves focus into the drawer when it opens', () => {
    openDrawer();
    expect(drawer().contains(document.activeElement)).toBe(true);
  });

  it('traps Tab so focus cannot escape the drawer into the page behind it', () => {
    openDrawer();
    const focusables = drawerFocusables();
    const last = focusables[focusables.length - 1];
    last.focus();
    expect(document.activeElement).toBe(last);

    // Tab from the last element wraps back inside the drawer.
    fireEvent.keyDown(document, { key: 'Tab', code: 'Tab' });
    expect(drawer().contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(focusables[0]);
  });

  it('traps Shift+Tab so focus cannot escape backwards out of the drawer', () => {
    openDrawer();
    const focusables = drawerFocusables();
    focusables[0].focus();

    fireEvent.keyDown(document, { key: 'Tab', code: 'Tab', shiftKey: true });
    expect(drawer().contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(focusables[focusables.length - 1]);
  });

  it('closes the drawer immediately when a navigation link is clicked', () => {
    openDrawer();
    const paymentsLink = drawer().querySelector<HTMLAnchorElement>(
      'a[href="/dashboard/payments"]'
    );

    fireEvent.click(paymentsLink!);

    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('closes the drawer when the pathname changes', () => {
    const view = render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
    fireEvent.click(screen.getByLabelText('Open navigation'));
    expect(drawer()).toBeInTheDocument();

    mockPathname.mockReturnValue('/dashboard/payments');
    view.rerender(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );

    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('closes the drawer on Escape', () => {
    openDrawer();
    expect(drawer()).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('restores focus to the hamburger button after the drawer closes', () => {
    const hamburger = openDrawer();
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    expect(document.activeElement).toBe(hamburger);
  });

  it('closes the drawer on backdrop click', () => {
    openDrawer();
    // The backdrop is the drawer wrapper's first child.
    const backdrop =
      drawer().parentElement!.querySelector<HTMLElement>('.bg-black\\/40');
    fireEvent.click(backdrop!);
    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('closes the drawer via its close button', () => {
    openDrawer();
    // sidebarContent is shared with the (always-rendered, CSS-hidden) desktop
    // sidebar, so scope the query to the drawer instance.
    const closeButton = drawer().querySelector<HTMLElement>(
      '[aria-label="Close navigation"]'
    )!;
    fireEvent.click(closeButton);
    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
  });

  it('locks body scroll while the drawer is open and restores it on close', () => {
    openDrawer();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    expect(document.body.style.overflow).toBe('visible');
  });

  it('ignores Escape when the drawer is already closed', () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Navigation' })
    ).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe('DashboardLayout — icon-only buttons have accessible names (#980)', () => {
  beforeEach(() => {
    mockPathname.mockReturnValue('/dashboard');
    vi.clearAllMocks();
    document.body.style.overflow = 'visible';
    stubAuth();
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = 'visible';
  });

  it('gives the hamburger button an accessible name', () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
    expect(screen.getByLabelText('Open navigation')).toBeInTheDocument();
  });

  it('gives the drawer close button an accessible name', () => {
    openDrawer();
    expect(
      drawer().querySelector('[aria-label="Close navigation"]')
    ).not.toBeNull();
  });

  it('does not render any icon-only button without an accessible name', () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
    expect(iconOnlyButtonsMissingLabel()).toEqual([]);
  });

  it('does not render any icon-only button without an accessible name inside the open drawer', () => {
    openDrawer();
    expect(iconOnlyButtonsMissingLabel(drawer())).toEqual([]);
  });
});
