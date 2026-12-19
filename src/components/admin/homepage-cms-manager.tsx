'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardHeading } from '@/components/dashboard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { HomepageCmsCollections } from '@/components/admin/homepage-cms-collections';
import { DEFAULT_HOMEPAGE_PAYLOAD, homepageAdminApi } from '@/lib/api/homepage';
import { getErrorMessage } from '@/lib/utils';
import type {
  AdminHomepageOverview,
  HomepageBannerItem,
  HomepageFaqItem,
  HomepageFeatureCardItem,
  HomepageSectionConfig,
  HomepageSettings,
  HomepageSuccessStory,
  HomepageTestimonial,
} from '@/types/homepage';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';

type ActiveTab = 'sections' | 'hero_banners' | 'benefits_why' | 'social_proof' | 'faqs' | 'app_footer_seo';

const ICON_OPTIONS = [
  'Users',
  'Video',
  'PlayCircle',
  'FileText',
  'ClipboardCheck',
  'Headphones',
  'Layers',
  'GraduationCap',
  'Code',
  'Clock',
  'Briefcase',
  'ShieldCheck',
  'Sparkles',
];

export function HomepageCmsManager() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('sections');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [settings, setSettings] = useState<HomepageSettings>(DEFAULT_HOMEPAGE_PAYLOAD.settings);
  const [sections, setSections] = useState<HomepageSectionConfig[]>(DEFAULT_HOMEPAGE_PAYLOAD.sections);
  const [testimonials, setTestimonials] = useState<HomepageTestimonial[]>([]);
  const [successStories, setSuccessStories] = useState<HomepageSuccessStory[]>([]);
  const [faqs, setFaqs] = useState<HomepageFaqItem[]>(DEFAULT_HOMEPAGE_PAYLOAD.faqs);
  const [overview, setOverview] = useState<AdminHomepageOverview | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setNotice(null);
      const data = await homepageAdminApi.getOverview();
      setOverview(data);
      setSettings(data.settings);
      setSections(data.sections);
      setTestimonials(data.testimonials || []);
      setSuccessStories(data.success_stories || []);
      setFaqs(data.faqs || []);
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  };

  const handleUpload = async (
    file: File | undefined,
    key: string,
    onUrl: (url: string) => void
  ) => {
    if (!file) return;
    try {
      setUploadingKey(key);
      const url = await homepageAdminApi.uploadImage(file);
      onUrl(url);
      showNotice('success', 'Image uploaded. Click Save Changes to persist.');
    } catch (err) {
      showNotice('error', getErrorMessage(err));
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveSections = async () => {
    try {
      setSaving(true);
      setNotice(null);
      const normalized = sections.map((s, idx) => ({ ...s, display_order: idx + 1 }));
      const saved = await homepageAdminApi.updateSections(normalized);
      setSections(saved);
      showNotice('success', 'Homepage section order, visibility & featured picks updated.');
    } catch (err) {
      showNotice('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettingsBlock = async (blockPayload: Partial<HomepageSettings>, label: string) => {
    try {
      setSaving(true);
      setNotice(null);
      const updated = await homepageAdminApi.updateSettings(blockPayload);
      setSettings(updated);
      showNotice('success', `${label} saved successfully.`);
    } catch (err) {
      showNotice('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections(copy.map((s, idx) => ({ ...s, display_order: idx + 1 })));
  };

  const toggleFeaturedCourse = (courseId: number) => {
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.section_key !== 'popular_courses') return sec;
        const current = Array.isArray(sec.config_json?.featured_course_ids)
          ? sec.config_json.featured_course_ids
          : [];
        const nextIds = current.includes(courseId)
          ? current.filter((id) => id !== courseId)
          : [...current, courseId];
        return {
          ...sec,
          config_json: {
            ...(sec.config_json || {}),
            featured_course_ids: nextIds,
          },
        };
      })
    );
  };

  const updateCardList = (
    listKey: 'benefits' | 'why_choose',
    idx: number,
    patch: Partial<HomepageFeatureCardItem>
  ) => {
    setSettings((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const addBanner = () => {
    const next: HomepageBannerItem = {
      id: `banner-${Date.now()}`,
      label: 'Update',
      text: 'New cohort enrollment information and curriculum highlights.',
      cta_label: 'Explore Courses',
      cta_href: '/courses',
      is_active: true,
    };
    setSettings((prev) => ({ ...prev, banners: [...prev.banners, next] }));
  };

  const tabs: Array<{ id: ActiveTab; label: string }> = [
    { id: 'sections', label: 'Sections & Featured Courses' },
    { id: 'hero_banners', label: 'Hero & Banners' },
    { id: 'benefits_why', label: 'Benefits & Why Choose' },
    { id: 'social_proof', label: 'Testimonials & Stories' },
    { id: 'faqs', label: 'FAQs' },
    { id: 'app_footer_seo', label: 'App Promo, Footer & SEO' },
  ];

  const popularSection = sections.find((s) => s.section_key === 'popular_courses');
  const selectedFeaturedCourseIds = popularSection?.config_json?.featured_course_ids || [];
  const catalogCourses = overview?.catalog_summary?.courses || overview?.popular_courses || [];

  return (
    <div className="space-y-6">
      <DashboardHeading
        title="Homepage CMS Management"
        description="Configure sections, ordering, hero messaging, banners, testimonials, success stories, FAQs, footer details, and SEO metadata."
        action={
          <div className="flex items-center gap-2">
            <Link href="/" target="_blank">
              <Button size="sm" variant="outline" className="gap-1.5">
                <ExternalLink className="w-4 h-4" />
                View Homepage
              </Button>
            </Link>
            <Button size="sm" variant="outline" onClick={loadData} disabled={loading} className="gap-1.5">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {notice && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300'
              : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Sections Ordering, Visibility & Featured Course Selection */}
      {activeTab === 'sections' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  Section Ordering & Visibility
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reorder sections or toggle visibility. Public homepage renders visible sections in exact order.
                </p>
              </div>
              <Button variant="primary" onClick={handleSaveSections} disabled={saving} className="gap-1.5">
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Section Layout'}
              </Button>
            </div>

            <div className="space-y-3">
              {sections.map((sec, idx) => (
                <div
                  key={sec.section_key}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                >
                  <div className="lg:col-span-3 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {sec.section_key}
                      </p>
                      <Badge variant={sec.is_visible ? 'success' : 'secondary'}>
                        {sec.is_visible ? 'Visible' : 'Hidden'}
                      </Badge>
                    </div>
                  </div>

                  <div className="lg:col-span-4">
                    <Input
                      aria-label={`Title for ${sec.section_key}`}
                      value={sec.title}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                        )
                      }
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <Input
                      aria-label={`Badge for ${sec.section_key}`}
                      placeholder="Badge text (optional)"
                      value={sec.badge_text || ''}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, badge_text: e.target.value || null } : s
                          )
                        )
                      }
                    />
                  </div>

                  <div className="lg:col-span-2 flex items-center justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Move ${sec.section_key} up`}
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Move ${sec.section_key} down`}
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant={sec.is_visible ? 'outline' : 'secondary'}
                      aria-label={`Toggle ${sec.section_key} visibility`}
                      onClick={() =>
                        setSections((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, is_visible: !s.is_visible } : s
                          )
                        )
                      }
                    >
                      {sec.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Featured Courses Picker + Shortcuts */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Pinned Popular / Featured Courses
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prioritize specific published courses in the Popular Courses section (then click Save Section Layout above).
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Link href="/admin/courses" className="text-blue-600 font-semibold hover:underline">
                  Manage Courses →
                </Link>
                <Link href="/admin/categories" className="text-blue-600 font-semibold hover:underline">
                  Manage Categories →
                </Link>
                <Link href="/admin/instructors" className="text-blue-600 font-semibold hover:underline">
                  Manage Faculty →
                </Link>
              </div>
            </div>

            {catalogCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {catalogCourses.map((course) => {
                  const selected = selectedFeaturedCourseIds.includes(course.id);
                  return (
                    <label
                      key={course.id}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                        selected
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleFeaturedCourse(course.id)}
                        className="mt-1"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {course.course_name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {course.category?.name || 'Course'}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No published catalog courses available yet. Create and publish courses from Courses Management.
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Hero & Promotional Banners */}
      {activeTab === 'hero_banners' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Hero Section Content</h2>
              <Button
                variant="primary"
                disabled={saving}
                onClick={() => handleSaveSettingsBlock({ hero: settings.hero }, 'Hero settings')}
                className="gap-1.5"
              >
                <Save className="w-4 h-4" />
                Save Hero
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Promotional Badge"
                value={settings.hero.badge_text || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, badge_text: e.target.value || null },
                  })
                }
              />
              <Input
                label="Hero Image Alt Text"
                value={settings.hero.image_alt || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, image_alt: e.target.value || null },
                  })
                }
              />
            </div>

            <Input
              label="Main Hero Heading (H1)"
              value={settings.hero.title}
              onChange={(e) =>
                setSettings({ ...settings, hero: { ...settings.hero, title: e.target.value } })
              }
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Hero Subtitle
              </label>
              <textarea
                rows={3}
                value={settings.hero.subtitle}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, subtitle: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="Primary CTA Label"
                value={settings.hero.primary_cta_label}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, primary_cta_label: e.target.value },
                  })
                }
              />
              <Input
                label="Primary CTA Link"
                value={settings.hero.primary_cta_href}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, primary_cta_href: e.target.value },
                  })
                }
              />
              <Input
                label="Secondary CTA Label"
                value={settings.hero.secondary_cta_label || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, secondary_cta_label: e.target.value || null },
                  })
                }
              />
              <Input
                label="Secondary CTA Link"
                value={settings.hero.secondary_cta_href || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, secondary_cta_href: e.target.value || null },
                  })
                }
              />
            </div>

            <div className="flex items-end gap-2">
              <Input
                label="Hero Visual Image URL (Optional)"
                value={settings.hero.image_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, image_url: e.target.value || null },
                  })
                }
              />
              <label className="cursor-pointer shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 h-11 text-xs font-semibold hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKey === 'hero_img' ? 'Uploading...' : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload(e.target.files?.[0], 'hero_img', (url) =>
                      setSettings((s) => ({ ...s, hero: { ...s.hero, image_url: url } }))
                    )
                  }
                />
              </label>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Promotional Announcement Banners
                </h2>
                <p className="text-xs text-slate-500">
                  Control announcement strips displayed above the hero section.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={addBanner} className="gap-1.5">
                  <Plus className="w-4 h-4" />
                  Add Banner
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={saving}
                  onClick={() => handleSaveSettingsBlock({ banners: settings.banners }, 'Banners')}
                  className="gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Save Banners
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {settings.banners.map((banner, idx) => (
                <div
                  key={banner.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={banner.is_active}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            banners: prev.banners.map((b, i) =>
                              i === idx ? { ...b, is_active: e.target.checked } : b
                            ),
                          }))
                        }
                      />
                      Banner Active
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          banners: prev.banners.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Input
                      label="Label"
                      value={banner.label || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          banners: prev.banners.map((b, i) =>
                            i === idx ? { ...b, label: e.target.value || null } : b
                          ),
                        }))
                      }
                    />
                    <Input
                      label="CTA Label"
                      value={banner.cta_label || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          banners: prev.banners.map((b, i) =>
                            i === idx ? { ...b, cta_label: e.target.value || null } : b
                          ),
                        }))
                      }
                    />
                    <Input
                      label="CTA Link"
                      value={banner.cta_href || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          banners: prev.banners.map((b, i) =>
                            i === idx ? { ...b, cta_href: e.target.value || null } : b
                          ),
                        }))
                      }
                    />
                  </div>
                  <Input
                    label="Announcement Message"
                    value={banner.text}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        banners: prev.banners.map((b, i) =>
                          i === idx ? { ...b, text: e.target.value } : b
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 3: Benefits & Why Choose */}
      {activeTab === 'benefits_why' && (
        <div className="space-y-6">
          {(['benefits', 'why_choose'] as const).map((listKey) => (
            <Card key={listKey} className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {listKey === 'benefits'
                    ? 'Learning Benefits Cards'
                    : 'Why Choose Platform Cards'}
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        [listKey]: [
                          ...prev[listKey],
                          {
                            key: `${listKey}-${Date.now()}`,
                            title: 'New Highlight',
                            description: 'Describe this platform benefit clearly.',
                            icon: 'Sparkles',
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Card
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={saving}
                    onClick={() =>
                      handleSaveSettingsBlock(
                        { [listKey]: settings[listKey] },
                        listKey === 'benefits' ? 'Learning Benefits' : 'Why Choose items'
                      )
                    }
                  >
                    <Save className="w-4 h-4 mr-1" />
                    Save Changes
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {settings[listKey].map((item, idx) => (
                  <div
                    key={item.key || idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={item.icon}
                        aria-label="Card icon"
                        onChange={(e) => updateCardList(listKey, idx, { icon: e.target.value })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {ICON_OPTIONS.map((iconName) => (
                          <option key={iconName} value={iconName}>
                            {iconName}
                          </option>
                        ))}
                      </select>
                      {settings[listKey].length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              [listKey]: prev[listKey].filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <Input
                      label="Title"
                      value={item.title}
                      onChange={(e) => updateCardList(listKey, idx, { title: e.target.value })}
                    />
                    <Input
                      label="Description"
                      value={item.description}
                      onChange={(e) =>
                        updateCardList(listKey, idx, { description: e.target.value })
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 4: Testimonials & Success Stories */}
      {activeTab === 'social_proof' && (
        <HomepageCmsCollections
          mode="testimonials_stories"
          testimonials={testimonials}
          successStories={successStories}
          faqs={faqs}
          onTestimonialsChange={setTestimonials}
          onSuccessStoriesChange={setSuccessStories}
          onFaqsChange={setFaqs}
          onNotice={showNotice}
        />
      )}

      {/* Tab 5: FAQs */}
      {activeTab === 'faqs' && (
        <HomepageCmsCollections
          mode="faqs"
          testimonials={testimonials}
          successStories={successStories}
          faqs={faqs}
          onTestimonialsChange={setTestimonials}
          onSuccessStoriesChange={setSuccessStories}
          onFaqsChange={setFaqs}
          onNotice={showNotice}
        />
      )}

      {/* Tab 6: App Promo, Footer & SEO */}
      {activeTab === 'app_footer_seo' && (
        <div className="space-y-6">
          {/* App Promo */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                App Promotion Section
              </h2>
              <Button
                variant="primary"
                disabled={saving}
                onClick={() =>
                  handleSaveSettingsBlock({ app_promo: settings.app_promo }, 'App Promo')
                }
              >
                <Save className="w-4 h-4 mr-1" />
                Save App Promo
              </Button>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={settings.app_promo.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: { ...settings.app_promo, enabled: e.target.checked },
                  })
                }
              />
              Enable App Promo section on homepage
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="Badge Text"
                value={settings.app_promo.badge_text || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: { ...settings.app_promo, badge_text: e.target.value || null },
                  })
                }
              />
              <Input
                label="Title"
                value={settings.app_promo.title}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: { ...settings.app_promo, title: e.target.value },
                  })
                }
              />
            </div>
            <Input
              label="Subtitle"
              value={settings.app_promo.subtitle}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  app_promo: { ...settings.app_promo, subtitle: e.target.value },
                })
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="Google Play URL (Optional)"
                value={settings.app_promo.google_play_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: {
                      ...settings.app_promo,
                      google_play_url: e.target.value || null,
                    },
                  })
                }
              />
              <Input
                label="App Store URL (Optional)"
                value={settings.app_promo.app_store_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: { ...settings.app_promo, app_store_url: e.target.value || null },
                  })
                }
              />
            </div>
            <div className="flex items-end gap-2">
              <Input
                label="Mockup Image URL (Optional)"
                value={settings.app_promo.mockup_image_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    app_promo: { ...settings.app_promo, mockup_image_url: e.target.value || null },
                  })
                }
              />
              <label className="cursor-pointer shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 h-11 text-xs font-semibold hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKey === 'app_mockup' ? '...' : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload(e.target.files?.[0], 'app_mockup', (url) =>
                      setSettings((s) => ({
                        ...s,
                        app_promo: { ...s.app_promo, mockup_image_url: url },
                      }))
                    )
                  }
                />
              </label>
            </div>
          </Card>

          {/* Footer Settings */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Footer Content & Social Links
              </h2>
              <Button
                variant="primary"
                disabled={saving}
                onClick={() => handleSaveSettingsBlock({ footer: settings.footer }, 'Footer')}
              >
                <Save className="w-4 h-4 mr-1" />
                Save Footer
              </Button>
            </div>
            <Input
              label="About Description"
              value={settings.footer.about_text}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  footer: { ...settings.footer, about_text: e.target.value },
                })
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Support Email"
                value={settings.footer.support_email || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: { ...settings.footer, support_email: e.target.value || null },
                  })
                }
              />
              <Input
                label="Contact Phone"
                value={settings.footer.contact_phone || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: { ...settings.footer, contact_phone: e.target.value || null },
                  })
                }
              />
              <Input
                label="Copyright Text"
                value={settings.footer.copyright_text || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: { ...settings.footer, copyright_text: e.target.value || null },
                  })
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="LinkedIn URL"
                value={settings.footer.social_links?.linkedin || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: {
                      ...settings.footer,
                      social_links: {
                        ...settings.footer.social_links,
                        linkedin: e.target.value || null,
                      },
                    },
                  })
                }
              />
              <Input
                label="YouTube URL"
                value={settings.footer.social_links?.youtube || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: {
                      ...settings.footer,
                      social_links: {
                        ...settings.footer.social_links,
                        youtube: e.target.value || null,
                      },
                    },
                  })
                }
              />
              <Input
                label="GitHub URL"
                value={settings.footer.social_links?.github || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    footer: {
                      ...settings.footer,
                      social_links: {
                        ...settings.footer.social_links,
                        github: e.target.value || null,
                      },
                    },
                  })
                }
              />
            </div>
          </Card>

          {/* SEO Metadata */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Homepage SEO & OpenGraph Metadata
              </h2>
              <Button
                variant="primary"
                disabled={saving}
                onClick={() => handleSaveSettingsBlock({ seo: settings.seo }, 'SEO Metadata')}
              >
                <Save className="w-4 h-4 mr-1" />
                Save SEO Metadata
              </Button>
            </div>
            <Input
              label="Meta Title"
              value={settings.seo.meta_title}
              onChange={(e) =>
                setSettings({ ...settings, seo: { ...settings.seo, meta_title: e.target.value } })
              }
            />
            <Input
              label="Meta Description"
              value={settings.seo.meta_description}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seo: { ...settings.seo, meta_description: e.target.value },
                })
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="OpenGraph Title"
                value={settings.seo.og_title || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, og_title: e.target.value || null },
                  })
                }
              />
              <Input
                label="Canonical URL (Optional)"
                value={settings.seo.canonical_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, canonical_url: e.target.value || null },
                  })
                }
              />
            </div>
            <Input
              label="OpenGraph Description"
              value={settings.seo.og_description || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seo: { ...settings.seo, og_description: e.target.value || null },
                })
              }
            />
            <div className="flex items-end gap-2">
              <Input
                label="OpenGraph Image URL (Optional)"
                value={settings.seo.og_image_url || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, og_image_url: e.target.value || null },
                  })
                }
              />
              <label className="cursor-pointer shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 h-11 text-xs font-semibold hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKey === 'seo_og' ? '...' : 'Upload'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload(e.target.files?.[0], 'seo_og', (url) =>
                      setSettings((s) => ({ ...s, seo: { ...s.seo, og_image_url: url } }))
                    )
                  }
                />
              </label>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
