'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { BlogCategory, BlogTag } from '@/types/blog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, Tag as TagIcon, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BlogFiltersProps {
  categories: BlogCategory[];
  tags: BlogTag[];
  initialSearch?: string;
  initialCategory?: string;
  initialTag?: string;
}

export function BlogFilters({
  categories,
  tags,
  initialSearch = '',
  initialCategory = '',
  initialTag = '',
}: BlogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState(initialSearch);

  // Debounce search update to URL
  useEffect(() => {
    const handler = setTimeout(() => {
      const currentQuery = searchParams.get('search') || '';
      if (searchTerm.trim() !== currentQuery) {
        updateFilters({ search: searchTerm.trim() || undefined, page: undefined });
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  const updateFilters = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === undefined || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const activeCategory = searchParams.get('category') || initialCategory;
  const activeTag = searchParams.get('tag') || initialTag;
  const activeSearch = searchParams.get('search') || '';

  const hasActiveFilters = Boolean(activeCategory || activeTag || activeSearch);

  const clearAllFilters = () => {
    setSearchTerm('');
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  };

  return (
    <div className="mb-8 space-y-4">
      {/* Search Bar & Category Navigation */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input with Debounce */}
        <div className="relative w-full md:w-80 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search articles, topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-9 h-11 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-sm shadow-sm"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                updateFilters({ search: undefined, page: undefined });
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Pills (Horizontal Scrollable) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => updateFilters({ category: undefined, page: undefined })}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0',
              !activeCategory
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateFilters({ category: isSelected ? undefined : cat.slug, page: undefined })}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Popular Tags */}
      {tags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-slate-400">
            <TagIcon className="w-3 h-3 text-primary" />
            Topics:
          </span>
          {tags.slice(0, 8).map((t) => {
            const isSelected = activeTag === t.slug;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => updateFilters({ tag: isSelected ? undefined : t.slug, page: undefined })}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                  isSelected
                    ? 'bg-primary/10 text-primary border border-primary/30'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                )}
              >
                #{t.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Filter Chips / Reset */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap pt-2">
          <span className="text-xs text-slate-500">Active filters:</span>

          {activeSearch && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300">
              Keyword: &quot;{activeSearch}&quot;
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  updateFilters({ search: undefined, page: undefined });
                }}
                className="hover:text-slate-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {activeCategory && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary text-xs">
              Category: {categories.find((c) => c.slug === activeCategory)?.name || activeCategory}
              <button
                type="button"
                onClick={() => updateFilters({ category: undefined, page: undefined })}
                className="hover:text-primary/70"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {activeTag && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300">
              Tag: #{activeTag}
              <button
                type="button"
                onClick={() => updateFilters({ tag: undefined, page: undefined })}
                className="hover:text-slate-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-xs h-7 px-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            Clear all
          </Button>

          {isPending && (
            <span className="text-xs text-slate-400 animate-pulse ml-2">Filtering...</span>
          )}
        </div>
      )}
    </div>
  );
}
