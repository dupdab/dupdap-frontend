'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  Banknote,
  Settings,
  LogOut,
  Webhook,
  BarChart3,
  Menu,
  X,
  Shield,
  PlayCircle,
  Plus,
  Scale,
  Repeat,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { isAdmin } from '@/lib/auth';
import { isNavItemActive } from '@/lib/nav-active';
import { cn } from '@/lib/utils';
import { DashboardBreadcrumb } from '@/components/DashboardBreadcrumb';
import { SandboxModeBanner } from '@/components/SandboxModeBanner';
import { ThemeToggle } from '@/components/ThemeToggle';
import WhatsNewBanner from '@/components/WhatsNewBanner';
import { useLocale } from '@/lib/locale';
import { useAdminGuard, useAdminRedirect } from '@/lib/useAdminGuard';
import { useFocusTrap } from '@/lib/useFocusTrap';

declare global {
  interface Window {
    /**
     * Set by dashboard forms that have unsaved changes, so the layout can guard
     * browser-level navigation (reload, tab close, external link) (#349).
     */
    __dashboardHasUnsavedChanges?: boolean;
  }
}

const UNSAVED_CHANGES_MESSAGE =
  'You have unsaved changes. Are you sure you want to leave this page?';

// Merchant onboarding walkthrough (#582). The video covers registration
// through first payment; the transcript keeps it accessible.
const ONBOARDING_VIDEO_URL =
  'https://www.youtube.com/playlist?list=PLdupdup-onboarding';
const ONBOARDING_VIDEO_EMBED_URL =
  'https://www.youtube.com/embed/videoseries?list=PLdupdup-onboarding';
const ONBOARDING_TRANSCRIPT = [
  'Welcome to DupDub. In this walkthrough we take you from registration to your first payment.',
  'Step 1: Create your merchant account and verify your business details.',
  'Step 2: Connect your settlement bank account in Settings.',
  'Step 3: Create an API key and configure your webhook endpoint.',
  'Step 4: Send a test payment from the Payments page and confirm it appears in your dashboard.',
  'That is it — you are ready to accept live payments.',
];

/**
 * Convert an ISO 3166-1 alpha-2 country code into its Unicode regional
 * indicator flag emoji (e.g. NG -> 🇳🇬) (#1030). Returns null when the code
 * is missing or malformed so callers can fall back to the raw code.
 */
function countryCodeToFlag(countryCode?: string | null): string | null {
  const code = countryCode?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  const base = 0x1f1e6;
  return String.fromCodePoint(
    base + (code.charCodeAt(0) - 65),
    base + (code.charCodeAt(1) - 65)
  );
}

/**
 * Renders a country flag emoji next to the country name, falling back to the
 * raw country code when the emoji cannot be generated (#1030).
 */
function CountryFlag({
  countryCode,
  countryName,
}: {
  countryCode?: string | null;
  countryName?: string | null;
}) {
  const code = countryCode?.trim().toUpperCase();
  if (!code) return null;
  const flag = countryCodeToFlag(code);
  return (
    <span className="inline-flex items-center gap-1">
      {flag ? (
        <span aria-hidden="true">{flag}</span>
      ) : (
        <span className="text-xs font-medium">{code}</span>
      )}
      {countryName ? <span>{countryName}</span> : null}
    </span>
  );
}

function LoadingState() {
  return (
    <div
      role="status"
      className="min-h-screen flex items-center justify-center bg-gray-50"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="w-8 h-8 rounded-full border-4 border-brand-200 border-t-brand-600 animate-spin" />
    </div>
  );
}

/**
 * Merchant avatar shown in the dashboard nav (#553). Falls back to the first
 * letter of the business name when no avatar has been uploaded.
 */
