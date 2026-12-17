import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Globe,
  Monitor,
  Moon,
  Pencil,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { resolveThemeTokens, THEMES } from '../../themes/themes';
import {
  AppearanceMode,
  BackupPayload,
  CurrencyCode,
  LanguageCode,
  ThemeId,
  UserProfile,
} from '../../types/budget';
import { validateBackupPayload } from '../../utils/calculations';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { getThemeArtworkUrl, isEnhancedTheme, ThemeMotifPreview } from '../themes/ThemeBackdrop';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface SettingsPageProps {
  profile: UserProfile;
  previewThemeId: ThemeId | null;
  previewAppearance: AppearanceMode | null;
  onPreviewTheme: (themeId: ThemeId | null, mode: AppearanceMode | null) => void;
  onApplyTheme: (themeId: ThemeId, mode: AppearanceMode) => Promise<void>;
  onChangeLanguage: (language: LanguageCode) => Promise<void>;
  onAutoSaveProfile: (updates: {
    displayName?: string;
    currency?: CurrencyCode;
  }) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (payload: BackupPayload) => Promise<void>;
  onResetAllData: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  previewThemeId,
  previewAppearance,
  onPreviewTheme,
  onApplyTheme,
  onChangeLanguage,
  onAutoSaveProfile,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  onNotify,
}) => {
  const { t, language, currencyOptions, getThemeText } = useI18n();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [nameError, setNameError] = useState('');

  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(profile.displayName);
  }, [profile.displayName]);

  const activePreviewTheme = previewThemeId || profile.themeId;
  const activePreviewMode = previewAppearance || profile.appearanceMode;
  const enhanced = isEnhancedTheme(activePreviewTheme);
  const hasUnappliedPreview =
    (previewThemeId !== null && previewThemeId !== profile.themeId) ||
    (previewAppearance !== null && previewAppearance !== profile.appearanceMode);

  const initials =
    profile.displayName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'MB';

  const handleNameAutoSave = async (rawValue: string) => {
    setNameInput(rawValue);
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setNameError(t('settings.displayNameErr'));
      return;
    }
    setNameError('');
    if (trimmed !== profile.displayName) {
      await onAutoSaveProfile({ displayName: trimmed });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed, language);
      if (!check.valid || !check.payload) {
        onNotify('error', check.error || t('settings.parseJsonErr'));
        return;
      }
      setPendingImport(check.payload);
    } catch {
      onNotify('error', t('settings.parseJsonErr'));
    }
  };

  const previewThemeObj = THEMES.find((th) => th.id === activePreviewTheme);
  const previewThemeName = previewThemeObj ? getThemeText(previewThemeObj.id).name : '';
  const modeLabel =
    activePreviewMode === 'dark'
      ? t('settings.modeDark')
      : activePreviewMode === 'system'
      ? t('settings.modeSystem')
      : t('settings.modeLight');

  return (
    <div className="page-stack space-y-6">
      {/* Header with Clean Lightweight Profile Chip (No "Personal & Baseline Details" section) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('settings.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('settings.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNameInput(profile.displayName);
            setNameError('');
            setProfileModalOpen(true);
          }}
          className="h-11 px-4 rounded-2xl border inline-flex items-center gap-2.5 text-xs font-medium cursor-pointer transition-colors hover:opacity-90 theme-surface-transition"
          style={{
            backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
            color: 'var(--text-primary)',
          }}
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            {initials}
          </span>
          <span className="truncate max-w-[140px]">{profile.displayName}</span>
          <span style={{ color: 'var(--text-muted)' }}>· {profile.currency}</span>
          <Pencil className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
        </button>
      </div>

      {/* Language Selection (Auto-Saved Immediately) */}
      <section
        className="rounded-3xl p-6 sm:p-7 border space-y-5 theme-surface-transition"
        style={{
          backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
          boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-xl font-medium">{t('settings.languageTitle')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('settings.languageSub')}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {t('common.autoSaved')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {LANGUAGE_OPTIONS.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onChangeLanguage(lang.code)}
                aria-pressed={isSelected}
                className="h-12 px-4 rounded-2xl border flex items-center justify-between gap-2 text-sm font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border-color)',
                  color: 'var(--text-primary)',
                  boxShadow: isSelected ? '0 0 0 1px var(--accent)' : 'none',
                }}
              >
                <span className="inline-flex items-center gap-2.5">
                  <span aria-hidden="true" className="text-lg leading-none">
                    {lang.flag}
                  </span>
                  <span>{lang.label}</span>
                </span>
                {isSelected && (
                  <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Theme Selection System */}
      <section
        className="rounded-3xl p-6 sm:p-7 border space-y-6 theme-surface-transition"
        style={{
          backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
          boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <h2 className="font-display text-xl font-medium">{t('settings.themeTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {t('settings.themeSub')}
            </p>
          </div>

          {/* Light / Dark / System Switcher */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-2xl"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            {(
              [
                { id: 'light', label: t('settings.modeLight'), icon: Sun },
                { id: 'dark', label: t('settings.modeDark'), icon: Moon },
                { id: 'system', label: t('settings.modeSystem'), icon: Monitor },
              ] as const
            ).map((mode) => {
              const Icon = mode.icon;
              const active = activePreviewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onPreviewTheme(activePreviewTheme, mode.id)}
                  className="h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Preview Action Strip */}
        {hasUnappliedPreview && (
          <div
            className="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
            }}
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <Eye className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>
                {t('settings.previewing')} <strong>{previewThemeName}</strong> ({modeLabel}{' '}
                {t('settings.modeWord')})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPreviewTheme(null, null)}
                className="h-9 px-3.5 rounded-xl text-xs font-medium border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => onApplyTheme(activePreviewTheme, activePreviewMode)}
                className="h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  backgroundImage: enhanced ? 'var(--accent-gradient)' : undefined,
                  boxShadow: enhanced ? 'var(--accent-glow)' : undefined,
                  color: 'var(--accent-contrast)',
                }}
              >
                <Check className="w-3.5 h-3.5" />
                {t('settings.applyTheme')}
              </button>
            </div>
          </div>
        )}

        {/* Visual Theme Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {THEMES.map((theme) => {
            const isSaved = profile.themeId === theme.id;
            const isPreviewed = activePreviewTheme === theme.id;
            const themeText = getThemeText(theme.id);
            const cardEnhanced = isEnhancedTheme(theme.id);
            const resolvedCard = resolveThemeTokens(theme.id, activePreviewMode);
            return (
              <div
                key={theme.id}
                className="rounded-2xl p-4 border transition-all flex flex-col justify-between gap-4 theme-surface-transition"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: isPreviewed ? 'var(--accent)' : 'var(--border-color)',
                  boxShadow: isPreviewed ? '0 0 0 1px var(--accent)' : 'none',
                }}
              >
                <div>
                  {/* Mini Visual Swatch Card */}
                  {cardEnhanced ? (
                    (() => {
                      const artworkUrl = getThemeArtworkUrl(theme.id);
                      return (
                        <div
                          className="h-24 rounded-xl p-2.5 relative overflow-hidden flex items-center justify-between border mb-3"
                          style={{
                            backgroundColor: resolvedCard.tokens.bgApp,
                            backgroundImage: resolvedCard.tokens.bgAppGradient,
                            borderColor: resolvedCard.tokens.border,
                          }}
                        >
                          {artworkUrl ? (
                            <img
                              src={artworkUrl}
                              alt=""
                              draggable={false}
                              decoding="async"
                              className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-center ${
                                resolvedCard.isDark
                                  ? 'opacity-40 brightness-75'
                                  : 'opacity-95'
                              }`}
                            />
                          ) : (
                            <ThemeMotifPreview
                              themeId={theme.id}
                              decorPrimary={resolvedCard.tokens.decorPrimary}
                              decorSecondary={resolvedCard.tokens.decorSecondary}
                              decorHighlight={resolvedCard.tokens.decorHighlight}
                              className="pointer-events-none absolute right-0 bottom-0 h-full w-auto"
                            />
                          )}

                          {/* Subtle overlay for crisp mini-card readability */}
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: resolvedCard.isDark
                                ? 'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.18) 100%)'
                                : 'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.02) 100%)',
                            }}
                          />

                          {/* Mini white dashboard card preview */}
                          <div
                            className="relative z-10 h-full w-[58%] rounded-lg p-2.5 flex flex-col justify-between border backdrop-blur-xs"
                            style={{
                              backgroundColor: resolvedCard.tokens.cardSurface,
                              borderColor: resolvedCard.tokens.border,
                              boxShadow: resolvedCard.tokens.cardShadow,
                            }}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div
                                className="w-9 h-1.5 rounded-full"
                                style={{ backgroundColor: resolvedCard.tokens.textPrimary, opacity: 0.24 }}
                              />
                              <div
                                className="w-3 h-3 rounded-full shadow-2xs"
                                style={{ backgroundImage: resolvedCard.tokens.accentGradient }}
                              />
                            </div>
                            <div className="space-y-1">
                              <div
                                className="w-12 h-2 rounded-full"
                                style={{ backgroundColor: resolvedCard.tokens.textPrimary, opacity: 0.14 }}
                              />
                              <div
                                className="w-full h-1.5 rounded-full overflow-hidden"
                                style={{ backgroundColor: resolvedCard.tokens.bgSubtle }}
                              >
                                <div
                                  className="w-3/4 h-full rounded-full"
                                  style={{ backgroundImage: resolvedCard.tokens.progressGradient }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Swatch palette dots */}
                          <div className="relative z-10 flex flex-col gap-1 bg-black/10 dark:bg-black/30 p-1 rounded-full backdrop-blur-xs">
                            {theme.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-3 h-3 rounded-full border border-white/60 shadow-2xs"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div
                      className="h-20 rounded-xl p-2.5 flex items-center justify-between border mb-3"
                      style={{
                        backgroundColor: theme.swatches[0],
                        borderColor: 'rgba(0,0,0,0.08)',
                      }}
                    >
                      <div
                        className="h-full flex-1 rounded-lg mr-2 p-2 flex flex-col justify-between"
                        style={{ backgroundColor: theme.swatches[1] }}
                      >
                        <div
                          className="w-10 h-1.5 rounded-full"
                          style={{ backgroundColor: theme.swatches[2], opacity: 0.85 }}
                        />
                        <div
                          className="w-16 h-2 rounded-full"
                          style={{ backgroundColor: theme.swatches[2] }}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{themeText.name}</h3>
                    {isSaved && (
                      <span
                        className="text-[11px] font-semibold inline-flex items-center gap-1"
                        style={{ color: 'var(--accent)' }}
                      >
                        <Check className="w-3 h-3" /> {t('settings.activeBadge')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {themeText.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewTheme(theme.id, activePreviewMode)}
                    className="flex-1 h-9 rounded-xl text-xs font-medium border cursor-pointer"
                    style={{
                      backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t('settings.previewBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyTheme(theme.id, activePreviewMode)}
                    className="flex-1 h-9 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      backgroundImage: enhanced ? 'var(--accent-gradient)' : undefined,
                      boxShadow: enhanced ? 'var(--accent-glow)' : undefined,
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    {t('settings.applyBtn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backup, Restore, PWA & Reset */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Export / Import */}
        <div
          className="rounded-3xl p-6 sm:p-7 border flex flex-col justify-between gap-5 theme-surface-transition"
          style={{
            backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
          }}
        >
          <div>
            <h2 className="font-display text-xl font-medium">{t('settings.backupTitle')}</h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.backupDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExportBackup}
              className="h-11 px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                backgroundImage: enhanced ? 'var(--accent-gradient)' : undefined,
                boxShadow: enhanced ? 'var(--accent-glow)' : undefined,
                color: 'var(--accent-contrast)',
              }}
            >
              <Download className="w-4 h-4" />
              {t('settings.exportBtn')}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="w-4 h-4" />
              {t('settings.importBtn')}
            </button>
          </div>
        </div>

        {/* PWA & Reset Zone */}
        <div
          className="rounded-3xl p-6 sm:p-7 border flex flex-col justify-between gap-5 theme-surface-transition"
          style={{
            backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
          }}
        >
          <div>
            <h2 className="font-display text-xl font-medium">{t('settings.appResetTitle')}</h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t('settings.appResetDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton showInstalledBadge />
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="h-11 px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border cursor-pointer"
              style={{
                backgroundColor: 'var(--danger-soft)',
                borderColor: 'var(--danger)',
                color: 'var(--danger)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
              {t('settings.resetBtn')}
            </button>
          </div>
        </div>
      </section>

      {/* Clean Lightweight Profile Quick-Edit Modal (Auto-Saves Without Save Button) */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-profile-title"
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 border shadow-xl themed-card theme-surface-transition"
            style={{
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <h2 id="quick-profile-title" className="font-display text-xl font-medium">
                  {t('settings.profileModalTitle')}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t('settings.profileModalSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="quick-edit-name"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('settings.displayNameLabel')}
                </label>
                <input
                  id="quick-edit-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => handleNameAutoSave(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: nameError ? 'var(--danger)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {nameError && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="quick-edit-currency"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('settings.currencyLabel')}
                </label>
                <select
                  id="quick-edit-currency"
                  value={profile.currency}
                  onChange={(e) =>
                    onAutoSaveProfile({ currency: e.target.value as CurrencyCode })
                  }
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {currencyOptions.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--income)' }}>
                {t('common.autoSaved')}
              </span>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="h-10 px-5 rounded-xl text-xs font-semibold cursor-pointer themed-btn-primary"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Import Backup */}
      <ConfirmDialog
        open={!!pendingImport}
        title={t('settings.restoreTitle')}
        description={
          pendingImport
            ? t('settings.restoreDesc', {
                name: pendingImport.profile.displayName,
                txCount: pendingImport.transactions.length,
                goalCount: pendingImport.savingsGoals.length,
              })
            : ''
        }
        confirmLabel={t('settings.restoreConfirm')}
        onCancel={() => setPendingImport(null)}
        onConfirm={async () => {
          if (pendingImport) {
            await onImportBackup(pendingImport);
            setPendingImport(null);
          }
        }}
      />

      {/* Confirm Reset Data */}
      <ConfirmDialog
        open={confirmResetOpen}
        title={t('settings.resetTitle')}
        description={t('settings.resetDesc')}
        confirmLabel={t('settings.resetConfirm')}
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          await onResetAllData();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
};
