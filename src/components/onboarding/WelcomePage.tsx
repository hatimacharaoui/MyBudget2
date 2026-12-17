import React, { useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { THEMES } from '../../themes/themes';
import { LanguageCode, ThemeId } from '../../types/budget';
import { MyBudgetLogo } from '../brand/MyBudgetLogo';
import { isEnhancedTheme, ThemeBackdrop, ThemeMotifPreview } from '../themes/ThemeBackdrop';

interface WelcomePageProps {
  initialName: string;
  selectedLanguage: LanguageCode;
  selectedThemeId: ThemeId;
  isDark?: boolean;
  onNameDraftChange: (name: string) => void;
  onSelectLanguage: (language: LanguageCode) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onContinue: (displayName: string) => void;
}

export const WelcomePage: React.FC<WelcomePageProps> = ({
  initialName,
  selectedLanguage,
  selectedThemeId,
  isDark = false,
  onNameDraftChange,
  onSelectLanguage,
  onSelectTheme,
  onContinue,
}) => {
  const { t, getThemeText } = useI18n();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const enhanced = isEnhancedTheme(selectedThemeId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('welcome.nameError'));
      return;
    }
    setError('');
    onContinue(trimmed);
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center px-4 py-8 sm:px-8 overflow-x-clip theme-surface-transition"
      style={{
        backgroundColor: 'var(--bg-app)',
        backgroundImage: enhanced ? 'var(--bg-app-gradient)' : undefined,
        backgroundAttachment: enhanced ? 'fixed' : undefined,
        color: 'var(--text-primary)',
      }}
    >
      <ThemeBackdrop themeId={selectedThemeId} isDark={isDark} />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Soft Aesthetic Decorative Financial Illustration (1. Logo, 2. Headline, 3. Short Intro) */}
        <div
          className="lg:col-span-6 rounded-3xl p-8 sm:p-10 flex flex-col justify-between border theme-surface-transition"
          style={{
            backgroundColor: 'var(--bg-hero)',
            backgroundImage: enhanced ? 'var(--bg-hero-gradient)' : undefined,
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
          }}
        >
          <div>
            <MyBudgetLogo size="lg" />
            <div className="mt-8">
              <p
                className="text-xs font-medium tracking-wide uppercase mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('welcome.step')}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight leading-[1.1] text-balance">
                {t('welcome.title')}
              </h1>
              <p
                className="mt-4 text-base leading-relaxed max-w-md"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('welcome.subtitle')}
              </p>
            </div>
          </div>

          {/* Clean Soft Aesthetic Geometric Financial Illustration */}
          <div className="mt-8 pt-6">
            <svg
              viewBox="0 0 420 210"
              className="w-full h-auto"
              fill="none"
              role="img"
              aria-label={t('welcome.illustrationAria')}
            >
              {/* Soft card backdrop */}
              <rect
                x="8"
                y="14"
                width="404"
                height="182"
                rx="28"
                style={{ fill: 'var(--bg-surface)', stroke: 'var(--border-color)' }}
                strokeWidth="1.5"
              />
              {/* Soft circular progress ring illustration */}
              <circle
                cx="96"
                cy="105"
                r="44"
                strokeWidth="12"
                style={{ stroke: 'var(--bg-subtle)' }}
              />
              <circle
                cx="96"
                cy="105"
                r="44"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="205 276"
                transform="rotate(-90 96 105)"
                style={{ stroke: 'var(--accent)' }}
              />
              <rect
                x="76"
                y="98"
                width="40"
                height="12"
                rx="6"
                style={{ fill: 'var(--text-primary)', opacity: 0.78 }}
              />

              {/* Smooth curved area sparkline */}
              <path
                d="M174 148 C206 142, 224 106, 256 108 C288 110, 314 70, 376 58 L376 156 L174 156 Z"
                style={{ fill: 'var(--accent-soft)', opacity: 0.75 }}
              />
              <path
                d="M174 148 C206 142, 224 106, 256 108 C288 110, 314 70, 376 58"
                strokeWidth="4"
                strokeLinecap="round"
                style={{ stroke: 'var(--accent)' }}
              />
              <circle
                cx="256"
                cy="108"
                r="5.5"
                style={{ fill: 'var(--bg-surface)', stroke: 'var(--accent)' }}
                strokeWidth="3"
              />
              <circle
                cx="376"
                cy="58"
                r="6.5"
                style={{ fill: 'var(--bg-surface)', stroke: 'var(--accent)' }}
                strokeWidth="3"
              />

              {/* Subtle pastel milestone bars */}
              <rect
                x="174"
                y="42"
                width="74"
                height="10"
                rx="5"
                style={{ fill: 'var(--bg-subtle)' }}
              />
              <rect
                x="174"
                y="42"
                width="52"
                height="10"
                rx="5"
                style={{ fill: 'var(--expense)' }}
              />
              <rect
                x="174"
                y="62"
                width="98"
                height="8"
                rx="4"
                style={{ fill: 'var(--bg-subtle)' }}
              />
            </svg>
          </div>
        </div>

        {/* Right Form Card (4. Display Name, 5. Choose Your Language, 6. Theme Selection, 7. Get Started) */}
        <div
          className="lg:col-span-6 rounded-3xl p-7 sm:p-9 border flex flex-col justify-between shadow-xs theme-surface-transition"
          style={{
            backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
            backdropFilter: enhanced ? 'blur(12px)' : undefined,
          }}
        >
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-center space-y-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight">
                {t('welcome.cardTitle')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t('welcome.cardSubtitle')}
              </p>
            </div>

            {/* 4. Display Name Input */}
            <div>
              <label
                htmlFor="welcome-display-name"
                className="block text-xs font-medium mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('welcome.nameLabel')}
              </label>
              <input
                id="welcome-display-name"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (error) setError('');
                  onNameDraftChange(val);
                }}
                placeholder={t('welcome.namePlaceholder')}
                className="w-full h-12 px-4 rounded-2xl border text-base focus:outline-none transition-all"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: error ? 'var(--danger)' : 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              {error && (
                <p className="mt-2 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                  {error}
                </p>
              )}
            </div>

            {/* 5. Choose Your Language */}
            <div>
              <p
                className="block text-xs font-medium mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('welcome.languageLabel')}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const isSelected = selectedLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      aria-pressed={isSelected}
                      className="h-11 px-2.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-input)',
                        borderColor: isSelected ? 'var(--accent)' : 'var(--border-color)',
                        color: 'var(--text-primary)',
                        boxShadow: isSelected ? '0 0 0 1px var(--accent)' : 'none',
                      }}
                    >
                      <span aria-hidden="true" className="text-base leading-none">
                        {lang.flag}
                      </span>
                      <span className="truncate">{lang.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Existing Theme Selection */}
            <div>
              <p
                className="block text-xs font-medium mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('welcome.themeLabel')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 max-h-[184px] overflow-y-auto pr-1">
                {THEMES.map((theme) => {
                  const isSelected = selectedThemeId === theme.id;
                  const localized = getThemeText(theme.id);
                  const themeEnhanced = isEnhancedTheme(theme.id);
                  const previewTokens = isDark ? theme.dark : theme.light;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onSelectTheme(theme.id)}
                      aria-pressed={isSelected}
                      className="rounded-2xl px-3 py-2.5 border flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-input)',
                        borderColor: isSelected ? 'var(--accent)' : 'var(--border-color)',
                        boxShadow: isSelected ? '0 0 0 1px var(--accent)' : 'none',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex items-center -space-x-1 shrink-0">
                          {theme.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-3.5 h-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <span
                          className="text-xs font-medium truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {localized.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {themeEnhanced && (
                          <ThemeMotifPreview
                            themeId={theme.id}
                            decorPrimary={previewTokens.decorPrimary}
                            decorSecondary={previewTokens.decorSecondary}
                            decorHighlight={previewTokens.decorHighlight}
                            className="w-6 h-4 rounded-sm opacity-90"
                          />
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 7. Get Started Button */}
            <button
              type="submit"
              className="w-full h-12 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                backgroundImage: enhanced ? 'var(--accent-gradient)' : undefined,
                boxShadow: enhanced ? 'var(--accent-glow)' : undefined,
                color: 'var(--accent-contrast)',
              }}
            >
              <span>{t('welcome.getStarted')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div
            className="mt-6 pt-4 border-t flex items-center gap-2.5 text-xs"
            style={{
              borderColor: 'var(--border-color)',
              color: 'var(--text-muted)',
            }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>{t('welcome.privacy')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
