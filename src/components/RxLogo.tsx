import React from 'react';

interface RxLogoProps {
  className?: string;
  size?: number;
}

export const RxLogo: React.FC<RxLogoProps> = ({ className = 'w-9 h-9', size }) => {
  const sizeStyle = size ? { width: size, height: size } : {};

  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      className={className}
      style={sizeStyle}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Bottle Body Gradient */}
        <linearGradient id="rxBottleGrad" x1="30" y1="20" x2="170" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" /> {/* Indigo 500 */}
          <stop offset="50%" stopColor="#4F46E5" /> {/* Indigo 600 */}
          <stop offset="100%" stopColor="#0EA5E9" /> {/* Sky 500 */}
        </linearGradient>

        {/* Cap Gradient */}
        <linearGradient id="rxCapGrad" x1="40" y1="10" x2="160" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14B8A6" /> {/* Teal 500 */}
          <stop offset="100%" stopColor="#0D9488" /> {/* Teal 600 */}
        </linearGradient>

        {/* Cross Badge Gradient */}
        <linearGradient id="rxBadgeGrad" x1="40" y1="80" x2="160" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" /> {/* Emerald 500 */}
          <stop offset="100%" stopColor="#059669" /> {/* Emerald 600 */}
        </linearGradient>

        {/* Pill 1 Coral/Rose Gradient */}
        <linearGradient id="rxPill1Grad" x1="0" y1="0" x2="60" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" /> {/* Rose 500 */}
          <stop offset="100%" stopColor="#E11D48" /> {/* Rose 600 */}
        </linearGradient>

        {/* Pill 2 Amber/Gold Gradient */}
        <linearGradient id="rxPill2Grad" x1="0" y1="0" x2="70" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" /> {/* Amber 500 */}
          <stop offset="100%" stopColor="#D97706" /> {/* Amber 600 */}
        </linearGradient>

        {/* Soft Drop Shadow Filter */}
        <filter id="rxGlow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#6366F1" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Main Container with Filter Glow */}
      <g filter="url(#rxGlow)">
        {/* Bottle Cap with Ridges */}
        <path
          d="M 52,14 L 148,14 C 154,14 158,18 158,24 L 158,52 C 158,58 154,62 148,62 L 52,62 C 46,62 42,58 42,52 L 42,24 C 42,18 46,14 52,14 Z"
          fill="url(#rxCapGrad)"
        />
        {/* Cap Vertical Ridges */}
        <line x1="62" y1="20" x2="62" y2="56" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <line x1="81" y1="20" x2="81" y2="56" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <line x1="100" y1="20" x2="100" y2="56" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <line x1="119" y1="20" x2="119" y2="56" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <line x1="138" y1="20" x2="138" y2="56" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />

        {/* Bottle Neck & Body */}
        <path
          d="M 58,62 L 142,62 C 142,62 168,74 168,102 L 168,160 C 168,175 156,184 140,184 L 60,184 C 44,184 32,175 32,160 L 32,102 C 32,74 58,62 58,62 Z"
          fill="url(#rxBottleGrad)"
        />

        {/* Central White Glass Label Box */}
        <rect
          x="44"
          y="92"
          width="112"
          height="72"
          rx="12"
          fill="#FFFFFF"
          stroke="#38BDF8"
          strokeWidth="2.5"
        />

        {/* Medical Cross Graphic on Label */}
        <path
          d="M 92,102 L 108,102 C 110,102 111,103 111,105 L 111,118 L 124,118 C 126,118 127,119 127,121 L 127,135 C 127,137 126,138 124,138 L 111,138 L 111,151 C 111,153 110,154 108,154 L 92,154 C 90,154 89,153 89,151 L 89,138 L 76,138 C 74,138 73,137 73,135 L 73,121 C 73,119 74,118 76,118 L 89,118 L 89,105 C 89,103 90,102 92,102 Z"
          fill="url(#rxBadgeGrad)"
        />

        {/* Rx Text Monogram */}
        <text
          x="100"
          y="136"
          textAnchor="middle"
          fontSize="26"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          fill="#FFFFFF"
          style={{ letterSpacing: '0.5px' }}
        >
          Rx
        </text>

        {/* Capsule Pill 1 (Bottom Right Angle) */}
        <g transform="translate(122, 128) rotate(-35)">
          <rect x="0" y="0" width="56" height="24" rx="12" fill="url(#rxPill1Grad)" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="28" y1="0" x2="28" y2="24" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>

        {/* Capsule Pill 2 (Top Left Angle Accent) */}
        <g transform="translate(18, 70) rotate(25)">
          <rect x="0" y="0" width="50" height="22" rx="11" fill="url(#rxPill2Grad)" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="25" y1="0" x2="25" y2="22" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>
      </g>
    </svg>
  );
};
