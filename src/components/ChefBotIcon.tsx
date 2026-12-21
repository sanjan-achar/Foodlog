import React from 'react';

export const ChefBotIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 180 180"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="cb-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F5531B" />
        <stop offset="100%" stopColor="#D9410E" />
      </linearGradient>
    </defs>
    <rect width="180" height="180" rx="44" fill="url(#cb-bg)" />
    <path
      d="M52 72c0-18 14-26 24-22 4-14 24-14 28 0 10-4 24 4 24 22 0 10-6 17-12 20H64c-6-3-12-10-12-20z"
      fill="#F6F9FC"
    />
    <rect x="62" y="88" width="56" height="14" rx="5" fill="#FFE8E0" />
    <rect x="54" y="100" width="72" height="46" rx="18" fill="#393838" />
    <circle cx="76" cy="120" r="7" fill="#00CFE8" />
    <circle cx="104" cy="120" r="7" fill="#28C76F" />
    <path
      d="M78 134c6 5 18 5 24 0"
      stroke="#FFFFFF"
      strokeWidth="4.5"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="138" cy="46" r="10" fill="#F6F9FC" opacity="0.9" />
  </svg>
);
