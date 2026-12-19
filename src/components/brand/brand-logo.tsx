import React from 'react';
import Image from 'next/image';
import { BRAND_CONFIG } from '@/config/brand';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  variant?: 'mark-text' | 'full' | 'compact';
  theme?: 'light' | 'dark';
  showTagline?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandWordmark({
  theme = 'light',
  className,
}: {
  theme?: 'light' | 'dark';
  className?: string;
}) {
  const mainColor = theme === 'dark' ? 'text-white' : 'text-[#1B366D] dark:text-white';
  const accentColor = theme === 'dark' ? 'text-[#FB923C]' : 'text-[#F08020] dark:text-[#FB923C]';

  return (
    <span
      className={cn(
        'font-display font-bold tracking-[-0.025em] leading-none inline-flex items-baseline whitespace-nowrap',
        mainColor,
        className
      )}
    >
      <span>Vidyarthi</span>
      <span className={accentColor}>w</span>
      <span>ala</span>
    </span>
  );
}

export function BrandLogo({
  variant = 'mark-text',
  theme = 'light',
  showTagline = true,
  subtitle,
  className,
}: BrandLogoProps) {
  const logoAlt = `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`;

  if (variant === 'full') {
    return (
      <div
        className={cn(
          'inline-flex items-center justify-center rounded-xl bg-white px-3.5 py-2 shadow-xs border border-slate-100 dark:border-slate-800 max-w-full',
          className
        )}
      >
        <Image
          src={BRAND_CONFIG.assets.fullLogo}
          alt={logoAlt}
          width={640}
          height={210}
          className="h-12 sm:h-14 w-auto max-w-full object-contain"
          priority
        />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={cn('inline-flex items-center gap-2 min-w-0 max-w-full', className)}>
        <div
          className={cn(
            'shrink-0 inline-flex items-center justify-center overflow-hidden',
            theme === 'dark'
              ? 'rounded-lg bg-white px-2 py-1 shadow-xs'
              : 'dark:rounded-lg dark:bg-white/95 dark:px-2 dark:py-0.5 dark:shadow-xs'
          )}
        >
          <Image
            src={theme === 'dark' ? BRAND_CONFIG.assets.fullLogo : BRAND_CONFIG.assets.fullLogoTransparent}
            alt={logoAlt}
            width={640}
            height={210}
            className="h-8 w-auto object-contain"
            priority
          />
        </div>
        {subtitle && (
          <span
            className={cn(
              'hidden sm:inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider truncate max-w-[118px]',
              theme === 'dark'
                ? 'bg-slate-800 text-slate-200 border border-slate-700'
                : 'bg-[#1B366D]/8 text-[#1B366D] dark:bg-slate-800 dark:text-slate-200'
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  const isDarkSurface = theme === 'dark';

  return (
    <div className={cn('inline-flex items-center gap-2 min-w-0 max-w-full', className)}>
      <div
        className={cn(
          'inline-flex items-center justify-center overflow-hidden shrink-0',
          isDarkSurface
            ? 'rounded-xl bg-white px-3 py-1.5 shadow-xs'
            : 'dark:rounded-xl dark:bg-white/95 dark:px-2.5 dark:py-1 dark:shadow-xs'
        )}
      >
        <Image
          src={isDarkSurface ? BRAND_CONFIG.assets.fullLogo : BRAND_CONFIG.assets.fullLogoTransparent}
          alt={logoAlt}
          width={640}
          height={210}
          className={cn(
            'w-auto object-contain',
            isDarkSurface ? 'h-11 sm:h-12' : 'h-9 sm:h-11'
          )}
          priority
        />
      </div>
      {subtitle && showTagline && (
        <span
          className={cn(
            'hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider truncate',
            isDarkSurface ? 'text-slate-300' : 'text-[#1B366D]/75 dark:text-slate-300'
          )}
        >
          {subtitle}
        </span>
      )}
    </div>
  );
}

export default BrandLogo;
