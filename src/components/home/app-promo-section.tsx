import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Smartphone, PlaySquare, ArrowRight } from 'lucide-react';
import type { HomepageAppPromoSettings, HomepageSectionConfig } from '@/types/homepage';

export function AppPromoSection({
  section,
  appPromo,
}: {
  section?: HomepageSectionConfig;
  appPromo: HomepageAppPromoSettings;
}) {
  if (!appPromo?.enabled) return null;

  return (
    <section className="py-16 md:py-20 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#13294B] to-blue-900 text-white p-8 sm:p-12 lg:p-14 overflow-hidden relative shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              {(appPromo.badge_text || section?.badge_text) && (
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-200">
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  {appPromo.badge_text || section?.badge_text}
                </span>
              )}

              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                {appPromo.title || section?.title}
              </h2>

              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
                {appPromo.subtitle || section?.subtitle}
              </p>

              {Array.isArray(appPromo.features) && appPromo.features.length > 0 && (
                <ul className="space-y-3">
                  {appPromo.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-blue-50">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {appPromo.google_play_url && (
                  <a
                    href={appPromo.google_play_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-900 px-5 py-3 text-sm font-bold hover:bg-blue-50 transition-colors shadow-sm"
                  >
                    <PlaySquare className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    Google Play
                  </a>
                )}
                {appPromo.app_store_url && (
                  <a
                    href={appPromo.app_store_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 text-white px-5 py-3 text-sm font-bold hover:bg-white/20 transition-colors"
                  >
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    App Store
                  </a>
                )}
                {!appPromo.google_play_url && !appPromo.app_store_url && (
                  <Link href="/courses">
                    <Button
                      variant="primary"
                      size="lg"
                      className="rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold gap-2"
                    >
                      <span>Start Learning on Web</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              {appPromo.mockup_image_url ? (
                <Image
                  src={appPromo.mockup_image_url}
                  alt={appPromo.title || 'Learning portal preview'}
                  width={360}
                  height={420}
                  className="rounded-2xl border border-white/20 shadow-2xl object-cover max-h-[360px] w-auto"
                  loading="lazy"
                  unoptimized
                />
              ) : (
                <div className="w-full max-w-[300px] rounded-[2rem] border-4 border-slate-700 bg-slate-950 p-4 shadow-2xl">
                  <div className="w-16 h-1.5 rounded-full bg-slate-800 mx-auto mb-4" />
                  <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 mb-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                      Vidyarthiwala Portal
                    </p>
                    <p className="text-base font-bold text-white mt-1">
                      Structured Video Modules & Labs
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                      <p className="text-xs font-bold text-white">Live Cohort Sessions</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Join sessions & ask instructors directly
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                      <p className="text-xs font-bold text-white">Assessments & Certificates</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Track mastery & verify completion credentials
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
