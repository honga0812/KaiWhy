import React from 'react';

export interface KaiWhyWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-xl sm:text-2xl',
  md: 'text-3xl sm:text-4xl',
  lg: 'text-4xl sm:text-5xl',
};

/**
 * Clean, understated rounded typography wordmark matching the KaiQuest / KaiSpeak family.
 * Lets the hero 3A storybook illustration shine without competing visual noise.
 */
export const KaiWhyWordmark: React.FC<KaiWhyWordmarkProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-baseline font-black tracking-tight leading-none select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        fontFamily:
          '"SF Pro Rounded", "Nunito", "Quicksand", "PingFang TC", "PingFang SC", sans-serif',
      }}
      data-testid="kaiwhy-wordmark"
    >
      <span className="text-[#1E293B]">Kai</span>
      <span className="text-[#0284C7]">Why</span>
    </span>
  );
};
