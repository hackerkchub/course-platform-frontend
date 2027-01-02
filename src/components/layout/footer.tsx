import React from 'react';
import Link from 'next/link';
import { Mail, Phone } from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { BRAND_CONFIG } from '@/config/brand';
import { APPROVED_BUSINESS_IDENTITY } from '@/lib/seo/organization-schema';
import { LinkedinIcon, TwitterIcon, GithubIcon } from '@/components/ui/social-icons';
import type { HomepageCategory, HomepageFooterSettings } from '@/types/homepage';

function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function YoutubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export interface FooterProps {
  categories?: HomepageCategory[];
  footerConfig?: Partial<HomepageFooterSettings>;
}

const DEFAULT_ABOUT =
  'Vidyarthiwala — Seekho. Badho. Empowering learners through structured technology education, hands-on practice, and project-based mastery.';

export function Footer({ categories = [], footerConfig }: FooterProps = {}) {
  const envPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE || '';
  const envEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '';

  const contactPhone = footerConfig?.contact_phone || envPhone;
  const supportEmail = footerConfig?.support_email || envEmail;
  const aboutText = footerConfig?.about_text || DEFAULT_ABOUT;
  const copyrightText = footerConfig?.copyright_text || 'All rights reserved.';
  const socialLinks = footerConfig?.social_links || {};

  type SocialEntry = {
    key: string;
    label: string;
    url: string | null | undefined;
    icon: React.ComponentType<{ className?: string }>;
  };

  const rawSocialEntries: SocialEntry[] = [
    {
      key: 'linkedin',
      label: 'LinkedIn',
      url: socialLinks.linkedin || APPROVED_BUSINESS_IDENTITY.approvedSameAs[0],
      icon: LinkedinIcon,
    },
    { key: 'youtube', label: 'YouTube', url: socialLinks.youtube, icon: YoutubeIcon },
    { key: 'twitter', label: 'X / Twitter', url: socialLinks.twitter, icon: TwitterIcon },
    {
      key: 'instagram',
      label: 'Instagram',
      url: socialLinks.instagram || APPROVED_BUSINESS_IDENTITY.approvedSameAs[1],
      icon: InstagramIcon,
    },
    { key: 'github', label: 'GitHub', url: socialLinks.github, icon: GithubIcon },
  ];

  const socialEntries = rawSocialEntries.filter(
    (item): item is SocialEntry & { url: string } => Boolean(item.url)
  );

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center text-white w-fit focus-ring rounded-lg">
              <BrandLogo variant="mark-text" theme="dark" showTagline />
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">{aboutText}</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {APPROVED_BUSINESS_IDENTITY.operatingOfficeSummary}
            </p>
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {socialEntries.map((item) => {
                  const SocialIcon = item.icon;
                  return (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${BRAND_CONFIG.name} on ${item.label}`}
                      title={item.label}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:border-blue-500 hover:text-white focus-ring transition-colors"
                    >
                      <span aria-hidden="true">
                        <SocialIcon className="w-4 h-4" />
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dynamic Categories / Programs */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Programs & Tracks
            </h4>
            <ul className="space-y-2.5 text-sm">
              {categories.filter((c) => {
                const cnt = c.total_courses ?? c.course_count;
                return cnt === undefined || Number(cnt) > 0;
              }).length > 0 ? (
                categories
                  .filter((c) => {
                    const cnt = c.total_courses ?? c.course_count;
                    return cnt === undefined || Number(cnt) > 0;
                  })
                  .slice(0, 5)
                  .map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/categories/${encodeURIComponent(cat.slug)}`}
                        className="text-slate-400 hover:text-white transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{cat.name}</span>
                        {typeof cat.total_courses === 'number' && cat.total_courses > 0 && (
                          <span className="text-[11px] text-slate-500">{cat.total_courses}</span>
                        )}
                      </Link>
                    </li>
                  ))
              ) : (
                <>
                  <li>
                    <Link href="/courses" className="text-slate-400 hover:text-white transition-colors">
                      All Courses
                    </Link>
                  </li>
                  <li>
                    <Link href="/categories" className="text-slate-400 hover:text-white transition-colors">
                      Explore Categories
                    </Link>
                  </li>
                  <li>
                    <Link href="/instructors" className="text-slate-400 hover:text-white transition-colors">
                      Expert Faculty
                    </Link>
                  </li>
                </>
              )}
              <li className="pt-1">
                <Link
                  href="/categories"
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Browse All Categories →
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="text-slate-400 hover:text-white transition-colors">
                  All Courses
                </Link>
              </li>
              <li>
                <Link href="/instructors" className="text-slate-400 hover:text-white transition-colors">
                  Instructors
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-slate-400 hover:text-white transition-colors">
                  Technical Blog
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-400 hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/why-choose-us" className="text-slate-400 hover:text-white transition-colors">
                  Why Choose Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-slate-400 hover:text-white transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-slate-400 hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">
              Admissions & Support
            </h4>
            <ul className="space-y-3 text-sm">
              {contactPhone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                  <a
                    href={`tel:${contactPhone.replace(/\s+/g, '')}`}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {contactPhone}
                  </a>
                </li>
              )}
              {supportEmail && (
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                  <a
                    href={`mailto:${supportEmail}`}
                    className="text-slate-300 hover:text-white transition-colors truncate"
                  >
                    {supportEmail}
                  </a>
                </li>
              )}
              <li>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600 hover:border-blue-500 transition-colors"
                >
                  Online Help & Inquiries →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {BRAND_CONFIG.name}. {copyrightText}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link href="/refund-policy" className="hover:text-white transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>

        {/* Subtle Parent Organization Attribution */}
        <div className="mt-4 pt-4 border-t border-slate-800/60 text-center">
          <p className="text-[11px] text-slate-500">
            Vidyarthiwala is a platform by Softmaxs Solution LLP.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
