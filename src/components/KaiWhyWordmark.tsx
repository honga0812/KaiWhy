import React, { useId } from 'react';

export interface KaiWhyWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 sm:h-9 w-auto',
  md: 'h-12 sm:h-14 w-auto',
  lg: 'h-16 sm:h-20 w-auto',
};

/**
 * Bespoke tactile 3D storybook SVG wordmark for KaiWhy:
 * - "Kai" in deep storybook sky-blue gradient (#0284C7 -> #38BDF8)
 * - "Why" in sunlit amber-gold gradient (#FB8500 -> #FFB703)
 * - Playful tilted "?" + golden sparkle star perched at top-right
 * Uses custom rounded geometric SVG paths for 100% consistent rendering across all OS/browsers.
 */
export const KaiWhyWordmark: React.FC<KaiWhyWordmarkProps> = ({
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const kaiGradId = `kai-sky-${uid}`;
  const whyGradId = `why-amber-${uid}`;
  const qGradId = `q-coral-${uid}`;
  const starGradId = `star-gold-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 288 76"
      fill="none"
      role="img"
      aria-label="KaiWhy"
      className={`select-none overflow-visible ${SIZE_CLASSES[size]} ${className}`}
      data-testid="kaiwhy-wordmark"
    >
      <defs>
        <linearGradient id={kaiGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={whyGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD166" />
          <stop offset="52%" stopColor="#FFB703" />
          <stop offset="100%" stopColor="#FB8500" />
        </linearGradient>
        <linearGradient id={qGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF8A8A" />
          <stop offset="100%" stopColor="#FF6B6B" />
        </linearGradient>
        <linearGradient id={starGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF3B0" />
          <stop offset="100%" stopColor="#FFB703" />
        </linearGradient>
      </defs>

      {/* === 3D Extruded Deep Ink Shadow Layer === */}
      <g
        transform="translate(0, 4)"
        stroke="#1E293B"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.92"
      >
        {/* K */}
        <path d="M18 18 L18 58 M44 20 L21 39 L46 58" />
        {/* a */}
        <path d="M84 34 C84 25 60 25 60 44 C60 58 82 59 84 48 L84 58" />
        {/* i */}
        <path d="M104 32 L104 58" />
        <circle cx="104" cy="17" r="2.2" fill="#1E293B" />
        {/* W */}
        <path d="M126 20 L135 58 L149 30 L163 58 L172 20" />
        {/* h */}
        <path d="M190 17 L190 58 M190 40 C190 28 212 28 212 41 L212 58" />
        {/* y */}
        <path d="M227 32 L239 54 M251 32 L234 65" />
      </g>

      {/* === Crisp Dark Ink Outline Layer === */}
      <g
        stroke="#1E293B"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* K */}
        <path d="M18 18 L18 58 M44 20 L21 39 L46 58" />
        {/* a */}
        <path d="M84 34 C84 25 60 25 60 44 C60 58 82 59 84 48 L84 58" />
        {/* i */}
        <path d="M104 32 L104 58" />
        <circle cx="104" cy="17" r="2.2" fill="#1E293B" />
        {/* W */}
        <path d="M126 20 L135 58 L149 30 L163 58 L172 20" />
        {/* h */}
        <path d="M190 17 L190 58 M190 40 C190 28 212 28 212 41 L212 58" />
        {/* y */}
        <path d="M227 32 L239 54 M251 32 L234 65" />
      </g>

      {/* === "Kai" Sky-Blue Gradient Core === */}
      <g
        stroke={`url(#${kaiGradId})`}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* K */}
        <path d="M18 18 L18 58 M44 20 L21 39 L46 58" />
        {/* a */}
        <path d="M84 34 C84 25 60 25 60 44 C60 58 82 59 84 48 L84 58" />
        {/* i stem */}
        <path d="M104 32 L104 58" />
      </g>
      {/* Cute amber dot on "i" */}
      <circle cx="104" cy="17" r="5" fill={`url(#${whyGradId})`} stroke="#1E293B" strokeWidth="2.4" />

      {/* === "Why" Sunbeam Amber-Gold Gradient Core === */}
      <g
        stroke={`url(#${whyGradId})`}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* W */}
        <path d="M126 20 L135 58 L149 30 L163 58 L172 20" />
        {/* h */}
        <path d="M190 17 L190 58 M190 40 C190 28 212 28 212 41 L212 58" />
        {/* y */}
        <path d="M227 32 L239 54 M251 32 L234 65" />
      </g>

      {/* === Subtle Glossy Storybook Highlights === */}
      <g stroke="#FFFDF7" strokeWidth="2.2" strokeLinecap="round" opacity="0.72">
        <path d="M16 21 L16 32" />
        <path d="M63 34 C65 30 70 28 74 28" />
        <path d="M128 23 L131 35" />
        <path d="M188 20 L188 31" />
      </g>

      {/* === Playful Tilted "?" Badge at Top-Right === */}
      <g transform="translate(263, 28) rotate(13)">
        {/* Shadow */}
        <path
          d="M-6 -12 C-6 -20 9 -20 9 -11 C9 -4 1 -3 1 3"
          transform="translate(0, 3)"
          stroke="#1E293B"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.9"
        />
        <circle cx="1" cy="15" r="5.5" fill="#1E293B" />
        {/* Outline */}
        <path
          d="M-6 -12 C-6 -20 9 -20 9 -11 C9 -4 1 -3 1 3"
          stroke="#1E293B"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Coral Berry Fill */}
        <path
          d="M-6 -12 C-6 -20 9 -20 9 -11 C9 -4 1 -3 1 3"
          stroke={`url(#${qGradId})`}
          strokeWidth="5.8"
          strokeLinecap="round"
        />
        <circle cx="1" cy="13" r="3.4" fill={`url(#${qGradId})`} stroke="#1E293B" strokeWidth="2.2" />
      </g>

      {/* === Golden Sparkle Star Perched at Top-Right === */}
      <path
        d="M277 4 L279.6 10.4 L286 13 L279.6 15.6 L277 22 L274.4 15.6 L268 13 L274.4 10.4 Z"
        fill={`url(#${starGradId})`}
        stroke="#1E293B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
};
