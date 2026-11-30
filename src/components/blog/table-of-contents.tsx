'use client';

import React, { useEffect, useState } from 'react';
import { TableOfContentsItem } from '@/lib/sanitize';
import { List, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TableOfContentsProps {
  headings: TableOfContentsItem[];
  className?: string;
}

export function TableOfContents({ headings, className }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (!headings || headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          setActiveId(visibleEntries[0].target.id);
        }
      },
      {
        rootMargin: '-80px 0px -60% 0px',
        threshold: 0,
      }
    );

    headings.forEach((heading) => {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [headings]);

  if (!headings || headings.length === 0) {
    return null;
  }

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: 'smooth' });
      setActiveId(id);
    }
  };

  return (
    <nav
      aria-label="Table of Contents"
      className={cn(
        'p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 backdrop-blur-sm',
        className
      )}
    >
      <div className="flex items-center gap-2 mb-3 text-slate-900 dark:text-white font-semibold text-sm">
        <List className="w-4 h-4 text-primary" />
        <span>Table of Contents</span>
      </div>
      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
        {headings.map((heading) => {
          const isActive = activeId === heading.id;
          return (
            <li
              key={heading.id}
              style={{ paddingLeft: `${Math.max(0, (heading.level - 2) * 12)}px` }}
            >
              <button
                type="button"
                onClick={() => scrollToHeading(heading.id)}
                className={cn(
                  'flex items-center gap-1.5 text-left w-full py-1 px-2 rounded-lg transition-colors group',
                  isActive
                    ? 'text-primary font-medium bg-primary/10 dark:bg-primary/20'
                    : 'hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                <ChevronRight
                  className={cn(
                    'w-3 h-3 shrink-0 transition-transform',
                    isActive ? 'text-primary' : 'text-slate-400 group-hover:translate-x-0.5'
                  )}
                />
                <span className="line-clamp-1">{heading.text}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
