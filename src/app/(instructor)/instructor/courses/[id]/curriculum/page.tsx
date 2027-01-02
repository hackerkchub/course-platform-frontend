'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronRight,
  Video,
  FileText,
  HelpCircle,
  ArrowLeft,
  Loader2,
  AlertCircle,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Music,
  Presentation,
  FileSpreadsheet,
  Archive,
  Paperclip,
  Globe,
  ExternalLink,
} from 'lucide-react';
import {
  fetchInstructorCourseDetails,
  createInstructorModule,
  updateInstructorModule,
  deleteInstructorModule,
  reorderInstructorModules,
  deleteInstructorLesson,
  updateInstructorLesson,
  reorderInstructorLessons,
} from '@/lib/api/instructor-portal';
import { resolveAssetUrl } from '@/lib/api/config';
import { formatDuration } from '@/lib/utils';
import { LessonEditorModal } from '@/components/instructor/LessonEditorModal';
import { LessonPreviewModal } from '@/components/instructor/LessonPreviewModal';

function renderLessonTypeIcon(lessonType: string) {
  switch (lessonType) {
    case 'video':
      return <Video className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
    case 'audio':
      return <Music className="h-4 w-4 text-violet-600 dark:text-violet-400" />;
    case 'presentation':
      return <Presentation className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    case 'document':
      return <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case 'resource':
      return <Archive className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />;
    case 'quiz':
    case 'assignment':
      return <HelpCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />;
    default:
      return <FileText className="h-4 w-4 text-teal-600 dark:text-teal-400" />;
  }
}

