'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BlogPost } from '@/types/blog';
import { Badge } from '@/components/ui/badge';
import { Clock, Calendar, User, ArrowUpRight, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { resolveAssetUrl } from '@/lib/api/config';

interface BlogCardProps {
  blog: BlogPost;
  priority?: boolean;
  className?: string;
}

export function BlogCard({ blog, priority = false, className }: BlogCardProps) {
  const [imgError, setImgError] = useState(false);
  const featuredImageUrl = resolveAssetUrl(blog.featured_image);
  const authorAvatarUrl = resolveAssetUrl(blog.instructor?.photo || blog.author?.avatar);

  const formattedDate = blog.published_at
    ? new Date(blog.published_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently';

  const authorName = blog.instructor?.name || blog.author?.name || 'Vidyarthiwala Editorial';

  return (
    <article
      className={cn(
        'group flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-300',
        className
      )}
    >
      {/* Cover Image */}
      <Link href={`/blog/${blog.slug}`} className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        {featuredImageUrl && !imgError ? (
          <Image
            src={featuredImageUrl}
            alt={blog.featured_image_alt || blog.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            onError={() => setImgError(true)}
            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 via-slate-100 to-slate-200 dark:from-primary/20 dark:via-slate-800 dark:to-slate-900 p-6 text-center">
            <BookOpen className="w-10 h-10 text-primary/40 mb-2" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 line-clamp-1">
              {blog.category?.name || 'Vidyarthiwala Insights'}
            </span>
          </div>
        )}

        {/* Category Pill Over Image */}
        {blog.category && (
          <div className="absolute top-3 left-3 z-10">
            <Badge variant="secondary" className="backdrop-blur-md bg-white/90 dark:bg-slate-900/90 font-medium text-xs shadow-sm">
              {blog.category.name}
            </Badge>
          </div>
        )}
      </Link>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-5">
        {/* Meta: Date & Reading Time */}
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2.5">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formattedDate}
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {blog.reading_time_minutes} min read
          </span>
        </div>

        {/* Title */}
        <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-2 group-hover:text-primary transition-colors mb-2">
          <Link href={`/blog/${blog.slug}`} className="focus:outline-none">
            {blog.title}
          </Link>
        </h3>

        {/* Excerpt */}
        {blog.excerpt && (
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed mb-4 flex-1">
            {blog.excerpt}
          </p>
        )}

        {/* Tags */}
        {blog.tags && blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {blog.tags.slice(0, 3).map((tag) => (
              <span
                key={tag.id}
                className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        )}

        {/* Author Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-auto">
          <div className="flex items-center gap-2">
            <div className="relative w-6 h-6 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
              {authorAvatarUrl ? (
                <Image
                  src={authorAvatarUrl}
                  alt={authorName}
                  fill
                  sizes="24px"
                  className="object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate max-w-[140px]">
              {authorName}
            </span>
          </div>

          <Link
            href={`/blog/${blog.slug}`}
            className="text-xs font-medium text-primary inline-flex items-center gap-0.5 group-hover:translate-x-1 transition-transform"
          >
            Read
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
