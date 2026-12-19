'use client';

import React from 'react';
import Image from 'next/image';
import { sanitizeBlogHtml } from '@/lib/sanitize';
import { ContentRenderer } from '@/components/blog/content-renderer';
import { TableOfContents } from '@/components/blog/table-of-contents';
import { AuthorCard } from '@/components/blog/author-card';
import { CourseCtaCard } from '@/components/blog/course-cta-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X, Calendar, Clock, Eye, AlertCircle } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';

interface BlogPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    title: string;
    excerpt?: string;
    content: string;
    featured_image?: string | null;
    category_name?: string;
    tags?: string[];
  };
}

export function BlogPreviewModal({ isOpen, onClose, data }: BlogPreviewModalProps) {
  const { user } = useAuth();

  if (!isOpen) return null;

  const { sanitizedHtml, headings } = sanitizeBlogHtml(data.content || '<p>No content provided yet.</p>');

  // Reading time
  const plainText = data.content ? data.content.replace(/<[^>]*>/g, ' ').trim() : '';
  const words = plainText ? plainText.split(/\s+/).length : 0;
  const readingTime = Math.max(1, Math.ceil(words / 200));

  const author = {
    id: user?.id ? Number(user.id) : null,
    name: user?.name || 'Instructor',
    avatar: user?.avatar_url,
    type: 'instructor' as const,
  };

  const instructor = {
    id: user?.id ? Number(user.id) : null,
    name: user?.name || 'Instructor',
    designation: 'Vidyarthiwala Verified Instructor',
    photo: user?.avatar_url,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-slate-950 overflow-y-auto animate-fade-in"
    >
      {/* Top Banner & Control Bar */}
      <div className="sticky top-0 z-50 flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-xs">
            <Eye className="w-3.5 h-3.5 mr-1" />
            Instructor Draft Preview (Not Public)
          </Badge>
          <span className="text-xs text-slate-400 hidden sm:inline">
            This preview simulates the live reader experience on Vidyarthiwala.
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onClose}
          className="bg-slate-800 text-white hover:bg-slate-700 border-slate-700 text-xs h-8"
        >
          <X className="w-4 h-4 mr-1.5" />
          Close Preview
        </Button>
      </div>

      {/* Simulated Public Article Content */}
      <article className="flex-1 pb-20">
        {/* Header Hero Area */}
        <header className="bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200/60 dark:border-slate-800/60 pt-8 pb-10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            {/* Category Badge */}
            {data.category_name && (
              <div className="mb-4">
                <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold">
                  {data.category_name}
                </Badge>
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-4">
              {data.title || 'Untitled Draft Article'}
            </h1>

            {/* Excerpt */}
            {data.excerpt && (
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-6 font-normal">
                {data.excerpt}
              </p>
            )}

            {/* Metadata Bar */}
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200/60 dark:border-slate-800/60 flex-wrap">
              <span className="font-semibold text-slate-900 dark:text-white">
                By {user?.name || 'Instructor'}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Draft (Unpublished)
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {readingTime} min read ({words} words)
              </span>
            </div>
          </div>
        </header>

        {/* Featured Cover Image */}
        {data.featured_image && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 my-8">
            <div className="relative aspect-[16/9] w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-100 dark:bg-slate-900">
              <Image
                src={data.featured_image}
                alt={data.title}
                fill
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Body & Sidebar Layout */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content Column */}
            <main className="lg:col-span-8 min-w-0">
              <ContentRenderer sanitizedHtml={sanitizedHtml} />

              {/* Tags */}
              {data.tags && data.tags.length > 0 && (
                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
                      Tags:
                    </span>
                    {data.tags.map((tag, i) => (
                      <span
                        key={i}
                        className="text-xs font-medium px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Author Box */}
              <div className="mt-10">
                <AuthorCard author={author} instructor={instructor} />
              </div>

              {/* Mobile CTA */}
              <div className="block lg:hidden mt-10">
                <CourseCtaCard categoryName={data.category_name} />
              </div>
            </main>

            {/* Sidebar Column */}
            <aside className="hidden lg:block lg:col-span-4 space-y-6">
              <div className="sticky top-20 space-y-6">
                {headings.length > 0 && <TableOfContents headings={headings} />}
                <AuthorCard author={author} instructor={instructor} />
                <CourseCtaCard categoryName={data.category_name} />
              </div>
            </aside>
          </div>
        </div>
      </article>
    </div>
  );
}
