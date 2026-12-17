import React, { useState } from 'react';
import dreamyMintBg from '../../assets/themes/dreamy-mint.webp';
import purpleDreamBg from '../../assets/themes/purple-dream.webp';
import roseBloomBg from '../../assets/themes/rose-bloom.webp';
import skyBlueBg from '../../assets/themes/sky-blue.webp';
import { ThemeId } from '../../types/budget';

export const ENHANCED_THEME_IDS = [
  'rose-bloom',
  'purple-dream',
  'dreamy-mint',
  'sky-blue',
] as const;

export type EnhancedThemeId = (typeof ENHANCED_THEME_IDS)[number];

export function isEnhancedTheme(themeId: ThemeId): themeId is EnhancedThemeId {
  return (ENHANCED_THEME_IDS as readonly string[]).includes(themeId);
}

export const THEME_ARTWORK_MAP: Record<EnhancedThemeId, string> = {
  'rose-bloom': roseBloomBg,
  'dreamy-mint': dreamyMintBg,
  'purple-dream': purpleDreamBg,
  'sky-blue': skyBlueBg,
};

export function getThemeArtworkUrl(themeId: ThemeId): string | null {
  return isEnhancedTheme(themeId) ? THEME_ARTWORK_MAP[themeId] : null;
}

interface ThemeBackdropProps {
  themeId: ThemeId;
  isDark?: boolean;
  className?: string;
}

const THEME_TINT_SHADOW_MAP: Record<EnhancedThemeId, { light: string; dark: string }> = {
  'rose-bloom': {
    light: 'rgba(212, 134, 152, 0.28)',
    dark: 'rgba(201, 120, 139, 0.26)',
  },
  'dreamy-mint': {
    light: 'rgba(79, 162, 145, 0.26)',
    dark: 'rgba(78, 158, 142, 0.24)',
  },
  'purple-dream': {
    light: 'rgba(155, 126, 222, 0.28)',
    dark: 'rgba(157, 129, 219, 0.26)',
  },
  'sky-blue': {
    light: 'rgba(108, 169, 236, 0.26)',
    dark: 'rgba(77, 133, 201, 0.25)',
  },
};

const THEME_TINT_OVERLAY_MAP: Record<EnhancedThemeId, { light: string; dark: string }> = {
  'rose-bloom': {
    light:
      'radial-gradient(circle at 88% 12%, rgba(212, 134, 152, 0.14) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(244, 198, 208, 0.16) 0%, transparent 48%)',
    dark:
      'radial-gradient(circle at 88% 12%, rgba(201, 120, 139, 0.14) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(143, 77, 94, 0.14) 0%, transparent 48%)',
  },
  'dreamy-mint': {
    light:
      'radial-gradient(circle at 88% 12%, rgba(79, 162, 145, 0.13) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(130, 198, 178, 0.15) 0%, transparent 48%)',
    dark:
      'radial-gradient(circle at 88% 12%, rgba(78, 158, 142, 0.14) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(115, 187, 168, 0.12) 0%, transparent 48%)',
  },
  'purple-dream': {
    light:
      'radial-gradient(circle at 88% 12%, rgba(155, 126, 222, 0.13) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(198, 162, 214, 0.15) 0%, transparent 48%)',
    dark:
      'radial-gradient(circle at 88% 12%, rgba(157, 129, 219, 0.14) 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(138, 104, 176, 0.14) 0%, transparent 48%)',
  },
  'sky-blue': {
    light:
      'radial-gradient(circle at 82% 14%, rgba(108, 169, 236, 0.13) 0%, transparent 48%), radial-gradient(circle at 20% 88%, rgba(148, 176, 208, 0.13) 0%, transparent 50%)',
    dark:
      'radial-gradient(circle at 82% 14%, rgba(77, 133, 201, 0.14) 0%, transparent 48%), radial-gradient(circle at 20% 88%, rgba(72, 108, 156, 0.14) 0%, transparent 50%)',
  },
};

const DARK_SCRIM_MAP: Record<EnhancedThemeId, string> = {
  'rose-bloom':
    'radial-gradient(ellipse 72% 68% at 50% 48%, rgba(23, 17, 20, 0.84) 0%, rgba(23, 17, 20, 0.62) 65%, rgba(23, 17, 20, 0.42) 100%)',
  'dreamy-mint':
    'radial-gradient(ellipse 72% 68% at 50% 48%, rgba(16, 24, 22, 0.84) 0%, rgba(16, 24, 22, 0.62) 65%, rgba(16, 24, 22, 0.42) 100%)',
  'purple-dream':
    'radial-gradient(ellipse 72% 68% at 50% 48%, rgba(20, 17, 29, 0.84) 0%, rgba(20, 17, 29, 0.62) 65%, rgba(20, 17, 29, 0.42) 100%)',
  'sky-blue':
    'radial-gradient(ellipse 74% 68% at 50% 48%, rgba(13, 21, 33, 0.82) 0%, rgba(13, 21, 33, 0.58) 65%, rgba(13, 21, 33, 0.36) 100%)',
};

