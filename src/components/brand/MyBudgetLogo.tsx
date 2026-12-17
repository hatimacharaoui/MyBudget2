import React from 'react';

interface MyBudgetLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  onBackdrop?: boolean;
  className?: string;
}

export const MyBudgetLogo: React.FC<MyBudgetLogoProps> = ({
  size = 'md',
  showWordmark = true,
  onBackdrop = false,
  className = '',
}) => {
  const iconDim = size === 'sm' ? 32 : size === 'lg' ? 48 : 38;
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer wallet silhouette */}
        <rect
          x="4"
          y="8"
          width="56"
          height="48"
          rx="15"
          style={{ fill: 'var(--accent)' }}
        />
        {/* Soft inner wallet flap */}
        <path
          d="M4 21C4 13.82 9.82 8 17 8H47C54.18 8 60 13.82 60 21V24H4V21Z"
          style={{ fill: 'var(--accent-soft)', opacity: 0.35 }}
        />
        {/* Ascending growth bars inside wallet */}
        <rect
          x="14"
          y="37"
          width="6"
          height="10"
          rx="2.5"
          style={{ fill: 'var(--accent-contrast)', opacity: 0.65 }}
        />
        <rect
          x="23"
          y="31"
          width="6"
          height="16"
          rx="2.5"
          style={{ fill: 'var(--accent-contrast)', opacity: 0.82 }}
        />
        <rect
          x="32"
          y="25"
          width="6"
          height="22"
          rx="2.5"
          style={{ fill: 'var(--accent-contrast)' }}
        />
        {/* Upward growth trend line & arrow */}
        <path
          d="M16 32L25 25L34 21L46 14"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: 'var(--accent-contrast)' }}
        />
        <path
          d="M41 13.5H47V19.5"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: 'var(--accent-contrast)' }}
        />
        {/* Wallet clasp detail */}
        <circle
          cx="49"
          cy="38"
          r="4.5"
          style={{ fill: 'var(--accent-contrast)', opacity: 0.92 }}
        />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-semibold tracking-tight whitespace-nowrap ${textSize} ${
            onBackdrop ? 'themed-backdrop-heading' : ''
          }`}
          style={onBackdrop ? undefined : { color: 'var(--text-primary)' }}
        >
          MyBudget
        </span>
      )}
    </div>
  );
};
