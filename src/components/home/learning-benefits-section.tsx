import React from 'react';
import { Card } from '@/components/ui/card';
import { HomepageIcon } from './homepage-icons';
import type { HomepageFeatureCardItem, HomepageSectionConfig } from '@/types/homepage';

const TONE_CLASSES = [
  'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
  'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
  'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
  'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
];

export function LearningBenefitsSection({
  section,
  benefits,
}: {
  section?: HomepageSectionConfig;
  benefits: HomepageFeatureCardItem[];
}) {
  const maxItems = Number(section?.config_json?.max_items || 6);
  const items = (benefits || []).slice(0, maxItems);
  if (items.length === 0) return null;

  return (
    <section className="py-16 md:py-20 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          {section?.badge_text && (
            <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              {section.badge_text}
            </span>
          )}
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {section?.title || 'Everything You Need to Master Modern Skills'}
          </h2>
          {section?.subtitle && (
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {section.subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, idx) => (
            <Card
              key={item.key || idx}
              className="p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900 hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-none hover:border-blue-200 dark:hover:border-blue-800 transition-all duration-200"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${TONE_CLASSES[idx % TONE_CLASSES.length]}`}
              >
                <HomepageIcon name={item.icon} className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