const LIGHT_CENTER_VEIL_MAP: Record<EnhancedThemeId, string> = {
  'rose-bloom':
    'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(252, 247, 243, 0.72) 0%, rgba(252, 247, 243, 0.32) 62%, transparent 100%)',
  'dreamy-mint':
    'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(247, 251, 248, 0.72) 0%, rgba(247, 251, 248, 0.32) 62%, transparent 100%)',
  'purple-dream':
    'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(252, 249, 246, 0.72) 0%, rgba(252, 249, 246, 0.32) 62%, transparent 100%)',
  'sky-blue':
    'radial-gradient(ellipse 70% 62% at 50% 46%, rgba(244, 248, 253, 0.68) 0%, rgba(244, 248, 253, 0.25) 60%, transparent 100%)',
};

const RoseBloomFallbackSvg: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const petalOpacity = isDark ? 0.2 : 0.34;
  const leafOpacity = isDark ? 0.18 : 0.28;
  return (
    <>
      <svg
        viewBox="0 0 440 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -top-10 -right-12 w-60 h-60 sm:w-80 sm:h-80 lg:w-[420px] lg:h-[420px]"
      >
        <path
          d="M395 28C338 66 286 122 252 188"
          stroke="var(--decor-secondary)"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity={leafOpacity}
        />
        <g transform="translate(344 102)" opacity={petalOpacity}>
          <circle cx="0" cy="-24" r="34" fill="var(--decor-highlight)" />
          <circle cx="24" cy="-6" r="32" fill="var(--decor-highlight)" />
          <circle cx="14" cy="22" r="30" fill="var(--decor-highlight)" />
          <circle cx="-18" cy="20" r="31" fill="var(--decor-highlight)" />
          <circle cx="-24" cy="-10" r="32" fill="var(--decor-highlight)" />
          <circle cx="0" cy="0" r="22" fill="var(--decor-primary)" opacity="0.85" />
        </g>
      </svg>
      <svg
        viewBox="0 0 380 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-12 -left-10 w-52 h-52 sm:w-72 sm:h-72 lg:w-[360px] lg:h-[360px]"
      >
        <g transform="translate(154 188)" opacity={petalOpacity}>
          <circle cx="0" cy="0" r="24" fill="var(--decor-primary)" />
        </g>
      </svg>
    </>
  );
};

const DreamyMintFallbackSvg: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const op = isDark ? 0.2 : 0.34;
  return (
    <svg
      viewBox="0 0 440 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute -top-8 -right-10 w-60 h-60 sm:w-80 sm:h-80 lg:w-[420px] lg:h-[420px]"
    >
      <path
        d="M418 22C344 58 272 132 216 232"
        stroke="var(--decor-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity={op}
      />
      <path
        d="M366 56C334 38 296 48 286 78C318 92 354 84 366 56Z"
        fill="var(--decor-secondary)"
        opacity={op}
      />
    </svg>
  );
};

const PurpleDreamFallbackSvg: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const op = isDark ? 0.2 : 0.34;
  return (
    <svg
      viewBox="0 0 440 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute -top-10 -right-10 w-60 h-60 sm:w-80 sm:h-80 lg:w-[420px] lg:h-[420px]"
    >
      <g transform="translate(360 118)" opacity={op}>
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-24"
            rx="16"
            ry="24"
            transform={`rotate(${angle})`}
            fill="var(--decor-highlight)"
          />
        ))}
        <circle cx="0" cy="0" r="8" fill="var(--decor-primary)" />
      </g>
    </svg>
  );
};

