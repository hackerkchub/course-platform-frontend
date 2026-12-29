import React from 'react';
import Link from 'next/link';
import { Mail, Phone, ExternalLink } from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { BRAND_CONFIG } from '@/config/brand';
import type { HomepageCategory, HomepageFooterSettings } from '@/types/homepage';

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

  const socialEntries = [
    { key: 'linkedin', label: 'LinkedIn', url: socialLinks.linkedin },
    { key: 'youtube', label: 'YouTube', url: socialLinks.youtube },
    { key: 'twitter', label: 'X / Twitter', url: socialLinks.twitter },
    { key: 'instagram', label: 'Instagram', url: socialLinks.instagram },
    { key: 'github', label: 'GitHub', url: socialLinks.github },
  ].filter((item): item is { key: string; label: string; url: string } => Boolean(item.url));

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
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {socialEntries.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-blue-500 hover:text-white transition-colors"
                  >
                    <span>{item.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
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
      </div>
    </footer>
  );
}

export default Footer;
