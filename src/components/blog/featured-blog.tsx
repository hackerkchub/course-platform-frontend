'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BlogPost } from '@/types/blog';
import { resolveAssetUrl } from '@/lib/api/config';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, Clock, Calendar, ArrowRight, BookOpen, User } from 'lucide-react';

interface FeaturedBlogProps {
  blog: BlogPost;
}

export function FeaturedBlog({ blog }: FeaturedBlogProps) {
  const [imgError, setImgError] = useState(false);
  const featuredImageUrl = resolveAssetUrl(blog.featured_image);

  const formattedDate = blog.published_at
    ? new Date(blog.published_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Featured';

  const authorName = blog.instructor?.name || blog.author?.name || 'Vidyarthiwala Editorial';

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-primary/20 text-white p-6 sm:p-8 lg:p-10 border border-slate-800 shadow-xl mb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Content */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Featured Story
            </span>
            {blog.category && (
              <Badge variant="outline" className="text-xs text-white border-white/20 bg-white/5">
                {blog.category.name}
              </Badge>
            )}
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight mb-4 hover:text-primary-foreground/90 transition-colors">
            <Link href={`/blog/${blog.slug}`}>{blog.title}</Link>
          </h2>

          {blog.excerpt && (
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6 line-clamp-3">
              {blog.excerpt}
            </p>
          )}

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mb-6">
            <div className="flex items-center gap-2">
              <div className="relative w-7 h-7 rounded-full overflow-hidden bg-slate-700 shrink-0 flex items-center justify-center">
                {blog.instructor?.photo || blog.author?.avatar ? (
                  <Image
                    src={blog.instructor?.photo || blog.author.avatar!}
                    alt={authorName}
                    fill
                    sizes="28px"
                    className="object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <span className="font-medium text-white">{authorName}</span>
            </div>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formattedDate}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {blog.reading_time_minutes} min read
            </span>
          </div>

          <div>
            <Link
              href={`/blog/${blog.slug}`}
              className="inline-flex items-center justify-center font-medium rounded-xl h-11 px-6 text-sm gap-2 bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-md hover:shadow-blue-500/20"
            >
              Read Full Article
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>

        {/* Right Column: Hero Cover Image */}
        <div className="lg:col-span-5">
          <Link href={`/blog/${blog.slug}`} className="block relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 shadow-2xl group">
            {featuredImageUrl && !imgError ? (
              <Image
                src={featuredImageUrl}
                alt={blog.featured_image_alt || blog.title}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                priority
                onError={() => setImgError(true)}
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 p-8 text-center">
                <BookOpen className="w-16 h-16 text-primary/40 mb-3" />
                <span className="text-sm font-semibold text-slate-400">{blog.category?.name || 'Vidyarthiwala Insights'}</span>
              </div>
            )}
          </Link>
        </div>
      </div>
    </section>
  );
}
