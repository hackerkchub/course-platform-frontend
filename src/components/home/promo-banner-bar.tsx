'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Megaphone, ArrowRight, X } from 'lucide-react';
import type { HomepageBannerItem } from '@/types/homepage';

export function PromoBannerBar({ banners }: { banners: HomepageBannerItem[] }) {
  const activeBanners = (banners || []).filter((b) => b.is_active);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const visibleBanners = activeBanners.filter((b) => !dismissedIds.includes(b.id));
  if (visibleBanners.length === 0) return null;

  const primary = visibleBanners[0];

  return (
    <section
      aria-label="Platform announcements"
      className="bg-gradient-to-r from-[#173D70] via-blue-700 to-indigo-700 text-white border-b border-blue-900/30"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
          {primary.label && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-100 shrink-0">
              <Megaphone className="w-3 h-3" aria-hidden="true" />
              {primary.label}
            </span>
          )}
          <p className="font-medium text-white/95 truncate sm:whitespace-normal">{primary.text}</p>
          {primary.cta_label && primary.cta_href && (
            <Link
              href={primary.cta_href}
              className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline shrink-0"
            >
              <span>{primary.cta_label}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDismissedIds((prev) => [...prev, primary.id])}
          aria-label="Dismiss announcement"
          className="rounded-lg p-1 text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
