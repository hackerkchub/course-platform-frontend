'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileCheck2,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { BRAND_CONFIG } from '@/config/brand';
import {
  extractSafeAdminError,
  fetchCertificateTemplates,
  fetchCourseCertificateMappingDetail,
  manualIssueCertificateAdmin,
  previewManualCertificatePdf,
  searchStudentsForCertificate,
} from '@/lib/api/admin-certificates';
import { adminCoursesApi } from '@/lib/api/admin-courses';
import type {
  AdminCertificateItem,
  AdminStudentSearchOption,
  CertificateTemplateItem,
  ManualCertificateFormPayload,
} from '@/types/admin-certificate';
import type { AdminCourseItem } from '@/types/admin-course';

export interface CreateManualCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (certificate: AdminCertificateItem) => void | Promise<void>;
}

function getTodayDateInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCourseDurationLabel(durationHours?: number | null): string {
  const hours = Number(durationHours);
  if (!Number.isFinite(hours) || hours <= 0) return '';
  const clean = Number.isInteger(hours) ? String(hours) : String(Number(hours.toFixed(1)));
  return `${clean} ${hours === 1 ? 'Hour' : 'Hours'}`;
}

/**
 * Keeps only active certificate templates referencing an active published version.
 * Excludes draft, archived, and unpublished templates cleanly.
 */
export function filterSelectableTemplates(
  items: CertificateTemplateItem[] = []
): CertificateTemplateItem[] {
  return (items || []).filter(
    (tpl) =>
      tpl &&
      tpl.status === 'active' &&
      Boolean(tpl.active_version_id) &&
      (!tpl.active_version_status || tpl.active_version_status === 'published')
  );
}

/**
 * Resolves the default preselected template ID when no active course mapping overrides it.
 */
export function resolveDefaultTemplateId(
  templates: CertificateTemplateItem[] = [],
  mappedTemplateId?: number | null
): string {
  if (mappedTemplateId) {
    const mapped = templates.find((t) => Number(t.id) === Number(mappedTemplateId));
    if (mapped) return String(mapped.id);
  }
  const officialDefault = templates.find((t) => Boolean(t.is_default));
  if (officialDefault) return String(officialDefault.id);
  return templates[0] ? String(templates[0].id) : '';
}

export function buildManualCertificateSubmissionPayload(fields: {
  studentId: number;
  courseId: number;
  templateId?: number | null;
  studentName: string;
  courseName: string;
  completionDate: string;
  issueDate: string;
  durationOrGrade: string;
  organizationName: string;
  instructorName: string;
  certificateType: string;
  reason?: string;
}): ManualCertificateFormPayload {
  return {
    user_id: fields.studentId,
    course_id: fields.courseId,
    ...(fields.templateId ? { template_id: fields.templateId } : {}),
    student_name: fields.studentName.trim(),
    course_name: fields.courseName.trim(),
    completion_date: fields.completionDate || undefined,
    issue_date: fields.issueDate || undefined,
    duration_or_grade: fields.durationOrGrade.trim() ? fields.durationOrGrade.trim() : null,
    organization_name: fields.organizationName.trim() || BRAND_CONFIG.name,
    instructor_name: fields.instructorName.trim() || null,
    certificate_type: fields.certificateType.trim() || 'Certificate of Completion',
    ...(fields.reason && fields.reason.trim() ? { reason: fields.reason.trim() } : {}),
  };
}