export default function InstructorCurriculumPage() {
  const params = useParams();
  const courseId = Number(params?.id);

  const [course, setCourse] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Accordion & view mode
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({});
  const [studentPreviewFilter, setStudentPreviewFilter] = useState<boolean>(false);

  // Module create/edit modal
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<any | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDesc, setModuleDesc] = useState('');
  const [modulePublished, setModulePublished] = useState(true);
  const [isSubmittingModule, setIsSubmittingModule] = useState(false);

  // Lesson create/edit/preview modal
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState<number | null>(null);
  const [activeModuleTitle, setActiveModuleTitle] = useState<string>('');
  const [editingLesson, setEditingLesson] = useState<any | null>(null);
  const [previewLesson, setPreviewLesson] = useState<any | null>(null);

  // Drag state
  const [draggedModuleId, setDraggedModuleId] = useState<number | null>(null);
  const [draggedLesson, setDraggedLesson] = useState<{ moduleId: number; lessonId: number } | null>(null);

  // Native <dialog> delete confirmation
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'module' | 'lesson'; id: number; title: string } | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadCourse = useCallback(async () => {
    if (!Number.isInteger(courseId) || courseId <= 0) {
      setError('Invalid course ID specified.');
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchInstructorCourseDetails(courseId);
      setCourse(data);
      if (Array.isArray(data?.modules)) {
        setExpandedModules((prev) => {
          const next: Record<number, boolean> = { ...prev };
          data.modules.forEach((m: any) => {
            if (next[m.id] === undefined) next[m.id] = true;
          });
          return next;
        });
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.message || err?.message;
      if (status === 403) {
        setError(serverMsg || 'You are not assigned to access curriculum for this course.');
      } else if (status === 404) {
        setError(serverMsg || 'Course not found.');
      } else {
        setError(serverMsg || 'Failed to load course curriculum details.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId, loadCourse]);

  function notify(type: 'success' | 'error', text: string) {
    setActionBanner({ type, text });
    setTimeout(() => setActionBanner(null), 4000);
  }

  function openCreateModule() {
    setEditingModule(null);
    setModuleTitle('');
    setModuleDesc('');
    setModulePublished(true);
    setModuleModalOpen(true);
  }

  function openEditModule(mod: any) {
    setEditingModule(mod);
    setModuleTitle(mod.title || '');
    setModuleDesc(mod.description || '');
    setModulePublished(Boolean(mod.is_published));
    setModuleModalOpen(true);
  }

  async function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleTitle.trim()) return;
    try {
      setIsSubmittingModule(true);
      if (editingModule) {
        await updateInstructorModule(editingModule.id, {
          title: moduleTitle.trim(),
          description: moduleDesc.trim() || null,
          is_published: modulePublished,
        });
        notify('success', 'Module updated successfully.');
      } else {
        await createInstructorModule(courseId, {
          title: moduleTitle.trim(),
          description: moduleDesc.trim() || undefined,
          display_order: (course?.modules?.length || 0) + 1,
          is_published: modulePublished,
        });
        notify('success', 'Module created successfully.');
      }
      setModuleModalOpen(false);
      await loadCourse();
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Failed to save module');
    } finally {
      setIsSubmittingModule(false);
    }
  }

  async function handleToggleModulePublish(mod: any) {
    try {
      await updateInstructorModule(mod.id, { is_published: !mod.is_published });
      await loadCourse();
      notify('success', `Module marked as ${!mod.is_published ? 'Published' : 'Draft'}.`);
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Failed to update module visibility');
    }
  }

  async function handleToggleLessonPublish(lesson: any) {
    try {
      await updateInstructorLesson(lesson.id, { is_published: !lesson.is_published });
      await loadCourse();
      notify('success', `Lesson marked as ${!lesson.is_published ? 'Published' : 'Draft'}.`);
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Failed to update lesson visibility');
    }
  }

  async function commitModuleReorder(nextModules: any[]) {
    setCourse((prev: any) => (prev ? { ...prev, modules: nextModules } : prev));
    try {
      await reorderInstructorModules(
        courseId,
        nextModules.map((m) => m.id)
      );
      notify('success', 'Module order saved.');
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Failed to save module order');
      await loadCourse();
    }
  }

  async function handleMoveModule(index: number, direction: 'up' | 'down') {
    const mods = [...(course?.modules || [])];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= mods.length) return;
    [mods[index], mods[targetIdx]] = [mods[targetIdx], mods[index]];
    await commitModuleReorder(mods);
  }

  async function handleDropModule(targetModuleId: number) {
    if (!draggedModuleId || draggedModuleId === targetModuleId) return;
    const mods = [...(course?.modules || [])];
    const fromIdx = mods.findIndex((m) => m.id === draggedModuleId);
    const toIdx = mods.findIndex((m) => m.id === targetModuleId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = mods.splice(fromIdx, 1);
    mods.splice(toIdx, 0, moved);
    setDraggedModuleId(null);
    await commitModuleReorder(mods);
  }

  async function commitLessonReorder(moduleId: number, nextLessons: any[]) {
    setCourse((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: prev.modules.map((m: any) =>
          m.id === moduleId ? { ...m, lessons: nextLessons } : m
        ),
      };
    });
    try {
      await reorderInstructorLessons(
        moduleId,
        nextLessons.map((l) => l.id)
      );
      notify('success', 'Lesson order saved.');
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Failed to save lesson order');
      await loadCourse();
    }
  }

  async function handleMoveLesson(moduleId: number, index: number, direction: 'up' | 'down') {
    const mod = (course?.modules || []).find((m: any) => m.id === moduleId);
    if (!mod) return;
    const lessons = [...(mod.lessons || [])];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    [lessons[index], lessons[targetIdx]] = [lessons[targetIdx], lessons[index]];
    await commitLessonReorder(moduleId, lessons);
  }

  async function handleDropLesson(targetModuleId: number, targetLessonId: number) {
    if (
      !draggedLesson ||
      draggedLesson.moduleId !== targetModuleId ||
      draggedLesson.lessonId === targetLessonId
    ) {
      return;
    }
    const mod = (course?.modules || []).find((m: any) => m.id === targetModuleId);
    if (!mod) return;
    const lessons = [...(mod.lessons || [])];
    const fromIdx = lessons.findIndex((l) => l.id === draggedLesson.lessonId);
    const toIdx = lessons.findIndex((l) => l.id === targetLessonId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = lessons.splice(fromIdx, 1);
    lessons.splice(toIdx, 0, moved);
    setDraggedLesson(null);
    await commitLessonReorder(targetModuleId, lessons);
  }

  function requestDelete(kind: 'module' | 'lesson', id: number, title: string) {
    setPendingDelete({ kind, id, title });
    confirmDialogRef.current?.showModal();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      setIsDeleting(true);
      if (pendingDelete.kind === 'module') {
        await deleteInstructorModule(pendingDelete.id);
        notify('success', 'Module deleted.');
      } else {
        await deleteInstructorLesson(pendingDelete.id);
        notify('success', 'Lesson deleted.');
      }
      confirmDialogRef.current?.close();
      setPendingDelete(null);
      await loadCourse();
    } catch (err: any) {
      notify('error', err?.response?.data?.message || 'Delete operation failed');
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-6 text-center text-destructive space-y-3">
        <AlertCircle className="mx-auto h-8 w-8" />
        <p className="text-sm font-medium">{error || 'Course not found'}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={loadCourse}
            className="rounded-lg border border-destructive/30 bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            Retry
          </button>
          <Link href="/instructor/courses" className="text-xs underline">
            Back to My Assigned Courses
          </Link>
        </div>
      </div>
    );
  }

  const allModules: any[] = Array.isArray(course.modules) ? course.modules : [];
  const displayedModules = studentPreviewFilter
    ? allModules
        .filter((m) => m.is_published)
        .map((m) => ({
          ...m,
          lessons: (m.lessons || []).filter((l: any) => l.is_published),
        }))
    : allModules;

  const canManage = Boolean(course.can_manage_curriculum);
  const categoryName = course.category_name || course.category?.name;
  const subcategoryName = course.subcategory_name || course.subcategory?.name;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Link
              href="/instructor/courses"
              className="mt-1 rounded-lg border bg-background p-2 text-muted-foreground hover:text-foreground transition"
              title="Back to My Courses"
              aria-label="Back to My Courses"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            {course.thumbnail_url && (
              <img
                src={resolveAssetUrl(course.thumbnail_url)}
                alt={course.course_name}
                className="hidden sm:block h-16 w-24 rounded-xl object-cover border shrink-0"
              />
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-muted-foreground">{course.course_code}</span>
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
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                    course.status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {course.status}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {course.course_name}
              </h1>
              <p className="text-xs text-muted-foreground">
                {course.total_modules || allModules.length} Modules ({course.published_modules_count || 0} published) •{' '}
                {course.total_lessons || 0} Lessons ({course.published_lessons_count || 0} published)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStudentPreviewFilter((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                studentPreviewFilter
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'bg-background text-foreground hover:bg-muted'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              {studentPreviewFilter ? 'Viewing Student Published Syllabus' : 'Preview Student View'}
            </button>

            <Link
              href={`/courses/${course.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Public Page
            </Link>

            {canManage && !studentPreviewFilter && (
              <button
                type="button"
                onClick={openCreateModule}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Add Module
              </button>
            )}
          </div>
        </div>

        {actionBanner && (
          <div
            role="status"
            className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
              actionBanner.type === 'success'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
            }`}
          >
            {actionBanner.text}
          </div>
        )}
      </div>

      {!canManage && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
          Your assignment for this course is currently read-only. Contact an administrator to grant curriculum management permissions.
        </div>
      )}

      {/* Modules & Lessons Workspace */}
      {displayedModules.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground opacity-40" />
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            {studentPreviewFilter ? 'No Published Modules Visible to Students' : 'No Modules Created Yet'}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {studentPreviewFilter
              ? 'Publish at least one module and lesson to make them visible in the student learning portal.'
              : 'Create your first module to start organizing video lectures, notes, documents, and downloadable resources.'}
          </p>
          {canManage && !studentPreviewFilter && (
            <button
              type="button"
              onClick={openCreateModule}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="h-4 w-4" />
              Create First Module
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {displayedModules.map((mod: any, mIdx: number) => {
            const isExpanded = Boolean(expandedModules[mod.id]);
            const modLessons: any[] = Array.isArray(mod.lessons) ? mod.lessons : [];

            return (
              <div
                key={mod.id}
                onDragOver={(e) => {
                  if (draggedModuleId && draggedModuleId !== mod.id) e.preventDefault();
                }}
                onDrop={() => handleDropModule(mod.id)}
                className="overflow-hidden rounded-2xl border bg-card shadow-sm transition"
              >
                {/* Module Header */}
                <div className="flex flex-col gap-3 bg-muted/35 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {canManage && !studentPreviewFilter && (
                      <div
                        draggable
                        onDragStart={() => setDraggedModuleId(mod.id)}
                        onDragEnd={() => setDraggedModuleId(null)}
                        title="Drag to reorder module"
                        style={{ touchAction: 'none' }}
                        className="mt-0.5 cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
                      className="flex flex-1 items-start gap-2.5 text-left min-w-0"
                    >
                      {isExpanded ? (
                        <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                            Module {mIdx + 1}
                          </span>
                          <h3 className="font-bold text-foreground truncate">{mod.title}</h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              mod.is_published
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {mod.is_published ? 'Published' : 'Draft'}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {modLessons.length} {modLessons.length === 1 ? 'lesson' : 'lessons'}
                          </span>
                        </div>
                        {mod.description && (
                          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                            {mod.description}
                          </p>
                        )}
                      </div>
                    </button>
                  </div>

                  {canManage && !studentPreviewFilter && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={mIdx === 0}
                        onClick={() => handleMoveModule(mIdx, 'up')}
                        title="Move Module Up"
                        aria-label={`Move ${mod.title} up`}
                        className="rounded-md border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={mIdx === displayedModules.length - 1}
                        onClick={() => handleMoveModule(mIdx, 'down')}
                        title="Move Module Down"
                        aria-label={`Move ${mod.title} down`}
                        className="rounded-md border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleModulePublish(mod)}
                        title={mod.is_published ? 'Unpublish Module (Move to Draft)' : 'Publish Module'}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        {mod.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                            <span>Unpublish</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModule(mod)}
                        className="rounded-md border bg-background p-1.5 text-muted-foreground hover:text-foreground"
                        title="Edit Module"
                        aria-label={`Edit ${mod.title}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveModuleId(mod.id);
                          setActiveModuleTitle(mod.title);
                          setEditingLesson(null);
                          setLessonModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Lesson
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDelete('module', mod.id, mod.title)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title="Delete Module"
                        aria-label={`Delete ${mod.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Module Lessons */}
                {isExpanded && (
                  <div className="divide-y border-t">
                    {modLessons.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground">
                        No lessons in this module yet.
                      </div>
                    ) : (
                      modLessons.map((lesson: any, lIdx: number) => (
                        <div
                          key={lesson.id}
                          onDragOver={(e) => {
                            if (
                              draggedLesson &&
                              draggedLesson.moduleId === mod.id &&
                              draggedLesson.lessonId !== lesson.id
                            ) {
                              e.preventDefault();
                            }
                          }}
                          onDrop={() => handleDropLesson(mod.id, lesson.id)}
                          className="flex flex-col gap-3 p-4 hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {canManage && !studentPreviewFilter && (
                              <div
                                draggable
                                onDragStart={() =>
                                  setDraggedLesson({ moduleId: mod.id, lessonId: lesson.id })
                                }
                                onDragEnd={() => setDraggedLesson(null)}
                                style={{ touchAction: 'none' }}
                                title="Drag to reorder lesson"
                                className="mt-1 cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
                              >
                                <GripVertical className="h-3.5 w-3.5" />
                              </div>
                            )}

                            {lesson.thumbnail_url ? (
                              <img
                                src={resolveAssetUrl(lesson.thumbnail_url)}
                                alt={lesson.title}
                                className="h-12 w-18 rounded-lg object-cover border shrink-0"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted shrink-0">
                                {renderLessonTypeIcon(lesson.lesson_type)}
                              </div>
                            )}

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">
                                  {mIdx + 1}.{lIdx + 1} {lesson.title}
                                </span>
                                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                                  {lesson.lesson_type}
                                </span>
                                {lesson.is_free_preview && (
                                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    Free Preview
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    lesson.is_published
                                      ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  }`}
                                >
                                  {lesson.is_published ? 'Published' : 'Draft'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                                <span>
                                  {lesson.duration_seconds > 0
                                    ? formatDuration(lesson.duration_seconds)
                                    : 'Self-paced'}
                                </span>
                                {lesson.content_url && (
                                  <span className="truncate max-w-xs">Media attached</span>
                                )}
                                {(lesson.attachment_url || (lesson.resources && lesson.resources.length > 0)) && (
                                  <span className="inline-flex items-center gap-1 text-primary">
                                    <Paperclip className="h-3 w-3" />
                                    {(lesson.resources?.length || 0) + (lesson.attachment_url ? 1 : 0)} resource(s)
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewLesson(lesson)}
                              className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                            >
                              <Eye className="h-3.5 w-3.5 text-primary" />
                              Preview
                            </button>

                            {canManage && !studentPreviewFilter && (
                              <>
                                <button
                                  type="button"
                                  disabled={lIdx === 0}
                                  onClick={() => handleMoveLesson(mod.id, lIdx, 'up')}
                                  aria-label={`Move ${lesson.title} up`}
                                  className="rounded-md border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={lIdx === modLessons.length - 1}
                                  onClick={() => handleMoveLesson(mod.id, lIdx, 'down')}
                                  aria-label={`Move ${lesson.title} down`}
                                  className="rounded-md border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleLessonPublish(lesson)}
                                  title={lesson.is_published ? 'Move Lesson to Draft' : 'Publish Lesson'}
                                  className="rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                                >
                                  {lesson.is_published ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveModuleId(mod.id);
                                    setActiveModuleTitle(mod.title);
                                    setEditingLesson(lesson);
                                    setLessonModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDelete('lesson', lesson.id, lesson.title)}
                                  aria-label={`Delete ${lesson.title}`}
                                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Module Modal */}
      {moduleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="module-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-2xl">
            <h3 id="module-modal-heading" className="text-lg font-bold text-foreground">
              {editingModule ? 'Edit Module' : 'Create New Module'}
            </h3>
            <form onSubmit={handleSaveModule} className="mt-4 space-y-4">
              <div>
                <label htmlFor="mod-title" className="text-xs font-medium text-muted-foreground">
                  Module Title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="mod-title"
                  type="text"
                  required
                  value={moduleTitle}
                  onChange={(e) => setModuleTitle(e.target.value)}
                  placeholder="e.g. Module 1: Getting Started"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label htmlFor="mod-desc" className="text-xs font-medium text-muted-foreground">
                  Module Description (Optional)
                </label>
                <textarea
                  id="mod-desc"
                  rows={3}
                  value={moduleDesc}
                  onChange={(e) => setModuleDesc(e.target.value)}
                  placeholder="Brief overview of what students will cover in this module..."
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={modulePublished}
                  onChange={(e) => setModulePublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary"
                />
                Publish Module (visible to students when course is published)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModuleModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-xs text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingModule}
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmittingModule
                    ? 'Saving...'
                    : editingModule
                    ? 'Save Module'
                    : 'Create Module'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rich Lesson Editor Modal */}
      <LessonEditorModal
        isOpen={lessonModalOpen}
        courseId={courseId}
        moduleId={activeModuleId}
        moduleTitle={activeModuleTitle}
        initialLesson={editingLesson}
        defaultDisplayOrder={
          ((allModules.find((m) => m.id === activeModuleId)?.lessons?.length as number) || 0) + 1
        }
        onClose={() => setLessonModalOpen(false)}
        onSaved={loadCourse}
      />

      {/* Lesson Preview Modal */}
      <LessonPreviewModal lesson={previewLesson} onClose={() => setPreviewLesson(null)} />

      {/* Accessible Native <dialog> Confirmation */}
      <dialog
        ref={confirmDialogRef}
        className="m-auto w-full max-w-md rounded-2xl border bg-card p-6 text-foreground shadow-2xl backdrop:bg-black/60"
      >
        <h3 className="text-base font-bold">
          {pendingDelete?.kind === 'module' ? 'Delete Module?' : 'Delete Lesson?'}
        </h3>
        <p className="mt-2 text-xs text-muted-foreground">
          {pendingDelete?.kind === 'module'
            ? `Are you sure you want to permanently delete "${pendingDelete?.title}" and all lessons inside it?`
            : `Are you sure you want to permanently delete "${pendingDelete?.title}"?`}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={isDeleting}
            onClick={() => confirmDialogRef.current?.close()}
            className="rounded-lg border px-4 py-2 text-xs font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={confirmDelete}
            className="rounded-lg bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
