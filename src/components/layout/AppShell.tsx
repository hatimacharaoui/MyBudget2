import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  CalendarClock,
  Settings,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { TranslationKey } from '../../i18n/translations';
import { AppPageId, ThemeId, UserProfile } from '../../types/budget';
import { MyBudgetLogo } from '../brand/MyBudgetLogo';
import { PWAInstallBanner } from '../pwa/PWAInstallBanner';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { isEnhancedTheme, ThemeBackdrop } from '../themes/ThemeBackdrop';

interface AppShellProps {
  profile: UserProfile;
  activeThemeId: ThemeId;
  isDark: boolean;
  activePage: AppPageId;
  onNavigate: (page: AppPageId) => void;
  onToggleCollapse: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: AppPageId;
  labelKey: TranslationKey;
  shortLabelKey: TranslationKey;
  groupKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', labelKey: 'nav.dashboard', shortLabelKey: 'nav.dashboardShort', groupKey: 'nav.sectionOverview', icon: LayoutDashboard },
  { id: 'transactions', labelKey: 'nav.transactions', shortLabelKey: 'nav.transactionsShort', groupKey: 'nav.sectionManage', icon: ArrowLeftRight },
  { id: 'budgets', labelKey: 'nav.budgets', shortLabelKey: 'nav.budgetsShort', groupKey: 'nav.sectionManage', icon: Wallet },
  { id: 'planner', labelKey: 'nav.planner', shortLabelKey: 'nav.plannerShort', groupKey: 'nav.sectionPlan', icon: CalendarClock },
  { id: 'goals', labelKey: 'nav.goals', shortLabelKey: 'nav.goalsShort', groupKey: 'nav.sectionPlan', icon: Target },
  { id: 'debt', labelKey: 'nav.debt', shortLabelKey: 'nav.debtShort', groupKey: 'nav.sectionPlan', icon: Receipt },
  { id: 'reports', labelKey: 'nav.reports', shortLabelKey: 'nav.reportsShort', groupKey: 'nav.sectionInsights', icon: BarChart3 },
  { id: 'settings', labelKey: 'nav.settings', shortLabelKey: 'nav.settingsShort', groupKey: 'nav.sectionAccount', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  profile,
  activeThemeId,
  isDark,
  activePage,
  onNavigate,
  onToggleCollapse,
  children,
}) => {
  const { t } = useI18n();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const collapsed = profile.sidebarCollapsed;
  const enhanced = isEnhancedTheme(activeThemeId);
  const initials =
    profile.displayName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'MB';

  const handleMobileNav = (page: AppPageId) => {
    onNavigate(page);
    setMobileDrawerOpen(false);
  };

  return (
    <div
      className="relative min-h-screen flex flex-col lg:flex-row overflow-x-clip theme-surface-transition"
      style={{
        backgroundColor: 'var(--bg-app)',
        backgroundImage: enhanced ? 'var(--bg-app-gradient)' : undefined,
        backgroundAttachment: enhanced ? 'fixed' : undefined,
        color: 'var(--text-primary)',
      }}
    >
      <ThemeBackdrop themeId={activeThemeId} isDark={isDark} />

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex relative z-20 flex-col justify-between shrink-0 border-r transition-all duration-200 sticky top-0 h-screen theme-surface-transition ${
          enhanced ? 'backdrop-blur-md' : ''
        } ${collapsed ? 'w-[84px] px-3 py-6' : 'w-[252px] px-5 py-6'}`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div>
          {/* Brand + Collapse Button */}
          <div
            className={`flex items-center pb-6 border-b ${
              collapsed ? 'justify-center flex-col gap-3' : 'justify-between gap-2'
            }`}
            style={{ borderColor: 'var(--border-color)' }}
          >
            <MyBudgetLogo size="sm" showWordmark={!collapsed} />
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors hover:opacity-80 cursor-pointer shrink-0"
              style={{
                backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-6 space-y-1.5" aria-label={t('nav.mainAria')}>
            {NAV_ITEMS.map((item, index) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              const label = t(item.labelKey);
              const isNewGroup = index === 0 || NAV_ITEMS[index - 1].groupKey !== item.groupKey;
              return (
                <React.Fragment key={item.id}>
                {isNewGroup && !collapsed && (
                  <p className={`px-3.5 ${index === 0 ? 'mb-2' : 'mt-5 mb-2'} text-[9px] font-bold tracking-[0.16em]`} style={{ color: 'var(--text-muted)' }}>
                    {t(item.groupKey)}
                  </p>
                )}
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={collapsed ? label : undefined}
                  className={`w-full flex items-center gap-3 rounded-2xl transition-all cursor-pointer whitespace-nowrap ${
                    collapsed ? 'justify-center h-11 px-0' : 'h-11 px-3.5'
                  }`}
                  style={{
                    backgroundColor: isActive ? 'var(--accent)' : 'transparent',
                    backgroundImage: isActive && enhanced ? 'var(--accent-gradient)' : undefined,
                    boxShadow: isActive && enhanced ? 'var(--accent-glow)' : undefined,
                    color: isActive ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && <span className="text-sm font-medium">{label}</span>}
                </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        {/* Bottom PWA Install + User Profile */}
        <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
          <PWAInstallButton compact={collapsed} fullWidth />

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`w-full flex items-center gap-3 rounded-2xl p-2 transition-colors cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            style={{ backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)' }}
            title={t('nav.accountSettings')}
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {profile.displayName || t('nav.personalPlanner')}
                </p>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {profile.currency} · {t('nav.localVault')}
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (52px) */}
      <header
        className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b backdrop-blur-md theme-surface-transition"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-color)',
        }}
      >
        <MyBudgetLogo size="sm" />
        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label={t('nav.openMenu')}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div
            className="relative z-10 w-72 max-w-[85vw] h-full p-5 flex flex-col justify-between border-r"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div>
              <div
                className="flex items-center justify-between pb-5 border-b"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <MyBudgetLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label={t('nav.closeMenu')}
                  className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="mt-5 space-y-1.5">
                {NAV_ITEMS.map((item, index) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  const isNewGroup = index === 0 || NAV_ITEMS[index - 1].groupKey !== item.groupKey;
                  return (
                    <React.Fragment key={item.id}>
                    {isNewGroup && <p className={`px-3 ${index === 0 ? 'mb-2' : 'mt-4 mb-2'} text-[9px] font-bold tracking-[0.16em]`} style={{ color: 'var(--text-muted)' }}>{t(item.groupKey)}</p>}
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobileNav(item.id)}
                      className="w-full h-11 px-3.5 rounded-2xl flex items-center gap-3 text-sm font-medium cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--accent)' : 'transparent',
                        backgroundImage: isActive && enhanced ? 'var(--accent-gradient)' : undefined,
                        boxShadow: isActive && enhanced ? 'var(--accent-glow)' : undefined,
                        color: isActive ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                      }}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span>{t(item.labelKey)}</span>
                    </button>
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>

            <div
              className="pt-4 border-t flex items-center gap-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{profile.displayName}</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {profile.currency} · {t('nav.offlineReady')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 min-w-0 pb-24 lg:pb-10">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 xl:px-10 py-6 sm:py-7 lg:py-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide" style={{ color: 'var(--text-muted)' }}>
              <span>MYBUDGET</span><span aria-hidden="true">/</span><span style={{ color: 'var(--accent)' }}>{t(NAV_ITEMS.find((item) => item.id === activePage)?.labelKey || 'nav.dashboard')}</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-medium" style={{ background: 'var(--card-surface)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--income)' }} />
              <span>{t('nav.privateByDesign')}</span>
              <span className="hidden sm:inline rounded-full px-2 py-0.5 font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{profile.currency}</span>
            </div>
          </div>
          <PWAInstallBanner />
          {children}
        </div>
      </main>

      {/* Mobile Compact Bottom Tab Bar (6 items: Home, Ledger, Budgets, Goals, Debt, Reports) */}
      <nav
        aria-label={t('nav.mobileAria')}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 border-t grid grid-cols-6 items-center px-0.5 backdrop-blur-md theme-surface-transition"
        style={{
          backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
        }}
      >
        {NAV_ITEMS.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl cursor-pointer min-w-0 px-0.5 transition-colors"
              style={{
                color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              <span
                className={`text-[9px] sm:text-[10px] whitespace-nowrap truncate max-w-full leading-tight ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {t(item.shortLabelKey)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
