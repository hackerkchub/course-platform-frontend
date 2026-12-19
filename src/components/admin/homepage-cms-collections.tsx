'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { homepageAdminApi } from '@/lib/api/homepage';
import { getErrorMessage } from '@/lib/utils';
import type {
  HomepageFaqItem,
  HomepageSuccessStory,
  HomepageTestimonial,
} from '@/types/homepage';
import { Plus, Edit3, Trash2, Upload, Star, HelpCircle, Trophy } from 'lucide-react';

interface CollectionsProps {
  mode: 'testimonials_stories' | 'faqs';
  testimonials: HomepageTestimonial[];
  successStories: HomepageSuccessStory[];
  faqs: HomepageFaqItem[];
  onTestimonialsChange: (items: HomepageTestimonial[]) => void;
  onSuccessStoriesChange: (items: HomepageSuccessStory[]) => void;
  onFaqsChange: (items: HomepageFaqItem[]) => void;
  onNotice: (type: 'success' | 'error', msg: string) => void;
}

export function HomepageCmsCollections({
  mode,
  testimonials,
  successStories,
  faqs,
  onTestimonialsChange,
  onSuccessStoriesChange,
  onFaqsChange,
  onNotice,
}: CollectionsProps) {
  // Testimonial Dialog State
  const [testiModalOpen, setTestiModalOpen] = useState(false);
  const [editingTesti, setEditingTesti] = useState<HomepageTestimonial | null>(null);
  const [testiForm, setTestiForm] = useState({
    student_name: '',
    student_role: '',
    course_name: '',
    profile_image_url: '',
    rating: 5,
    review_text: '',
    video_url: '',
    is_published: true,
    display_order: 0,
  });
  const [testiSaving, setTestiSaving] = useState(false);

  // Success Story Dialog State
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<HomepageSuccessStory | null>(null);
  const [storyForm, setStoryForm] = useState({
    student_name: '',
    achievement_title: '',
    course_name: '',
    score_or_outcome: '',
    story_text: '',
    avatar_url: '',
    is_published: true,
    display_order: 0,
  });
  const [storySaving, setStorySaving] = useState(false);

  // FAQ Dialog State
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<HomepageFaqItem | null>(null);
  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: 'General',
    is_active: true,
    display_order: 0,
  });
  const [faqSaving, setFaqSaving] = useState(false);

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'testimonial' | 'story' | 'faq';
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const handleImageUpload = async (
    file: File | undefined,
    fieldKey: string,
    onDone: (url: string) => void
  ) => {
    if (!file) return;
    try {
      setUploadingField(fieldKey);
      const url = await homepageAdminApi.uploadImage(file);
      onDone(url);
      onNotice('success', 'Image uploaded successfully.');
    } catch (err) {
      onNotice('error', getErrorMessage(err));
    } finally {
      setUploadingField(null);
    }
  };

  // Testimonials handlers
  const openCreateTestimonial = () => {
    setEditingTesti(null);
    setTestiForm({
      student_name: '',
      student_role: '',
      course_name: '',
      profile_image_url: '',
      rating: 5,
      review_text: '',
      video_url: '',
      is_published: true,
      display_order: testimonials.length + 1,
    });
    setTestiModalOpen(true);
  };

  const openEditTestimonial = (item: HomepageTestimonial) => {
    setEditingTesti(item);
    setTestiForm({
      student_name: item.student_name,
      student_role: item.student_role || '',
      course_name: item.course_name,
      profile_image_url: item.profile_image_url || '',
      rating: item.rating,
      review_text: item.review_text,
      video_url: item.video_url || '',
      is_published: item.is_published,
      display_order: item.display_order,
    });
    setTestiModalOpen(true);
  };

  const saveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setTestiSaving(true);
      const payload = {
        ...testiForm,
        student_role: testiForm.student_role || null,
        profile_image_url: testiForm.profile_image_url || null,
        video_url: testiForm.video_url || null,
      };
      if (editingTesti) {
        const updated = await homepageAdminApi.updateTestimonial(editingTesti.id, payload);
        onTestimonialsChange(testimonials.map((t) => (t.id === updated.id ? updated : t)));
        onNotice('success', 'Testimonial updated.');
      } else {
        const created = await homepageAdminApi.createTestimonial(payload);
        onTestimonialsChange([...testimonials, created]);
        onNotice('success', 'Testimonial created.');
      }
      setTestiModalOpen(false);
    } catch (err) {
      onNotice('error', getErrorMessage(err));
    } finally {
      setTestiSaving(false);
    }
  };

  // Success Stories handlers
  const openCreateStory = () => {
    setEditingStory(null);
    setStoryForm({
      student_name: '',
      achievement_title: '',
      course_name: '',
      score_or_outcome: '',
      story_text: '',
      avatar_url: '',
      is_published: true,
      display_order: successStories.length + 1,
    });
    setStoryModalOpen(true);
  };

  const openEditStory = (item: HomepageSuccessStory) => {
    setEditingStory(item);
    setStoryForm({
      student_name: item.student_name,
      achievement_title: item.achievement_title,
      course_name: item.course_name || '',
      score_or_outcome: item.score_or_outcome || '',
      story_text: item.story_text,
      avatar_url: item.avatar_url || '',
      is_published: item.is_published,
      display_order: item.display_order,
    });
    setStoryModalOpen(true);
  };

  const saveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setStorySaving(true);
      const payload = {
        ...storyForm,
        course_name: storyForm.course_name || null,
        score_or_outcome: storyForm.score_or_outcome || null,
        avatar_url: storyForm.avatar_url || null,
      };
      if (editingStory) {
        const updated = await homepageAdminApi.updateSuccessStory(editingStory.id, payload);
        onSuccessStoriesChange(successStories.map((s) => (s.id === updated.id ? updated : s)));
        onNotice('success', 'Success story updated.');
      } else {
        const created = await homepageAdminApi.createSuccessStory(payload);
        onSuccessStoriesChange([...successStories, created]);
        onNotice('success', 'Success story created.');
      }
      setStoryModalOpen(false);
    } catch (err) {
      onNotice('error', getErrorMessage(err));
    } finally {
      setStorySaving(false);
    }
  };

  // FAQ handlers
  const openCreateFaq = () => {
    setEditingFaq(null);
    setFaqForm({
      question: '',
      answer: '',
      category: 'General',
      is_active: true,
      display_order: faqs.length + 1,
    });
    setFaqModalOpen(true);
  };

  const openEditFaq = (item: HomepageFaqItem) => {
    setEditingFaq(item);
    setFaqForm({
      question: item.question,
      answer: item.answer,
      category: item.category || 'General',
      is_active: item.is_active,
      display_order: item.display_order,
    });
    setFaqModalOpen(true);
  };

  const saveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setFaqSaving(true);
      if (editingFaq) {
        const updated = await homepageAdminApi.updateFaq(editingFaq.id, faqForm);
        onFaqsChange(faqs.map((f) => (f.id === updated.id ? updated : f)));
        onNotice('success', 'FAQ updated.');
      } else {
        const created = await homepageAdminApi.createFaq(faqForm);
        onFaqsChange([...faqs, created]);
        onNotice('success', 'FAQ added.');
      }
      setFaqModalOpen(false);
    } catch (err) {
      onNotice('error', getErrorMessage(err));
    } finally {
      setFaqSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      if (deleteTarget.kind === 'testimonial') {
        await homepageAdminApi.deleteTestimonial(deleteTarget.id);
        onTestimonialsChange(testimonials.filter((t) => t.id !== deleteTarget.id));
      } else if (deleteTarget.kind === 'story') {
        await homepageAdminApi.deleteSuccessStory(deleteTarget.id);
        onSuccessStoriesChange(successStories.filter((s) => s.id !== deleteTarget.id));
      } else {
        await homepageAdminApi.deleteFaq(deleteTarget.id);
        onFaqsChange(faqs.filter((f) => f.id !== deleteTarget.id));
      }
      onNotice('success', `${deleteTarget.label} deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      onNotice('error', getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {mode === 'testimonials_stories' && (
        <>
          {/* Student Testimonials */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  Student Testimonials ({testimonials.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Publish authentic student feedback with optional video links. Unpublished items stay hidden.
                </p>
              </div>
              <Button size="sm" variant="primary" onClick={openCreateTestimonial} className="gap-1.5">
                <Plus className="w-4 h-4" />
                Add Testimonial
              </Button>
            </div>

            {testimonials.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center border border-dashed rounded-xl">
                No testimonials added yet. Click &ldquo;Add Testimonial&rdquo; to publish one.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {testimonials.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.student_name}
                        </span>
                        <Badge variant={item.is_published ? 'success' : 'secondary'}>
                          {item.is_published ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                      <p className="text-xs font-medium text-blue-600">
                        {item.course_name} • {item.rating}/5 Stars
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                        &ldquo;{item.review_text}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <Button size="sm" variant="outline" onClick={() => openEditTestimonial(item)}>
                        <Edit3 className="w-3.5 h-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'testimonial',
                            id: item.id,
                            label: 'Testimonial',
                          })
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Student Success Stories */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-emerald-500" />
                  Student Success Stories ({successStories.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Highlight verified project outcomes and graduate milestones alongside live DB metrics.
                </p>
              </div>
              <Button size="sm" variant="primary" onClick={openCreateStory} className="gap-1.5">
                <Plus className="w-4 h-4" />
                Add Success Story
              </Button>
            </div>

            {successStories.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center border border-dashed rounded-xl">
                No success stories added yet. Verified database counters remain visible when non-zero.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {successStories.map((story) => (
                  <div
                    key={story.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {story.student_name} — {story.achievement_title}
                        </span>
                        <Badge variant={story.is_published ? 'success' : 'secondary'}>
                          {story.is_published ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                      {story.score_or_outcome && (
                        <p className="text-xs font-semibold text-emerald-600">
                          {story.score_or_outcome}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                        {story.story_text}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <Button size="sm" variant="outline" onClick={() => openEditStory(story)}>
                        <Edit3 className="w-3.5 h-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'story',
                            id: story.id,
                            label: 'Success Story',
                          })
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {mode === 'faqs' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                Homepage FAQs ({faqs.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage questions shown in the homepage FAQ accordion and FAQPage structured schema.
              </p>
            </div>
            <Button size="sm" variant="primary" onClick={openCreateFaq} className="gap-1.5">
              <Plus className="w-4 h-4" />
              Add FAQ
            </Button>
          </div>

          <div className="space-y-3">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-900/50"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-400">#{faq.display_order}</span>
                    <Badge variant={faq.is_active ? 'success' : 'secondary'}>
                      {faq.is_active ? 'Active' : 'Hidden'}
                    </Badge>
                    <Badge variant="outline">{faq.category}</Badge>
                  </div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{faq.question}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {faq.answer}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => openEditFaq(faq)}>
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'faq',
                        id: faq.id,
                        label: 'FAQ',
                      })
                    }
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Testimonial Modal */}
      <Dialog
        isOpen={testiModalOpen}
        onClose={() => setTestiModalOpen(false)}
        title={editingTesti ? 'Edit Testimonial' : 'Add Testimonial'}
      >
        <form onSubmit={saveTestimonial} className="space-y-4">
          <Input
            label="Student Name"
            required
            value={testiForm.student_name}
            onChange={(e) => setTestiForm({ ...testiForm, student_name: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Role / Title"
              value={testiForm.student_role}
              onChange={(e) => setTestiForm({ ...testiForm, student_role: e.target.value })}
            />
            <Input
              label="Course Name"
              required
              value={testiForm.course_name}
              onChange={(e) => setTestiForm({ ...testiForm, course_name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Rating (1-5)"
              type="number"
              min={1}
              max={5}
              required
              value={testiForm.rating}
              onChange={(e) => setTestiForm({ ...testiForm, rating: Number(e.target.value) })}
            />
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={testiForm.display_order}
              onChange={(e) =>
                setTestiForm({ ...testiForm, display_order: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Review Text
            </label>
            <textarea
              required
              rows={3}
              value={testiForm.review_text}
              onChange={(e) => setTestiForm({ ...testiForm, review_text: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end gap-2">
            <Input
              label="Profile Image URL (Optional)"
              value={testiForm.profile_image_url}
              onChange={(e) =>
                setTestiForm({ ...testiForm, profile_image_url: e.target.value })
              }
            />
            <label className="cursor-pointer shrink-0">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 h-11 text-xs font-semibold hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === 'testi_img' ? '...' : 'Upload'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) =>
                  handleImageUpload(e.target.files?.[0], 'testi_img', (url) =>
                    setTestiForm((f) => ({ ...f, profile_image_url: url }))
                  )
                }
              />
            </label>
          </div>
          <Input
            label="Optional Video URL"
            value={testiForm.video_url}
            onChange={(e) => setTestiForm({ ...testiForm, video_url: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={testiForm.is_published}
              onChange={(e) => setTestiForm({ ...testiForm, is_published: e.target.checked })}
            />
            Publish immediately on public homepage
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTestiModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={testiSaving}>
              {testiSaving ? 'Saving...' : 'Save Testimonial'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Success Story Modal */}
      <Dialog
        isOpen={storyModalOpen}
        onClose={() => setStoryModalOpen(false)}
        title={editingStory ? 'Edit Success Story' : 'Add Success Story'}
      >
        <form onSubmit={saveStory} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Student Name"
              required
              value={storyForm.student_name}
              onChange={(e) => setStoryForm({ ...storyForm, student_name: e.target.value })}
            />
            <Input
              label="Outcome Badge"
              placeholder="e.g. Capstone Distinction"
              value={storyForm.score_or_outcome}
              onChange={(e) => setStoryForm({ ...storyForm, score_or_outcome: e.target.value })}
            />
          </div>
          <Input
            label="Achievement Headline"
            required
            value={storyForm.achievement_title}
            onChange={(e) => setStoryForm({ ...storyForm, achievement_title: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Course Name"
              value={storyForm.course_name}
              onChange={(e) => setStoryForm({ ...storyForm, course_name: e.target.value })}
            />
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={storyForm.display_order}
              onChange={(e) =>
                setStoryForm({ ...storyForm, display_order: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Story Details
            </label>
            <textarea
              required
              rows={3}
              value={storyForm.story_text}
              onChange={(e) => setStoryForm({ ...storyForm, story_text: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end gap-2">
            <Input
              label="Avatar URL (Optional)"
              value={storyForm.avatar_url}
              onChange={(e) => setStoryForm({ ...storyForm, avatar_url: e.target.value })}
            />
            <label className="cursor-pointer shrink-0">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 h-11 text-xs font-semibold hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                {uploadingField === 'story_img' ? '...' : 'Upload'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) =>
                  handleImageUpload(e.target.files?.[0], 'story_img', (url) =>
                    setStoryForm((f) => ({ ...f, avatar_url: url }))
                  )
                }
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={storyForm.is_published}
              onChange={(e) => setStoryForm({ ...storyForm, is_published: e.target.checked })}
            />
            Publish immediately on public homepage
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStoryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={storySaving}>
              {storySaving ? 'Saving...' : 'Save Story'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* FAQ Modal */}
      <Dialog
        isOpen={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title={editingFaq ? 'Edit FAQ Item' : 'Add FAQ Item'}
      >
        <form onSubmit={saveFaq} className="space-y-4">
          <Input
            label="Question"
            required
            value={faqForm.question}
            onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Category"
              value={faqForm.category}
              onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
            />
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={faqForm.display_order}
              onChange={(e) => setFaqForm({ ...faqForm, display_order: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Answer
            </label>
            <textarea
              required
              rows={4}
              value={faqForm.answer}
              onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={faqForm.is_active}
              onChange={(e) => setFaqForm({ ...faqForm, is_active: e.target.checked })}
            />
            Active on homepage & structured FAQ schema
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFaqModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={faqSaving}>
              {faqSaving ? 'Saving...' : 'Save FAQ'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`Delete ${deleteTarget?.label || 'Item'}?`}
        description="This record will be permanently removed from homepage display."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
}
