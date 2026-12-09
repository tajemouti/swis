import { ReactNode, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Download,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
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
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-obsidian-950 dark:text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => dispatch(setSidebarOpen(false))}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 flex flex-col border-r border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-obsidian-700">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="SWIS" className="w-8 h-8 rounded-lg" />
            <div>
              <div className="font-bold tracking-tight text-sm flex items-center gap-1.5">
                SWIS
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  v6
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                {t.brandSubtitle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dispatch(setSidebarOpen(false))}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-obsidian-800"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => dispatch(setSidebarOpen(false))}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-obsidian-800 border border-transparent'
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
        <div className="p-3 border-t border-slate-200 dark:border-obsidian-700">
          <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-obsidian-800/90 border border-slate-200 dark:border-obsidian-700">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="truncate">{user.role.replace(/_/g, ' ')}</span>
            </div>
            <div className="text-xs font-medium mt-1 truncate">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              {user.permissions.length} {t.topbar.permsCount}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 min-h-16 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-obsidian-700 bg-white/90 dark:bg-obsidian-900/90 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(setSidebarOpen(true))}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-obsidian-700 hover:bg-slate-100 dark:hover:bg-obsidian-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Honest Mode Pill */}
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
                mode === 'live'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  mode === 'live' ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400 animate-pulse'
                }`}
              />
              <Activity className="w-3.5 h-3.5" />
              <span>{mode === 'live' ? t.topbar.liveApi : t.topbar.demoMode}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Instant RBAC Role Switcher */}
            <label className="flex items-center gap-1.5 text-xs bg-slate-100 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 rounded-lg px-2.5 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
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
                className="bg-transparent font-semibold text-xs focus:outline-none cursor-pointer"
              >
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role} className="bg-white dark:bg-obsidian-900">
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-obsidian-700 hover:bg-slate-100 dark:hover:bg-obsidian-800 transition-colors"
                title={t.topbar.resetDemo}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.topbar.resetDemo}</span>
              </button>
            )}

            {/* EN / FR Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-obsidian-700 overflow-hidden text-xs font-semibold">
              <button
                type="button"
                onClick={() => dispatch(setLang('en'))}
                className={`px-2.5 py-1.5 transition-colors ${
                  lang === 'en'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white dark:bg-obsidian-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => dispatch(setLang('fr'))}
                className={`px-2.5 py-1.5 transition-colors ${
                  lang === 'fr'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white dark:bg-obsidian-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                FR
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-lg border border-slate-200 dark:border-obsidian-700 hover:bg-slate-100 dark:hover:bg-obsidian-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>

        {/* Developer Branded Footer + PWA Install Button */}
        <footer className="border-t border-slate-200 dark:border-obsidian-700 bg-white/80 dark:bg-obsidian-900/80 px-4 lg:px-6 py-3.5">
          <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {t.footer.builtBy}
              </span>
              <span>&bull;</span>
              <a
                href="https://ajrass.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                {t.footer.portfolio}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>&bull;</span>
              <a
                href="https://github.com/tajemouti"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.footer.installApp}</span>
                </button>

                {installPopoverOpen && (
                  <div className="absolute right-0 bottom-full mb-2 w-72 p-3.5 rounded-xl bg-white dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 shadow-xl z-50 text-left">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {t.footer.installTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInstallPopoverOpen(false)}
                        className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-obsidian-700"
                        aria-label="Close"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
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
            className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-obsidian-800 text-slate-100 border-obsidian-700'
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
