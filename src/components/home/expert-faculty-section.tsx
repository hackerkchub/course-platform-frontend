import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Award, Users } from 'lucide-react';
import type { HomepageInstructor, HomepageSectionConfig } from '@/types/homepage';

export function ExpertFacultySection({
  section,
  instructors,
}: {
  section?: HomepageSectionConfig;
  instructors: HomepageInstructor[];
}) {
  const maxItems = Number(section?.config_json?.max_items || 6);
  const items = (instructors || []).slice(0, maxItems);

  return (
    <section className="py-16 md:py-20 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            {section?.badge_text && (
              <span className="inline-block rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {section.badge_text}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section?.title || 'Learn From Industry Practitioners'}
            </h2>
            {section?.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {section.subtitle}
              </p>
            )}
          </div>

          <Link href="/instructors" className="shrink-0">
            <Button variant="outline" className="rounded-full font-semibold gap-2">
              <span>View All Faculty</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((inst) => (
              <Card
                key={inst.id}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    {inst.photo_url ? (
                      <Image
                        src={inst.photo_url}
                        alt={inst.name}
                        width={64}
                        height={64}
                        className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        loading="lazy"
                        unoptimized
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#173D70] to-blue-600 text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
                        {inst.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white truncate">
                        {inst.name}
                      </h3>
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 truncate">
                        {inst.designation || 'Faculty Mentor'}
                      </p>
                      {typeof inst.experience_years === 'number' && inst.experience_years > 0 && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <Award className="w-3 h-3 text-emerald-500" aria-hidden="true" />
                          {inst.experience_years}+ yrs experience
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3 mb-4">
                    {inst.bio ||
                      'Mentoring students through structured engineering fundamentals, practical code labs, and project architecture.'}
                  </p>
                </div>

                <Link
                  href={`/instructors#instructor-${inst.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline pt-3 border-t border-slate-100 dark:border-slate-800"
                >
                  <span>View Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center bg-white dark:bg-slate-900 border-dashed">
            <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Active faculty profiles will be displayed here as instructors are published.
            </p>
          </Card>
        )}
      </div>
    </section>
  );
}
