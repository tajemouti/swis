import { ReactNode, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Download,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
  Leaf,
  MapPin,
  Menu,
  Moon,
  RotateCcw,
  Route,
  ShieldCheck,
  Sun,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { switchDemoRole } from '@/features/auth/authSlice';
import { dismissToast, pushToast, setLang, setSidebarOpen, toggleTheme } from '@/shared/uiSlice';
import { ALL_ROLES, RoleName } from '@/shared/types/swis';
import { getTranslations } from '@/shared/i18n/translations';
import { apiClient } from '@/services/apiClient';
import { fetchFleetData } from '@/features/vehicles/fleetSlice';
import { fetchContainers } from '@/features/containers/containersSlice';
import { fetchRoutes } from '@/features/routes-management/routesSlice';
import { fetchMaintenance } from '@/features/maintenance/maintenanceSlice';
import { fetchLivePositions, resetTrails } from '@/features/live-tracking/trackingSlice';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const dispatch = useAppDispatch();
  const { mode, user } = useAppSelector((s) => s.auth);
  const { theme, lang, sidebarOpen, toasts } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installPopoverOpen, setInstallPopoverOpen] = useState(false);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // PWA install prompt listener & standalone detection
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Auto-dismiss toasts after 3.8s
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => {
      dispatch(dismissToast(toasts[0].id));
    }, 3800);
    return () => clearTimeout(timer);
  }, [toasts, dispatch]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      setInstallPopoverOpen(false);
    } else {
      setInstallPopoverOpen((prev) => !prev);
    }
  };

  const handleResetDemo = () => {
    apiClient.resetDemo();
    dispatch(resetTrails());
    dispatch(fetchFleetData());
    dispatch(fetchContainers());
    dispatch(fetchRoutes());
    dispatch(fetchMaintenance());
    dispatch(fetchLivePositions());
    dispatch(pushToast({ type: 'info', text: t.topbar.resetDone }));
  };

  const navItems = [
    { to: '/', label: t.nav.commandCenter, icon: LayoutDashboard, end: true },
    { to: '/tracking', label: t.nav.liveTracking, icon: MapPin },
    { to: '/fleet', label: t.nav.fleetFuel, icon: Truck },
    { to: '/containers', label: t.nav.containers, icon: Trash2 },
    { to: '/routes', label: t.nav.routes, icon: Route },
    { to: '/maintenance', label: t.nav.maintenance, icon: Wrench },
  ];

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-eco-mist via-white to-eco-sky text-eco-forest dark:from-pine-950 dark:via-pine-950 dark:to-pine-900 dark:text-emerald-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-pine-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => dispatch(setSidebarOpen(false))}
        />
      )}

      {/* Daylight Eco-Civic Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 flex flex-col border-r border-emerald-200/80 dark:border-pine-700 bg-white/95 dark:bg-pine-900/95 backdrop-blur-md transition-transform duration-200 shadow-civic lg:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-emerald-100 dark:border-pine-700 bg-gradient-to-r from-emerald-50/70 to-sky-50/60 dark:from-pine-900 dark:to-pine-800/60">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="SWIS" className="w-9 h-9 rounded-xl shadow-xs" />
            <div>
              <div className="font-extrabold tracking-tight text-sm flex items-center gap-1.5 text-eco-forest dark:text-emerald-50">
                SWIS
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <Leaf className="w-2.5 h-2.5" />
                  Eco
                </span>
              </div>
              <div className="text-[11px] text-eco-muted dark:text-emerald-200/70 leading-tight">
                {t.brandSubtitle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dispatch(setSidebarOpen(false))}
            className="lg:hidden p-1.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-pine-800"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => dispatch(setSidebarOpen(false))}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-sky-600 text-white shadow-civic'
                      : 'text-eco-muted dark:text-emerald-100/80 hover:bg-emerald-50/80 dark:hover:bg-pine-800 hover:text-emerald-800 dark:hover:text-emerald-200'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Active RBAC Profile Card */}
        <div className="p-3 border-t border-emerald-100 dark:border-pine-700">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-sky-50 dark:from-pine-800 dark:to-pine-800/70 border border-emerald-200/70 dark:border-pine-700">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="truncate">{user.role.replace(/_/g, ' ')}</span>
            </div>
            <div className="text-xs font-semibold mt-1 truncate text-eco-forest dark:text-emerald-50">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-[11px] text-eco-muted dark:text-emerald-200/70 mt-0.5 font-mono">
              {user.permissions.length} {t.topbar.permsCount}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 min-h-16 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/70 dark:border-pine-700 bg-white/85 dark:bg-pine-900/90 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(setSidebarOpen(true))}
              className="lg:hidden p-2 rounded-xl border border-emerald-200 dark:border-pine-700 hover:bg-emerald-50 dark:hover:bg-pine-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Honest Mode Pill */}
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                mode === 'live'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                  : 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  mode === 'live' ? 'bg-emerald-500 animate-pulse' : 'bg-sky-500 animate-pulse'
                }`}
              />
              <Activity className="w-3.5 h-3.5" />
              <span>{mode === 'live' ? t.topbar.liveApi : t.topbar.demoMode}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Instant RBAC Role Switcher */}
            <label className="flex items-center gap-1.5 text-xs bg-eco-mist dark:bg-pine-800 border border-emerald-200/80 dark:border-pine-700 rounded-xl px-3 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline text-eco-muted dark:text-emerald-200/70">
                {t.topbar.roleLabel}:
              </span>
              <select
                value={user.role}
                onChange={(e) => {
                  const nextRole = e.target.value as RoleName;
                  dispatch(switchDemoRole(nextRole));
                  dispatch(
                    pushToast({
                      type: 'info',
                      text: `RBAC: ${nextRole.replace(/_/g, ' ')}`,
                    }),
                  );
                }}
                aria-label="Switch RBAC role"
                className="bg-transparent font-bold text-xs text-eco-forest dark:text-emerald-50 focus:outline-none cursor-pointer"
              >
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role} className="bg-white dark:bg-pine-900">
                    {role.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </label>

            {/* Reset Demo Data */}
            {mode === 'demo' && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-sky-200 dark:border-pine-700 bg-sky-50/60 dark:bg-pine-800 text-sky-800 dark:text-sky-300 hover:bg-sky-100/80 dark:hover:bg-pine-700 transition-colors"
                title={t.topbar.resetDemo}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.topbar.resetDemo}</span>
              </button>
            )}

            {/* EN / FR Switcher */}
            <div className="inline-flex rounded-xl border border-emerald-200/80 dark:border-pine-700 overflow-hidden text-xs font-bold">
              <button
                type="button"
                onClick={() => dispatch(setLang('en'))}
                className={`px-2.5 py-1.5 transition-colors ${
                  lang === 'en'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-pine-800 text-eco-muted dark:text-emerald-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => dispatch(setLang('fr'))}
                className={`px-2.5 py-1.5 transition-colors ${
                  lang === 'fr'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-pine-800 text-eco-muted dark:text-emerald-200'
                }`}
              >
                FR
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-800 hover:bg-emerald-50 dark:hover:bg-pine-700 transition-colors"
              aria-label="Toggle theme"
              title={theme === 'dark' ? 'Switch to Eco Daylight' : 'Switch to Deep Pine Dark'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-emerald-700" />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>

        {/* Developer Branded Eco-Civic Footer + PWA Install Button */}
        <footer className="border-t border-emerald-200/70 dark:border-pine-700 bg-white/85 dark:bg-pine-900/90 px-4 lg:px-6 py-3.5">
          <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-eco-muted dark:text-emerald-200/75">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="font-semibold text-eco-forest dark:text-emerald-50">
                {t.footer.builtBy}
              </span>
              <span>&bull;</span>
              <a
                href="https://ajrass.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {t.footer.portfolio}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>&bull;</span>
              <a
                href="https://github.com/tajemouti"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-400 hover:underline"
              >
                <GitBranch className="w-3 h-3" />
                {t.footer.github}
              </a>
            </div>

            {!isStandalone && (
              <div className="relative">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold bg-gradient-to-r from-emerald-600 to-sky-600 text-white hover:from-emerald-500 hover:to-sky-500 shadow-xs transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.footer.installApp}</span>
                </button>

                {installPopoverOpen && (
                  <div className="absolute right-0 bottom-full mb-2 w-72 p-3.5 rounded-2xl bg-white dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 shadow-civic-lg z-50 text-left">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-eco-forest dark:text-emerald-50">
                        {t.footer.installTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInstallPopoverOpen(false)}
                        className="p-0.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-pine-700"
                        aria-label="Close"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-eco-muted dark:text-emerald-100/80">
                      {t.footer.installHint}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </footer>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-civic-lg border flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-sky-700 text-white border-sky-600'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => dispatch(dismissToast(toast.id))}
              className="opacity-80 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
