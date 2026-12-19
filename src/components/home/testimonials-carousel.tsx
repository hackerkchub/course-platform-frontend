'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, Quote, Star, Video, MessageSquareQuote } from 'lucide-react';
import type { HomepageSectionConfig, HomepageTestimonial } from '@/types/homepage';

export function TestimonialsCarousel({
  section,
  testimonials,
}: {
  section?: HomepageSectionConfig;
  testimonials: HomepageTestimonial[];
}) {
  const maxItems = Number(section?.config_json?.max_items || 8);
  const items = (testimonials || []).filter((t) => t.is_published).slice(0, maxItems);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollToIndex = (index: number) => {
    if (!trackRef.current || items.length === 0) return;
    const bounded = Math.max(0, Math.min(index, items.length - 1));
    const card = trackRef.current.children[bounded] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
    }
    setActiveIndex(bounded);
  };

  if (items.length === 0) {
    return (
      <section className="py-16 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center max-w-2xl mx-auto space-y-2">
            <MessageSquareQuote className="w-8 h-8 text-blue-600 mx-auto" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {section?.title || 'Hear From Our Learners'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Verified learner reviews published from our admin panel will appear here. We never
              display fabricated testimonials.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label={section?.title || 'Student Testimonials'}
      className="py-16 md:py-20 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800 w-full overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            {section?.badge_text && (
              <span className="inline-block rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {section.badge_text}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section?.title || 'Hear From Our Learners'}
            </h2>
            {section?.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {section.subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous testimonial"
              className="w-10 h-10 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 focus-ring transition-colors"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= items.length - 1}
              aria-label="Next testimonial"
              className="w-10 h-10 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 focus-ring transition-colors"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          Showing testimonial {activeIndex + 1} of {items.length}
        </p>

        <div
          ref={trackRef}
          className="snap-carousel flex gap-4 sm:gap-6 overflow-x-auto max-w-full pb-2"
        >
          {items.map((item, idx) => (
            <Card
              key={item.id}
              aria-label={`Testimonial ${idx + 1} of ${items.length}`}
              className="snap-carousel-item shrink-0 w-[calc(100vw-2.5rem)] max-w-[360px] sm:w-[360px] md:w-[390px] p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-0.5" aria-label={`Rated ${item.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-4 h-4 ${
                          starIdx < item.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-blue-200 dark:text-blue-900" aria-hidden="true" />
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-5">
                  &ldquo;{item.review_text}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {item.profile_image_url ? (
                    <Image
                      src={item.profile_image_url}
                      alt={item.student_name}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      loading="lazy"
                      unoptimized
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {item.student_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.student_name}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {item.student_role ? `${item.student_role} • ` : ''}
                      {item.course_name}
                    </p>
                  </div>
                </div>

                {item.video_url && (
                  <a
                    href={item.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/70 px-2.5 py-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-100 shrink-0"
                  >
                    <Video className="w-3 h-3" aria-hidden="true" />
                    Video
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Carousel Indicators */}
        {items.length > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`View testimonial ${idx + 1}`}
                aria-current={activeIndex === idx ? 'true' : undefined}
                className={`h-2 rounded-full transition-all focus-ring ${
                  activeIndex === idx
                    ? 'w-6 bg-blue-600'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-blue-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
