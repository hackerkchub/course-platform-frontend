import React from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Award, BookOpen, CheckCircle2, FolderTree, Trophy, Users } from 'lucide-react';
import type {
  HomepageSectionConfig,
  HomepageSuccessStory,
  HomepageVerifiedStats,
} from '@/types/homepage';

export function SuccessStoriesSection({
  section,
  stories,
  stats,
}: {
  section?: HomepageSectionConfig;
  stories: HomepageSuccessStory[];
  stats: HomepageVerifiedStats;
}) {
  const maxItems = Number(section?.config_json?.max_items || 4);
  const visibleStories = (stories || []).filter((s) => s.is_published).slice(0, maxItems);

  const verifiedMetricCards = [
    {
      label: 'Published Courses',
      value: stats?.published_courses || 0,
      icon: BookOpen,
    },
    {
      label: 'Active Categories',
      value: stats?.active_categories || 0,
      icon: FolderTree,
    },
    {
      label: 'Active Instructors',
      value: stats?.active_instructors || 0,
      icon: Users,
    },
    {
      label: 'Course Completions',
      value: stats?.completed_enrollments || 0,
      icon: CheckCircle2,
    },
    {
      label: 'Certificates Issued',
      value: stats?.issued_certificates || 0,
      icon: Award,
    },
  ].filter((m) => m.value > 0);

  if (verifiedMetricCards.length === 0 && visibleStories.length === 0) {
    return null;
  }

  return (
    <section className="py-16 md:py-20 bg-gradient-to-br from-[#0F2A4D] via-[#173D70] to-[#1E3A8A] text-white border-b border-blue-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          {section?.badge_text && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-200">
              <Trophy className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              {section.badge_text}
            </span>
          )}
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            {section?.title || 'Verified Milestones & Learner Outcomes'}
          </h2>
          {section?.subtitle && (
            <p className="text-sm sm:text-base text-blue-100/90">{section.subtitle}</p>
          )}
        </div>

        {/* Verified Database Metrics (Rendered strictly when live platform count > 0) */}
        {verifiedMetricCards.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {verifiedMetricCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-5 text-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/15 text-amber-300 flex items-center justify-center mx-auto mb-3">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    {stat.value.toLocaleString()}
                  </p>
                  <p className="text-xs font-medium text-blue-100 mt-1">{stat.label}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Admin-Managed Student Success Stories */}
        {visibleStories.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleStories.map((story) => (
              <Card
                key={story.id}
                className="p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-white hover:bg-white/15 transition-colors"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {story.avatar_url ? (
                      <Image
                        src={story.avatar_url}
                        alt={story.student_name}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-full object-cover border border-white/30 shrink-0"
                        loading="lazy"
                        unoptimized
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-500/40 border border-white/30 flex items-center justify-center font-bold text-lg text-white shrink-0">
                        {story.student_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-white truncate">
                        {story.student_name}
                      </h3>
                      <p className="text-xs font-semibold text-amber-300 truncate">
                        {story.achievement_title}
                      </p>
                    </div>
                  </div>
                  {story.score_or_outcome && (
                    <span className="shrink-0 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                      {story.score_or_outcome}
                    </span>
                  )}
                </div>

                <p className="text-sm text-blue-100/95 leading-relaxed mb-3">{story.story_text}</p>
                {story.course_name && (
                  <p className="text-xs font-semibold text-blue-200/80 pt-2 border-t border-white/10">
                    Program: {story.course_name}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