function MerchantAvatar({
  avatarUrl,
  name,
  size = 'md',
}: {
  avatarUrl?: string | null;
  name?: string | null;
  size?: 'sm' | 'md';
}) {
  const dimension = size === 'sm' ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-base';
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name ? `${name} logo` : 'Merchant logo'}
        className={cn(
          dimension,
          'rounded-full object-cover border border-gray-200 dark:border-gray-700'
        )}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        dimension,
        'rounded-full flex items-center justify-center font-semibold bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200'
      )}
    >
      {initial}
    </span>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { merchant, logout, hasHydrated } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { t } = useLocale();
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // The admin authorization gate is shared with the admin layout so the
  // decision is made during render, not only by a redirect effect (#357).
  const adminStatus = useAdminGuard();
  useAdminRedirect(adminStatus);
  // The off-canvas mobile drawer is a modal surface: it reuses the shared
  // focus-trap so focus moves into the drawer on open, Tab cycles inside it,
  // and focus returns to the hamburger button on close (#356).
  const drawerRef = useFocusTrap<HTMLElement>(mobileNavOpen);
  const tutorialRef = useFocusTrap<HTMLDivElement>(tutorialOpen);
  const shortcutsRef = useFocusTrap<HTMLDivElement>(shortcutsOpen);

  // Escape closes the mobile drawer while it is open (#787).
  useEffect(() => {
    if (!mobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  // Nav items are derived inside the component so labels can be translated.
  const navItems = [
    {
      href: '/dashboard',
      label: t('nav.overview'),
      icon: LayoutDashboard,
      exact: true,
    },
    { href: '/dashboard/payments', label: t('nav.payments'), icon: CreditCard },
    { href: '/dashboard/disputes', label: 'Disputes', icon: Scale },
    { href: '/dashboard/recurring', label: 'Recurring', icon: Repeat },
    {
      href: '/dashboard/settlements',
      label: t('nav.settlements'),
      icon: Banknote,
    },
    {
      href: '/dashboard/analytics',
      label: t('nav.analytics'),
      icon: BarChart3,
    },
    { href: '/dashboard/webhooks', label: t('nav.webhooks'), icon: Webhook },
    { href: '/dashboard/settings', label: t('nav.settings'), icon: Settings },
    {
      href: '/dashboard/admin/settlements',
      label: t('nav.adminSettlements'),
      icon: Shield,
      adminOnly: true,
    },
  ];

  useEffect(() => {
    if (!hasHydrated) return;
    if (!merchant) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      // push (not replace) keeps the dashboard entry in history so a back
      // navigation lands on the page the user came from (#490).
      router.push(`/auth/login${next}`);
    }
  }, [hasHydrated, merchant, router, pathname]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  // Escape closes the mobile drawer, matching Modal.tsx / ConfirmDialog.tsx.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  // Escape closes the tutorial modal.
  useEffect(() => {
    if (!tutorialOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setTutorialOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [tutorialOpen]);

  // Escape closes the shortcuts help overlay (#956).
  useEffect(() => {
    if (!shortcutsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShortcutsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcutsOpen]);

  // Global keyboard shortcuts for common dashboard actions (#956).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      // Don't navigate with single-key shortcuts while a modal overlay is open.
      if (tutorialOpen || shortcutsOpen || mobileNavOpen) return;

      const key = event.key.toLowerCase();
      if (key === 'c') {
        event.preventDefault();
        router.push('/dashboard/payments/create');
        return;
      }
      if (key === 's') {
        event.preventDefault();
        router.push('/dashboard/settlements');
        return;
      }
      if (key === 'p') {
        event.preventDefault();
        router.push('/dashboard/payments');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, tutorialOpen, shortcutsOpen, mobileNavOpen]);

  // Prevent the page behind the drawer from scrolling while it is open.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileNavOpen]);

  // Warn before browser-level navigation (reload, tab close, external link)
  // while a form inside the dashboard has unsaved changes.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!window.__dashboardHasUnsavedChanges) return;
      event.preventDefault();
      event.returnValue = UNSAVED_CHANGES_MESSAGE;
      return UNSAVED_CHANGES_MESSAGE;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Show a neutral loading state while Zustand rehydrates from localStorage.
  // This prevents both the blank-page flash and the premature redirect.
  if (!hasHydrated) {
    return <LoadingState />;
  }

  if (!merchant) {
    return <LoadingState />;
  }

  const isOverviewPage = pathname === '/dashboard';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <SandboxModeBanner />
      <WhatsNewBanner />

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 h-14 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
          className="p-2 -ml-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/dashboard" className="font-semibold text-gray-900 dark:text-white">
          DupDub
        </Link>
        <div className="flex items-center gap-2">
          {isOverviewPage && (
            <Link
              href="/dashboard/payments/create"
              className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              <Plus className="w-4 h-4" />
              Create payment
            </Link>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="relative h-full w-72 max-w-[80vw] bg-white dark:bg-gray-900 shadow-xl flex flex-col"
          >
            <div className="flex items-center justify-between px-4 h-14 border-b border-gray-200 dark:border-gray-800">
              <span className="font-semibold text-gray-900 dark:text-white">DupDub</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems
                .filter((item) => !item.adminOnly || isAdmin(merchant))
                .map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(pathname, item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                        active
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
            </nav>
            <div className="border-t border-gray-200 dark:border-gray-800 p-3 space-y-2">
              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <PlayCircle className="w-4 h-4" />
                Getting started
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/auth/login');
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2 px-5 h-16 border-b border-gray-200 dark:border-gray-800">
            <Link href="/dashboard" className="font-semibold text-gray-900 dark:text-white">
              DupDub
            </Link>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {navItems
              .filter((item) => !item.adminOnly || isAdmin(merchant))
              .map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(pathname, item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                      active
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
          </nav>
          <div className="border-t border-gray-200 dark:border-gray-800 p-3 space-y-2">
            <div className="flex items-center gap-3 px-2 py-2">
              <MerchantAvatar avatarUrl={merchant.avatarUrl} name={merchant.businessName} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                  {merchant.businessName}
                </p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {merchant.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <PlayCircle className="w-4 h-4" />
              Getting started
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/auth/login');
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 lg:pl-64">
          <div className="sticky top-0 z-20 hidden lg:flex items-center justify-between gap-4 h-16 px-6 bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-200 dark:border-gray-800">
            <DashboardBreadcrumb />
            <div className="flex items-center gap-3">
              {isOverviewPage && (
                <Link
                  href="/dashboard/payments/create"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  <Plus className="w-4 h-4" />
                  Create payment
                </Link>
              )}
              <ThemeToggle />
            </div>
          </div>
          <main className="p-4 lg:p-6">{children}</main>
        </div>
      </div>

      {/* Onboarding tutorial modal */}
      {tutorialOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setTutorialOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={tutorialRef}
            role="dialog"
            aria-modal="true"
            aria-label="Getting started"
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-gray-900 p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Getting started
              </h2>
              <button
                type="button"
                onClick={() => setTutorialOpen(false)}
                aria-label="Close tutorial"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={ONBOARDING_VIDEO_EMBED_URL}
                title="DupDub onboarding walkthrough"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <a
              href={ONBOARDING_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline"
            >
              Open walkthrough in a new tab
            </a>
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Transcript
              </h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-300">
                {ONBOARDING_TRANSCRIPT.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard shortcuts help overlay (#956) */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShortcutsOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={shortcutsRef}
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            className="relative w-full max-w-md rounded-xl bg-white dark:bg-gray-900 p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Keyboard shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts help"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              Use these shortcuts from anywhere in the dashboard.
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              {[
                { key: 'C', description: 'Open Create Payment form' },
                { key: 'S', description: 'Go to Settlements' },
                { key: 'P', description: 'Go to Payments' },
                { key: '?', description: 'Show or hide this help' },
              ].map((shortcut) => (
                <li key={shortcut.key} className="flex items-center justify-between gap-4">
                  <span className="text-gray-700 dark:text-gray-200">{shortcut.description}</span>
                  <kbd className="inline-flex min-w-[2rem] items-center justify-center rounded border border-gray-300 bg-gray-50 px-2 py-1 font-mono text-xs font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
                    {shortcut.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
