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
  AlertTriangle,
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

// API key expiry warning (#1025): show a dismissible banner when any key
// expires within this many days so merchants renew before hitting 401s.
const API_KEY_EXPIRY_WARNING_DAYS = 7;
const API_KEY_BANNER_DISMISSED_KEY = 'dashboard:api-key-expiry-banner-dismissed';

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

/**
 * Dismissible banner warning that an API key is about to expire (#1025).
 * Renders nothing when no key is within the warning window.
 */
function ApiKeyExpiryBanner({
  daysUntilExpiry,
  onDismiss,
}: {
  daysUntilExpiry: number | null;
  onDismiss: () => void;
}) {
  if (daysUntilExpiry === null) return null;
  const dayLabel = daysUntilExpiry <= 0 ? 'today' : `in ${daysUntilExpiry} ${daysUntilExpiry === 1 ? 'day' : 'days'}`;
  return (
    <div
      role="alert"
      className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">
        Your API key expires {dayLabel} —{' '}
        <Link
          href="/dashboard/settings#api-keys"
          className="font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-200"
        >
          Renew now
        </Link>
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss API key expiry warning"
        className="rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-900"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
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
  const [apiKeyBannerDismissed, setApiKeyBannerDismissed] = useState(false);

  // The admin authorization gate is shared with the admin layout so the
  // decision is made during render, not only by a redirect effect (#357).
  const adminStatus = useAdminGuard();
  useAdminRedirect(adminStatus);
  // The off-canvas mobile drawer is a modal surface: it reuses the shared
  // focus-trap so focus moves into the drawer on open, Tab cycles inside it,
  // and focus returns to the hamburger button on close (#356).
  const drawerRef = useFocusTrap<HTMLElement>(mobileNavOpen);
  const tutorialRef = useFocusTrap<HTMLDivElement>(tutorialOpen);

  // Restore the dismissed state for the API key expiry banner (#1025).
  useEffect(() => {
    try {
      if (window.localStorage.getItem(API_KEY_BANNER_DISMISSED_KEY) === '1') {
        setApiKeyBannerDismissed(true);
      }
    } catch {
      // localStorage may be unavailable (private mode); ignore.
    }
  }, []);

  // Compute the soonest API key expiry within the warning window (#1025).
  const daysUntilApiKeyExpiry = (() => {
    const keys = (merchant as { apiKeys?: Array<{ expiresAt?: string | null }> } | null)?.apiKeys;
    if (!keys || keys.length === 0) return null;
    const now = Date.now();
    let soonest: number | null = null;
    for (const key of keys) {
      if (!key?.expiresAt) continue;
      const expiresAt = new Date(key.expiresAt).getTime();
      if (Number.isNaN(expiresAt)) continue;
      const days = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));
      if (days <= API_KEY_EXPIRY_WARNING_DAYS && (soonest === null || days < soonest)) {
        soonest = days;
      }
    }
    return soonest;
  })();

  const handleDismissApiKeyBanner = () => {
    setApiKeyBannerDismissed(true);
    try {
      window.localStorage.setItem(API_KEY_BANNER_DISMISSED_KEY, '1');
    } catch {
      // localStorage may be unavailable (private mode); ignore.
    }
  };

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
  // This prevents both the blank-page flash and the premature r

/* … truncated 7938 chars — edit only what you need near the top … */