export function CreateManualCertificateModal({
  isOpen,
  onClose,
  onCreated,
}: CreateManualCertificateModalProps) {
  const { toast } = useToast();

  // Student selection state
  const [studentQuery, setStudentQuery] = useState<string>('');
  const [studentOptions, setStudentOptions] = useState<AdminStudentSearchOption[]>([]);
  const [isSearchingStudents, setIsSearchingStudents] = useState<boolean>(false);
  const [studentsError, setStudentsError] = useState<string>('');
  const [selectedStudent, setSelectedStudent] = useState<AdminStudentSearchOption | null>(null);

  // Course selection state (server-side searched, completely independent of student enrollment)
  const [courseQuery, setCourseQuery] = useState<string>('');
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [totalCoursesCount, setTotalCoursesCount] = useState<number>(0);
  const [isLoadingCourses, setIsLoadingCourses] = useState<boolean>(false);
  const [coursesError, setCoursesError] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<AdminCourseItem | null>(null);

  // Template selection state
  const [templates, setTemplates] = useState<CertificateTemplateItem[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState<boolean>(false);
  const [templatesError, setTemplatesError] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [courseMappedTemplateId, setCourseMappedTemplateId] = useState<number | null>(null);
  const [courseMappedTemplateHint, setCourseMappedTemplateHint] = useState<string>('');

  // Editable certificate snapshot display details
  const [studentName, setStudentName] = useState<string>('');
  const [courseName, setCourseName] = useState<string>('');
  const [completionDate, setCompletionDate] = useState<string>(getTodayDateInputValue);
  const [issueDate, setIssueDate] = useState<string>(getTodayDateInputValue);
  const [durationOrGrade, setDurationOrGrade] = useState<string>('');
  const [organizationName, setOrganizationName] = useState<string>(BRAND_CONFIG.name);
  const [instructorName, setInstructorName] = useState<string>('');
  const [certificateType, setCertificateType] = useState<string>('Certificate of Completion');
  const [reason, setReason] = useState<string>('');

  // Preview + submission states
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isPreviewStale, setIsPreviewStale] = useState<boolean>(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  const previewUrlRef = useRef<string>('');
  const inFlightSubmitRef = useRef<boolean>(false);
  const studentReqSeqRef = useRef<number>(0);
  const courseReqSeqRef = useRef<number>(0);
  const templateReqSeqRef = useRef<number>(0);

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current && typeof window !== 'undefined') {
      window.URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
    setPreviewUrl('');
  }, []);

  // Cleanup preview blob URL on close or unmount
  useEffect(() => {
    if (!isOpen) {
      revokePreviewUrl();
      setIsConfirmOpen(false);
      setFormError('');
      return;
    }

    const today = getTodayDateInputValue();
    setCompletionDate((prev) => prev || today);
    setIssueDate((prev) => prev || today);
  }, [isOpen, revokePreviewUrl]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current && typeof window !== 'undefined') {
        window.URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // Mark preview stale when editable snapshot fields change
  useEffect(() => {
    if (previewUrlRef.current) {
      setIsPreviewStale(true);
    }
  }, [
    selectedStudent?.id,
    selectedCourse?.id,
    selectedTemplateId,
    studentName,
    courseName,
    completionDate,
    issueDate,
    durationOrGrade,
    organizationName,
    instructorName,
    certificateType,
  ]);

  // Independent loader for active published templates
  const loadTemplates = useCallback(async () => {
    const reqId = ++templateReqSeqRef.current;
    setIsLoadingTemplates(true);
    setTemplatesError('');
    try {
      const tplRes = await fetchCertificateTemplates({ status: 'active', page: 1, limit: 100 });
      if (reqId !== templateReqSeqRef.current) return;
      const publishedActive = filterSelectableTemplates(tplRes.items || []);
      setTemplates(publishedActive);
      setSelectedTemplateId((prev) => {
        if (prev && publishedActive.some((t) => String(t.id) === prev)) {
          return prev;
        }
        return resolveDefaultTemplateId(publishedActive, courseMappedTemplateId);
      });
    } catch (err) {
      if (reqId !== templateReqSeqRef.current) return;
      setTemplates([]);
      setTemplatesError(extractSafeAdminError(err));
    } finally {
      if (reqId === templateReqSeqRef.current) {
        setIsLoadingTemplates(false);
      }
    }
  }, [courseMappedTemplateId]);

  useEffect(() => {
    if (!isOpen) return;
    loadTemplates();
  }, [isOpen, loadTemplates]);

  // Independent server-side debounced loader for courses (stale-response guarded, independent of student enrollment)
  const loadCourses = useCallback(async (searchText: string) => {
    const reqId = ++courseReqSeqRef.current;
    setIsLoadingCourses(true);
    setCoursesError('');
    try {
      const res = await adminCoursesApi.getCourses({
        page: 1,
        limit: 50,
        search: searchText.trim() || undefined,
      });
      if (reqId !== courseReqSeqRef.current) return;
      setCourses(res.courses || []);
      setTotalCoursesCount(Number(res.pagination?.total ?? (res.courses || []).length));
    } catch (err) {
      if (reqId !== courseReqSeqRef.current) return;
      setCourses([]);
      setCoursesError(extractSafeAdminError(err));
    } finally {
      if (reqId === courseReqSeqRef.current) {
        setIsLoadingCourses(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      loadCourses(courseQuery);
    }, 220);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen, courseQuery, loadCourses]);

  // Debounced student search (by name, email, or mobile; stale-response guarded)
  const loadStudents = useCallback(async (searchText: string, courseId?: number) => {
    const reqId = ++studentReqSeqRef.current;
    setIsSearchingStudents(true);
    setStudentsError('');
    try {
      const res = await searchStudentsForCertificate({
        search: searchText,
        course_id: courseId,
        page: 1,
        limit: 12,
      });
      if (reqId !== studentReqSeqRef.current) return;
      setStudentOptions(res.items || []);
    } catch (err) {
      if (reqId !== studentReqSeqRef.current) return;
      setStudentOptions([]);
      setStudentsError(extractSafeAdminError(err));
    } finally {
      if (reqId === studentReqSeqRef.current) {
        setIsSearchingStudents(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      loadStudents(studentQuery, selectedCourse?.id);
    }, 220);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen, studentQuery, selectedCourse?.id, loadStudents]);

  // Resolve active course mapping vs system default template cleanly whenever selectedCourse changes
  useEffect(() => {
    if (!isOpen || !selectedCourse) {
      setCourseMappedTemplateId(null);
      setCourseMappedTemplateHint('');
      setSelectedTemplateId(resolveDefaultTemplateId(templates, null));
      return;
    }

    let cancelled = false;
    fetchCourseCertificateMappingDetail(selectedCourse.id)
      .then((detail) => {
        if (cancelled) return;
        if (detail.mapping && detail.mapping.mapping_status === 'active') {
          const mappedId = Number(detail.mapping.template_id);
          setCourseMappedTemplateId(mappedId);
          setCourseMappedTemplateHint(
            `Course mapped to "${detail.mapping.template_name || `Template #${mappedId}`}"`
          );
          setSelectedTemplateId(resolveDefaultTemplateId(templates, mappedId));
        } else {
          setCourseMappedTemplateId(null);
          if (detail.default_template) {
            setCourseMappedTemplateHint(`Default: "${detail.default_template.name}"`);
          } else {
            setCourseMappedTemplateHint('');
          }
          setSelectedTemplateId(resolveDefaultTemplateId(templates, null));
        }
      })
      .catch(() => {
        if (cancelled) return;
        setCourseMappedTemplateId(null);
        setCourseMappedTemplateHint('');
        setSelectedTemplateId(resolveDefaultTemplateId(templates, null));
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedCourse, templates]);

  // Preserve currently chosen course in dropdown options even if a search filter narrows results away from it
  const selectableCourses = useMemo(() => {
    if (selectedCourse && !courses.some((c) => Number(c.id) === Number(selectedCourse.id))) {
      return [selectedCourse, ...courses];
    }
    return courses;
  }, [courses, selectedCourse]);

  const selectedTemplateObj = useMemo(
    () => templates.find((t) => String(t.id) === selectedTemplateId) || null,
    [templates, selectedTemplateId]
  );

  const canPreviewPdf = Boolean(
    selectedStudent &&
      selectedCourse &&
      selectedTemplateId &&
      studentName.trim().length >= 2 &&
      courseName.trim().length >= 2 &&
      completionDate &&
      issueDate
  );

  const handleSelectStudent = (stu: AdminStudentSearchOption) => {
    setSelectedStudent(stu);
    setStudentName(stu.name || stu.email || '');
    setFormError('');
  };

  const handleSelectCourse = (courseIdStr: string) => {
    const found =
      selectableCourses.find((c) => String(c.id) === courseIdStr) || null;
    setSelectedCourse(found);
    setFormError('');
    if (found) {
      setCourseName(found.course_name);
      setInstructorName(found.instructor_name || '');
      setDurationOrGrade(formatCourseDurationLabel(found.duration_hours));
    } else {
      setCourseName('');
      setInstructorName('');
      setDurationOrGrade('');
    }
  };

  const validateBeforePreviewOrSubmit = (requireReason: boolean): string | null => {
    if (!selectedStudent) return 'Please select an existing registered student.';
    if (!selectedCourse) return 'Please select a course.';
    if (!selectedTemplateId) {
      return templatesError
        ? 'Certificate templates could not be loaded. Please retry.'
        : 'Please select an active published certificate template.';
    }
    if (studentName.trim().length < 2) {
      return 'Student display name must be at least 2 characters.';
    }
    if (courseName.trim().length < 2) {
      return 'Course display name must be at least 2 characters.';
    }
    if (!completionDate) return 'Completion date is required.';
    if (!issueDate) return 'Issue date is required.';
    if (requireReason && reason.trim().length < 5) {
      return 'Manual issuance reason is mandatory (minimum 5 characters).';
    }
    return null;
  };

  const handleGeneratePreview = async () => {
    if (isPreviewLoading || isSubmitting) return;
    const validationErr = validateBeforePreviewOrSubmit(false);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    if (!selectedStudent || !selectedCourse) return;

    setFormError('');
    setIsPreviewLoading(true);
    try {
      const payload = buildManualCertificateSubmissionPayload({
        studentId: selectedStudent.id,
        courseId: selectedCourse.id,
        templateId: selectedTemplateId ? Number(selectedTemplateId) : null,
        studentName,
        courseName,
        completionDate,
        issueDate,
        durationOrGrade,
        organizationName,
        instructorName,
        certificateType,
        reason,
      });
      const { objectUrl } = await previewManualCertificatePdf(payload);
      revokePreviewUrl();
      previewUrlRef.current = objectUrl;
      setPreviewUrl(objectUrl);
      setIsPreviewStale(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message && !/axios|network/i.test(err.message)
          ? err.message
          : extractSafeAdminError(err);
      setFormError(msg);
      toast({
        type: 'error',
        title: 'Preview Failed',
        message: msg,
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || inFlightSubmitRef.current) return;
    const validationErr = validateBeforePreviewOrSubmit(true);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    setFormError('');
    setIsConfirmOpen(true);
  };

  const handleConfirmedIssue = async () => {
    if (!selectedStudent || !selectedCourse || isSubmitting || inFlightSubmitRef.current) {
      return;
    }
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 5) {
      setIsConfirmOpen(false);
      setFormError('Manual issuance reason must be at least 5 characters.');
      return;
    }

    inFlightSubmitRef.current = true;
    setIsSubmitting(true);
    setFormError('');

    try {
      const payload = {
        ...buildManualCertificateSubmissionPayload({
          studentId: selectedStudent.id,
          courseId: selectedCourse.id,
          templateId: selectedTemplateId ? Number(selectedTemplateId) : null,
          studentName,
          courseName,
          completionDate,
          issueDate,
          durationOrGrade,
          organizationName,
          instructorName,
          certificateType,
          reason: trimmedReason,
        }),
        reason: trimmedReason,
      };

      const created = await manualIssueCertificateAdmin(payload);
      toast({
        type: 'success',
        title: 'Manual Certificate Issued',
        message: `Certificate ${created.certificate_number} created and stored securely.`,
      });

      setIsConfirmOpen(false);
      revokePreviewUrl();
      setSelectedStudent(null);
      setSelectedCourse(null);
      setStudentQuery('');
      setCourseQuery('');
      setStudentName('');
      setCourseName('');
      setDurationOrGrade('');
      setInstructorName('');
      setReason('');

      await onCreated?.(created);
      onClose();
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setIsConfirmOpen(false);
      setFormError(msg);
      toast({
        type: 'error',
        title: 'Manual Issuance Failed',
        message: msg,
      });
    } finally {
      inFlightSubmitRef.current = false;
      setIsSubmitting(false);
    }
  };

  const enrollmentStatusText = selectedStudent
    ? selectedCourse
      ? selectedStudent.is_enrolled_in_course
        ? 'Enrolled in selected course (eligible or bypassed by admin override)'
        : 'Not enrolled in selected course (manual non-enrolled record)'
      : 'Select a course to check enrollment status'
    : '';

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={() => {
          if (!isSubmitting) onClose();
        }}
        title="Create & Issue Manual Certificate"
        description="Search an existing registered student, select any course and published template, preview the rendered PDFKit certificate, and issue an authentic verifiable credential."
        className="max-w-5xl"
      >
        <form onSubmit={handleRequestSubmit} className="space-y-5 text-xs sm:text-sm">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Selection + Editable Display Fields */}
            <div className="lg:col-span-7 space-y-4">
              {/* 1. Student Selector */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="manual-cert-student-search"
                    className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                  >
                    1. Existing Student Selection *
                  </label>
                  {selectedStudent && (
                    <Badge variant="success" className="gap-1 text-[11px]">
                      <UserCheck className="w-3 h-3" aria-hidden="true" />
                      <span>Selected #{selectedStudent.id}</span>
                    </Badge>
                  )}
                </div>

                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="manual-cert-student-search"
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Search active students by name, email, or mobile..."
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                {selectedStudent && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {selectedStudent.name || 'Unnamed Student'} ({selectedStudent.email || `#${selectedStudent.id}`})
                      </p>
                      <p className="text-[11px] opacity-80 truncate">
                        {selectedStudent.phone ? `Mobile: ${selectedStudent.phone} · ` : ''}
                        {enrollmentStatusText}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedStudent(null)}
                      className="h-7 text-[11px] shrink-0"
                    >
                      Change
                    </Button>
                  </div>
                )}

                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  {isSearchingStudents ? (
                    <div className="p-3 text-xs text-slate-500 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      <span>Searching registered students…</span>
                    </div>
                  ) : studentsError ? (
                    <div className="p-3 text-xs text-red-600 dark:text-red-400 flex items-center justify-between gap-2">
                      <span>{studentsError}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => loadStudents(studentQuery, selectedCourse?.id)}
                        className="h-7 text-[11px] gap-1"
                      >
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        <span>Retry</span>
                      </Button>
                    </div>
                  ) : studentOptions.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">
                      No matching active students found.
                    </p>
                  ) : (
                    studentOptions.map((stu) => {
                      const isChosen = selectedStudent?.id === stu.id;
                      return (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => handleSelectStudent(stu)}
                          className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2 ${
                            isChosen
                              ? 'bg-blue-50 text-blue-950 dark:bg-blue-950/50 dark:text-blue-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">
                              {stu.name || 'Student'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {stu.email}
                              {stu.phone ? ` · ${stu.phone}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {selectedCourse && (
                              <Badge
                                variant={stu.is_enrolled_in_course ? 'primary' : 'outline'}
                                className="text-[10px]"
                              >
                                {stu.is_enrolled_in_course ? 'Enrolled' : 'Not Enrolled'}
                              </Badge>
                            )}
                            {isChosen && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 2. Course & Template Selectors */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/40 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Course Search + Dropdown */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="manual-cert-course-filter"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                      >
                        2. Course Selection *
                      </label>
                      {!isLoadingCourses && !coursesError && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {totalCoursesCount > courses.length
                            ? `${courses.length} of ${totalCoursesCount}`
                            : `${courses.length} available`}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Search
                        className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="manual-cert-course-filter"
                        type="text"
                        value={courseQuery}
                        onChange={(e) => setCourseQuery(e.target.value)}
                        placeholder="Search courses by title, code, or slug..."
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <select
                      id="manual-cert-course-select"
                      aria-label="Select course for manual certificate"
                      value={selectedCourse ? String(selectedCourse.id) : ''}
                      onChange={(e) => handleSelectCourse(e.target.value)}
                      disabled={isLoadingCourses}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="">
                        {isLoadingCourses
                          ? 'Loading courses…'
                          : coursesError
                            ? 'Unable to load courses'
                            : selectableCourses.length === 0
                              ? 'No matching courses found'
                              : 'Select a course'}
                      </option>
                      {selectableCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.course_name} ({c.status})
                        </option>
                      ))}
                    </select>
                    {coursesError ? (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-red-600 dark:text-red-400">
                        <span className="truncate">{coursesError}</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => loadCourses(courseQuery)}
                          className="h-6 px-2 text-[11px] gap-1 shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Retry</span>
                        </Button>
                      </div>
                    ) : !isLoadingCourses && courses.length === 0 ? (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-amber-700 dark:text-amber-300">
                        <span>
                          {courseQuery.trim()
                            ? `No courses matched "${courseQuery.trim()}".`
                            : 'No active courses found in catalog.'}
                        </span>
                        {courseQuery.trim() && (
                          <button
                            type="button"
                            onClick={() => setCourseQuery('')}
                            className="font-semibold underline shrink-0"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        All existing courses selectable; student enrollment is optional.
                      </p>
                    )}
                  </div>

                  {/* Certificate Template Selection */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="manual-cert-template-select"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                      >
                        3. Certificate Template *
                      </label>
                      {selectedTemplateObj?.is_default && (
                        <Badge variant="primary" className="text-[10px]">
                          Default
                        </Badge>
                      )}
                    </div>
                    <div className="h-9 flex items-center text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {courseMappedTemplateHint || 'Only active published templates can issue certificates.'}
                    </div>
                    <select
                      id="manual-cert-template-select"
                      value={selectedTemplateId}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      disabled={isLoadingTemplates || templates.length === 0}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {isLoadingTemplates ? (
                        <option value="">Loading templates…</option>
                      ) : templatesError ? (
                        <option value="">Unable to load templates</option>
                      ) : templates.length === 0 ? (
                        <option value="">No active published templates found</option>
                      ) : (
                        templates.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.name}
                            {tpl.is_default ? ' (Default)' : ''}
                            {tpl.active_version_number ? ` · v${tpl.active_version_number}` : ''}
                          </option>
                        ))
                      )}
                    </select>
                    {templatesError ? (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-red-600 dark:text-red-400">
                        <span className="truncate">{templatesError}</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={loadTemplates}
                          className="h-6 px-2 text-[11px] gap-1 shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Retry</span>
                        </Button>
                      </div>
                    ) : !isLoadingTemplates && templates.length === 0 ? (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        Default template missing or unpublished. Seed or publish an active template in the Templates tab.
                      </p>
                    ) : selectedTemplateObj ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Version: v{selectedTemplateObj.active_version_number || 1} (Published)
                        {courseMappedTemplateId && Number(selectedTemplateObj.id) === courseMappedTemplateId
                          ? ' · Course Mapping Active'
                          : selectedTemplateObj.is_default
                            ? ' · Official Default'
                            : ''}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* 3. Editable Certificate Snapshot Fields */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    4. Certificate Display Details (Snapshot Only)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Edits apply only to this issued certificate, not user/course tables.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Student Display Name *"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Full name as printed on certificate"
                    required
                  />
                  <Input
                    label="Course Display Name *"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder="Course title printed on certificate"
                    required
                  />
                  <Input
                    label="Completion Date *"
                    type="date"
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    required
                  />
                  <Input
                    label="Issue Date *"
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    required
                  />
                  <Input
                    label="Duration / Grade (Optional)"
                    value={durationOrGrade}
                    onChange={(e) => setDurationOrGrade(e.target.value)}
                    placeholder="e.g. 40 Hours | Grade: A+"
                  />
                  <Input
                    label="Organization Name"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder={BRAND_CONFIG.name}
                  />
                  <Input
                    label="Instructor / Signatory Name"
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    placeholder="Academic Dean"
                  />
                  <Input
                    label="Certificate Heading Type"
                    value={certificateType}
                    onChange={(e) => setCertificateType(e.target.value)}
                    placeholder="Certificate of Completion"
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-cert-reason"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1"
                  >
                    5. Mandatory Issuance Reason * (min 5 characters)
                  </label>
                  <textarea
                    id="manual-cert-reason"
                    rows={2}
                    required
                    minLength={5}
                    maxLength={1000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Offline batch completion verified against institutional register #2026-B4"
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Recorded permanently in admin audit logs ({reason.trim().length}/1000). Never shown on public QR verification.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Live PDF Preview */}
            <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                    <span>PDFKit Preview</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {canPreviewPdf
                      ? 'Uses live PDFKit renderer without persisting records.'
                      : 'Select student, course, and template to enable preview.'}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={isPreviewLoading}
                  disabled={!canPreviewPdf || isPreviewLoading || isSubmitting}
                  onClick={handleGeneratePreview}
                  className="gap-1.5 shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{previewUrl ? 'Refresh Preview' : 'Preview PDF'}</span>
                </Button>
              </div>

              {isPreviewStale && previewUrl && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  Certificate fields changed since the last preview. Click &ldquo;Refresh Preview&rdquo; to update.
                </div>
              )}

              <div className="flex-1 min-h-[340px] rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden flex flex-col">
                {previewUrl ? (
                  <>
                    <iframe
                      title="Manual certificate PDF preview"
                      src={previewUrl}
                      className="w-full flex-1 min-h-[340px] bg-white"
                    />
                    <div className="border-t border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        Template: {selectedTemplateObj?.name || 'Default'}
                        {selectedTemplateObj?.active_version_number
                          ? ` · v${selectedTemplateObj.active_version_number}`
                          : ''}
                      </span>
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <span>Open in New Tab</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
                    <FileCheck2 className="w-10 h-10 text-slate-300 dark:text-slate-700" aria-hidden="true" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      No PDF Preview Generated Yet
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs">
                      Select an existing student, any course, and a published template, review the display details, and click &ldquo;Preview PDF&rdquo; before issuing.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                  className="gap-1.5"
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                  <span>Create &amp; Issue Certificate</span>
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => {
          if (!isSubmitting) setIsConfirmOpen(false);
        }}
        onConfirm={handleConfirmedIssue}
        isLoading={isSubmitting}
        title="Confirm Manual Certificate Issuance"
        confirmLabel="Confirm & Issue Certificate"
        cancelLabel="Go Back"
        description={
          selectedStudent && selectedCourse
            ? `Issue an official certificate to "${studentName.trim()}" (${selectedStudent.email}) for "${courseName.trim()}" using "${selectedTemplateObj?.name || 'System Default'}" (v${selectedTemplateObj?.active_version_number || 1})? Reason: "${reason.trim()}". Completion: ${completionDate}, Issue Date: ${issueDate}.`
            : 'Confirm issuing this manual certificate?'
        }
      />
    </>
  );
}

export default CreateManualCertificateModal;
