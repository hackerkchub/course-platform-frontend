import React from 'react';
import Link from 'next/link';
import { PromoBannerBar } from './promo-banner-bar';
import { LearningBenefitsSection } from './learning-benefits-section';
import { ExploreCategoriesSection } from './explore-categories-section';
import { PopularCoursesSection } from './popular-courses-section';
import { WhyChooseSection } from './why-choose-section';
import { ExpertFacultySection } from './expert-faculty-section';
import { SuccessStoriesSection } from './success-stories-section';
import { TestimonialsCarousel } from './testimonials-carousel';
import { AppPromoSection } from './app-promo-section';
import { FaqAccordion } from './faq-accordion';
import { Button } from '@/components/ui/button';
import { ArrowRight, HelpCircle } from 'lucide-react';
import type { PublicHomepagePayload } from '@/types/homepage';

export function HomepageSectionRenderer({
  homepage,
  heroSlot,
  whyChooseMethodologySlot,
  faqSlot,
}: {
  homepage: PublicHomepagePayload;
  heroSlot: React.ReactNode;
  whyChooseMethodologySlot?: React.ReactNode;
  faqSlot?: React.ReactNode;
}) {
  const orderedSections = [...(homepage.sections || [])]
    .filter((s) => s.is_visible)
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <>
      {orderedSections.map((section) => {
        switch (section.section_key) {
          case 'banners':
            return (
              <PromoBannerBar
                key="banners"
                banners={homepage.settings.banners}
              />
            );

          case 'hero':
            return <React.Fragment key="hero">{heroSlot}</React.Fragment>;

          case 'learning_benefits':
            return (
              <LearningBenefitsSection
                key="learning_benefits"
                section={section}
                benefits={homepage.settings.benefits}
              />
            );

          case 'categories':
            return (
              <ExploreCategoriesSection
                key="categories"
                section={section}
                categories={homepage.categories}
              />
            );

          case 'popular_courses':
            return (
              <PopularCoursesSection
                key="popular_courses"
                section={section}
                courses={homepage.popular_courses}
                categories={homepage.categories}
              />
            );

          case 'why_choose_us':
            return (
              <WhyChooseSection
                key="why_choose_us"
                section={section}
                items={homepage.settings.why_choose}
                methodologySlot={whyChooseMethodologySlot}
              />
            );

          case 'expert_faculty':
            return (
              <ExpertFacultySection
                key="expert_faculty"
                section={section}
                instructors={homepage.instructors}
              />
            );

          case 'success_stories':
            return (
              <SuccessStoriesSection
                key="success_stories"
                section={section}
                stories={homepage.success_stories}
                stats={homepage.stats}
              />
            );

          case 'testimonials':
            return (
              <TestimonialsCarousel
                key="testimonials"
                section={section}
                testimonials={homepage.testimonials}
              />
            );

          case 'app_promo':
            return (
              <AppPromoSection
                key="app_promo"
                section={section}
                appPromo={homepage.settings.app_promo}
              />
            );

          case 'faq':
            return (
              <section
                key="faq"
                id="faq"
                className="py-16 md:py-20 bg-slate-50 dark:bg-slate-900/40"
              >
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center space-y-3 mb-10">
                    {section.badge_text && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        {section.badge_text}
                      </span>
                    )}
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      {section.title || 'Frequently Asked Questions'}
                    </h2>
                    {section.subtitle && (
                      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                        {section.subtitle}
                      </p>
                    )}
                  </div>

                  {faqSlot || (
                    <>
                      <FaqAccordion
                        faqs={homepage.faqs}
                        maxItems={Number(section.config_json?.max_items || 7)}
                      />

                      <div className="mt-8 text-center">
                        <Link href="/faq">
                          <Button variant="outline" className="rounded-full font-semibold gap-2">
                            <span>View All FAQs</span>
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </>
  );
}