const SkyBlueFallbackSvg: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const ridgeOpacity = isDark ? 0.28 : 0.34;
  return (
    <svg
      viewBox="0 0 1440 320"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute bottom-12 lg:bottom-0 left-0 right-0 w-full h-32 sm:h-44 lg:h-56"
    >
      <path
        d="M0 245L140 165L290 212L465 118L635 198L820 132L995 204L1180 112L1335 178L1440 142V320H0V245Z"
        fill="var(--decor-secondary)"
        opacity={ridgeOpacity}
      />
    </svg>
  );
};

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({
  themeId,
  isDark = false,
  className = '',
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!isEnhancedTheme(themeId)) {
    return null;
  }

  const artworkUrl = THEME_ARTWORK_MAP[themeId];
  const imgFailed = failedSrc === artworkUrl;
  const isSky = themeId === 'sky-blue';
  const tintShadow = isDark
    ? THEME_TINT_SHADOW_MAP[themeId].dark
    : THEME_TINT_SHADOW_MAP[themeId].light;
  const tintOverlay = isDark
    ? THEME_TINT_OVERLAY_MAP[themeId].dark
    : THEME_TINT_OVERLAY_MAP[themeId].light;

  const desktopFilter = isDark
    ? `blur(3px) brightness(0.68) contrast(1.06) saturate(0.9) drop-shadow(0 0 18px ${tintShadow})`
    : `blur(3px) drop-shadow(0 0 18px ${tintShadow})`;
  const mobileFilter = `blur(2.5px) drop-shadow(0 0 14px ${tintShadow})`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none fixed inset-0 z-0 overflow-hidden theme-surface-transition ${className}`}
    >
      {!imgFailed ? (
        <>
          {/* Desktop & Tablet Landscape: Full-bleed edge-framed high-resolution artwork */}
          <img
            src={artworkUrl}
            alt=""
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(artworkUrl)}
            className={`hidden md:block absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 scale-[1.03] ${
              isDark
                ? 'opacity-[0.26]'
                : isSky
                ? 'opacity-[0.94]'
                : 'opacity-[0.88]'
            }`}
            style={{ filter: desktopFilter }}
          />

          {/* Mobile & Narrow Portrait: Anchor edge corners without horizontal cropping loss */}
          <div
            className={`md:hidden absolute inset-0 transition-opacity duration-300 ${
              isDark
                ? 'opacity-[0.26] brightness-[0.68] contrast-[1.06] saturate-[0.9]'
                : 'opacity-[0.9]'
            }`}
          >
            {isSky ? (
              <>
                <img
                  src={artworkUrl}
                  alt=""
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute top-0 inset-x-0 w-full h-[42%] object-cover object-top scale-[1.03]"
                  style={{
                    filter: mobileFilter,
                    WebkitMaskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 100%)',
                    maskImage:
                      'linear-gradient(to bottom, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 100%)',
                  }}
                />
                <img
                  src={artworkUrl}
                  alt=""
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute bottom-12 inset-x-0 w-full h-[38%] object-cover object-bottom scale-[1.03]"
                  style={{
                    filter: mobileFilter,
                    WebkitMaskImage:
                      'linear-gradient(to top, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 100%)',
                    maskImage:
                      'linear-gradient(to top, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 100%)',
                  }}
                />
              </>
            ) : (
              <>
                <img
                  src={artworkUrl}
                  alt=""
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute top-0 left-0 w-full h-[46%] object-cover object-left-top scale-[1.03]"
                  style={{
                    filter: mobileFilter,
                    WebkitMaskImage:
                      'radial-gradient(ellipse 95% 85% at 0% 0%, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 95%)',
                    maskImage:
                      'radial-gradient(ellipse 95% 85% at 0% 0%, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 95%)',
                  }}
                />
                <img
                  src={artworkUrl}
                  alt=""
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute bottom-12 right-0 w-full h-[46%] object-cover object-right-bottom scale-[1.03]"
                  style={{
                    filter: mobileFilter,
                    WebkitMaskImage:
                      'radial-gradient(ellipse 95% 85% at 100% 100%, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 95%)',
                    maskImage:
                      'radial-gradient(ellipse 95% 85% at 100% 100%, rgba(0,0,0,1) 35%, rgba(0,0,0,0) 95%)',
                  }}
                />
              </>
            )}
          </div>
        </>
      ) : (
        <div className="absolute inset-0" style={{ filter: mobileFilter }}>
          {themeId === 'rose-bloom' && <RoseBloomFallbackSvg isDark={isDark} />}
          {themeId === 'dreamy-mint' && <DreamyMintFallbackSvg isDark={isDark} />}
          {themeId === 'purple-dream' && <PurpleDreamFallbackSvg isDark={isDark} />}
          {themeId === 'sky-blue' && <SkyBlueFallbackSvg isDark={isDark} />}
        </div>
      )}

      {/* Soft theme-matched tint overlay over the blurred decorative artwork */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{ backgroundImage: tintOverlay }}
      />

      {/* Atmospheric Center Veil / Dark Scrim ensuring clean central readability */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundImage: isDark ? DARK_SCRIM_MAP[themeId] : LIGHT_CENTER_VEIL_MAP[themeId],
        }}
      />
    </div>
  );
};

interface ThemeMotifPreviewProps {
  themeId: ThemeId;
  decorPrimary?: string;
  decorSecondary?: string;
  decorHighlight?: string;
  className?: string;
}

export const ThemeMotifPreview: React.FC<ThemeMotifPreviewProps> = ({
  themeId,
  decorPrimary,
  decorSecondary,
  decorHighlight,
  className = '',
}) => {
  if (!isEnhancedTheme(themeId)) {
    return null;
  }

  if (themeId === 'rose-bloom') {
    const primary = decorPrimary || '#D48698';
    const secondary = decorSecondary || '#8FA893';
    const highlight = decorHighlight || '#F4C6D0';
    return (
      <svg
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M110 8C92 22 76 42 64 66"
          stroke={secondary}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M84 28C72 22 60 28 58 38C69 42 80 38 84 28Z"
          fill={secondary}
          opacity="0.72"
        />
        <path
          d="M92 50C102 58 100 70 90 74C84 65 86 55 92 50Z"
          fill={secondary}
          opacity="0.65"
        />
        <g transform="translate(88 32)">
          <circle cx="0" cy="-10" r="12" fill={highlight} opacity="0.95" />
          <circle cx="10" cy="-2" r="11" fill={highlight} opacity="0.95" />
          <circle cx="6" cy="9" r="11" fill={highlight} opacity="0.95" />
          <circle cx="-7" cy="8" r="11" fill={highlight} opacity="0.95" />
          <circle cx="-10" cy="-4" r="11" fill={highlight} opacity="0.95" />
          <circle cx="0" cy="0" r="9.5" fill={primary} opacity="0.9" />
          <path
            d="M-3 -2C-1 -6 5 -5 5 0C5 5 -2 6 -4 2"
            stroke={highlight}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
        <ellipse
          cx="52"
          cy="24"
          rx="5.5"
          ry="3"
          transform="rotate(-24 52 24)"
          fill={primary}
          opacity="0.55"
        />
      </svg>
    );
  }

  if (themeId === 'dreamy-mint') {
    const primary = decorPrimary || '#4FA291';
    const secondary = decorSecondary || '#82C6B2';
    const highlight = decorHighlight || '#CBECE2';
    return (
      <svg
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M112 8C88 22 66 46 48 74"
          stroke={primary}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M96 18C82 12 68 18 65 30C79 34 92 30 96 18Z"
          fill={secondary}
          opacity="0.82"
        />
        <path
          d="M100 32C112 42 108 56 96 62C88 52 90 38 100 32Z"
          fill={highlight}
          opacity="0.92"
        />
        <path
          d="M78 40C64 34 50 42 48 54C62 58 74 52 78 40Z"
          fill={primary}
          opacity="0.68"
        />
        <path
          d="M80 54C88 64 84 74 74 76C68 68 70 58 80 54Z"
          fill={secondary}
          opacity="0.8"
        />
      </svg>
    );
  }

  if (themeId === 'purple-dream') {
    const primary = decorPrimary || '#9B7EDE';
    const secondary = decorSecondary || '#78A392';
    const highlight = decorHighlight || '#DDD0F6';
    return (
      <svg
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M110 8C90 24 74 44 60 72"
          stroke={secondary}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.68"
        />
        {[
          { x: 68, y: 50, r: -30 },
          { x: 76, y: 40, r: 22 },
          { x: 82, y: 28, r: -26 },
        ].map((bud, i) => (
          <ellipse
            key={i}
            cx={bud.x}
            cy={bud.y}
            rx="4.2"
            ry="6.8"
            transform={`rotate(${bud.r} ${bud.x} ${bud.y})`}
            fill={i % 2 === 0 ? primary : highlight}
            opacity="0.85"
          />
        ))}
        <g transform="translate(94 36)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-9"
              rx="6"
              ry="9"
              transform={`rotate(${angle})`}
              fill={highlight}
              opacity="0.95"
            />
          ))}
          <circle cx="0" cy="0" r="4.5" fill={primary} />
        </g>
        <ellipse
          cx="52"
          cy="22"
          rx="5"
          ry="2.8"
          transform="rotate(-20 52 22)"
          fill={primary}
          opacity="0.55"
        />
      </svg>
    );
  }

  const primary = decorPrimary || '#6CA9EC';
  const secondary = decorSecondary || '#94BFE8';
  const highlight = decorHighlight || '#FFFFFF';
  return (
    <svg
      viewBox="0 0 120 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M46 28H102C108 28 112 24 112 19C112 14 108 10 103 10C101 5 96 2 90 2C83 2 78 6 76 12C74 11 72 11 70 11C64 11 59 15 58 21C56 20 55 20 53 20C49 20 46 23 46 28Z"
        fill={highlight}
        opacity="0.92"
      />
      <path
        d="M8 80L34 46L56 64L80 38L104 60L120 48V80H8Z"
        fill={secondary}
        opacity="0.72"
      />
      <path
        d="M0 80L26 58L48 70L74 48L98 68L120 54V80H0Z"
        fill={primary}
        opacity="0.88"
      />
    </svg>
  );
};
