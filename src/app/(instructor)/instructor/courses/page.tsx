'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Layers,
  Users,
  Lock,
  Edit3,
  Loader2,
  AlertCircle,
  ExternalLink,
  Search,
  Eye,
  FileText,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  fetchInstructorCourses,
  fetchInstructorCourseDetails,
  type InstructorCourseItem,
} from '@/lib/api/instructor-portal';
import { resolveAssetUrl } from '@/lib/api/config';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState<InstructorCourseItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');

  // Content Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewCourse, setPreviewCourse] = useState<any>(null);

  useEffect(() => {
    async function load() {
      try {
        setIsLoading(true);
        const data = await fetchInstructorCourses();
        setCourses(Array.isArray(data) ? data : []);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load courses');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const catName = (c.category_name || c.category?.name || '').toLowerCase();
        const subName = (c.subcategory_name || c.subcategory?.name || '').toLowerCase();
        return (
          c.course_name.toLowerCase().includes(q) ||
          c.course_code.toLowerCase().includes(q) ||
          catName.includes(q) ||
          subName.includes(q)
        );
      }
      return true;
    });
  }, [courses, searchTerm, statusFilter]);

  async function handleOpenPreview(courseId: number) {
    setPreviewOpen(true);
    setPreviewCourse(null);
    setIsPreviewLoading(true);
    try {
      const detail = await fetchInstructorCourseDetails(courseId);
      setPreviewCourse(detail);
    } catch {
      setPreviewCourse({ error: 'Unable to load syllabus preview.' });
    } finally {
      setIsPreviewLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-6 text-center text-destructive">
        <AlertCircle className="mx-auto h-8 w-8" />
        <p className="mt-2 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Assigned Courses</h1>
          <p className="text-sm text-muted-foreground">
            Manage modules, lessons, videos, downloadable resources, and study materials for your assigned courses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search courses or categories..."
              aria-label="Search assigned courses"
              className="w-56 rounded-lg border bg-background pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            aria-label="Filter by course status"
            className="rounded-lg border bg-background px-3 py-2 text-xs text-foreground"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            {courses.length === 0 ? 'No Courses Assigned Yet' : 'No Matching Courses'}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {courses.length === 0
              ? 'You currently have no courses assigned. Contact an administrator to assign you to courses.'
              : 'Try adjusting your search query or status filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => {
            const categoryName = course.category_name || course.category?.name;
            const subcategoryName = course.subcategory_name || course.subcategory?.name;
            const thumbSrc = resolveAssetUrl(course.thumbnail_url);
            const totalModules = Number(course.total_modules || 0);
            const publishedModules = Number(course.published_modules_count || 0);
            const draftModules = Number(course.draft_modules_count || 0);
            const totalLessons = Number(course.total_lessons || 0);
            const publishedLessons = Number(course.published_lessons_count || 0);
            const draftLessons = Number(course.draft_lessons_count || 0);

            return (
              <div
                key={course.id}
                className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition hover:shadow-md"
              >
                {/* Thumbnail / Header */}
                <div className="relative h-44 w-full bg-muted">
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={course.course_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary">
                      <BookOpen className="h-12 w-12 opacity-40" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {course.is_primary ? (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          Primary Instructor
                        </span>
                      ) : (
                        <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow">
                          Co-Instructor
                        </span>
                      )}
                      <span className="rounded-full bg-black/65 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white capitalize">
                        {course.course_level}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shadow ${
                        course.status === 'published'
                          ? 'bg-emerald-500/90 text-white'
                          : course.status === 'draft'
                          ? 'bg-amber-500/90 text-white'
                          : 'bg-slate-600 text-white'
                      }`}
                    >
                      {course.status}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono font-semibold text-muted-foreground">
                        {course.course_code}
                      </span>
                      {categoryName && (
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                          {categoryName}
                        </span>
                      )}
                      {subcategoryName && (
                        <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                          {subcategoryName}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold leading-snug text-foreground line-clamp-2">
                      {course.course_name}
                    </h3>

                    {course.short_description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {course.short_description}
                      </p>
                    )}
                  </div>

                  {/* Curriculum & Cohort Counts */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-lg bg-muted/40 p-3 text-xs">
                    <div>
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        <span>{totalModules} Modules</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {publishedModules} published • {draftModules} draft
                      </p>
                    </div>
                    <div>
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>{totalLessons} Lessons</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {publishedLessons} published • {draftLessons} draft
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                      <span>{course.batch_count} Batches</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{course.enrolled_students_count} Students</span>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                    <div className="flex items-center gap-2">
                      {course.can_manage_curriculum ? (
                        <Link
                          href={`/instructor/courses/${course.id}/curriculum`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Manage Course
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs text-muted-foreground">
                          <Lock className="h-3.5 w-3.5" />
                          View Only
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenPreview(course.id)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    </div>

                    <Link
                      href={`/courses/${course.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      title="Open public course page"
                    >
                      Public
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Course Content Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close course preview"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>

            {isPreviewLoading ? (
              <div className="flex h-48 items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
            ) : previewCourse?.error ? (
              <p className="py-8 text-center text-sm text-destructive">{previewCourse.error}</p>
            ) : previewCourse ? (
              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-muted-foreground">{previewCourse.course_code}</span>
                    {previewCourse.category_name && (
                      <span className="rounded bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                        {previewCourse.category_name}
                      </span>
                    )}
                    {previewCourse.subcategory_name && (
                      <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">
                        {previewCourse.subcategory_name}
                      </span>
                    )}
                  </div>
                  <h2 id="course-preview-title" className="mt-1 text-xl font-bold text-foreground">
                    {previewCourse.course_name}
                  </h2>
                </div>

                {Array.isArray(previewCourse.modules) && previewCourse.modules.length > 0 ? (
                  <div className="space-y-3">
                    {previewCourse.modules.map((mod: any, mIdx: number) => (
                      <div key={mod.id} className="rounded-xl border p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            Module {mIdx + 1}: {mod.title}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              mod.is_published
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {mod.is_published ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        {Array.isArray(mod.lessons) && mod.lessons.length > 0 ? (
                          <ul className="space-y-1 text-xs text-muted-foreground">
                            {mod.lessons.map((les: any) => (
                              <li key={les.id} className="flex items-center justify-between gap-2 rounded bg-muted/40 px-2.5 py-1.5">
                                <span className="truncate font-medium text-foreground">
                                  {les.title} <span className="text-muted-foreground">({les.lesson_type})</span>
                                </span>
                                <span className="shrink-0 text-[10px]">
                                  {les.is_published ? 'Published' : 'Draft'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs italic text-muted-foreground">No lessons in this module yet.</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No modules or lessons created yet.
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="rounded-lg border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
                  >
                    Close
                  </button>
                  {previewCourse.can_manage_curriculum && (
                    <Link
                      href={`/instructor/courses/${previewCourse.id}/curriculum`}
                      className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                      Open Course Manager
                    </Link>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
