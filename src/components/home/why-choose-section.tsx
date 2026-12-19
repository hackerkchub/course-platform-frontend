import React from 'react';
import { Card } from '@/components/ui/card';
import { HomepageIcon } from './homepage-icons';
import type { HomepageFeatureCardItem, HomepageSectionConfig } from '@/types/homepage';

export function WhyChooseSection({
  section,
  items,
  methodologySlot,
}: {
  section?: HomepageSectionConfig;
  items: HomepageFeatureCardItem[];
  methodologySlot?: React.ReactNode;
}) {
  const maxItems = Number(section?.config_json?.max_items || 6);
  const advantages = (items || []).slice(0, maxItems);

  return (
    <section
      id="why-choose-us"
      className="py-16 md:py-20 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {methodologySlot || (
          <div className="text-center max-w-2xl mx-auto space-y-3">
            {section?.badge_text && (
              <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                {section.badge_text}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {section?.title || 'Why Choose Vidyarthiwala'}
            </h2>
            {section?.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {section.subtitle}
              </p>
            )}
          </div>
        )}

        {advantages.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {advantages.map((adv, idx) => (
              <Card
                key={adv.key || idx}
                className="p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-md transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/20">
                    <HomepageIcon name={adv.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                      {adv.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {adv.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
