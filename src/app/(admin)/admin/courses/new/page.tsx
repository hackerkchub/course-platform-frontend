'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  DashboardHeading,
  DashboardSection,
} from '@/components/dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { adminCoursesApi } from '@/lib/api/admin-courses';
import { adminCategoriesApi } from '@/lib/api/admin-categories';
import { instructorApi } from '@/lib/api/instructor';
import { getErrorMessage } from '@/lib/utils';
import {
  CREATE_COURSE_STEPS,
  buildCreateCoursePayload,
  clampStep,
  focusFieldByName,
  parseNumericInput,
  toCourseSlug,
  validateAllCreateCourseSteps,
  validateCreateCourseStep,
  type CourseWizardValues,
  type FieldErrorMap,
  type NumericInputValue,
} from '@/lib/courses/course-wizard';
import type { CourseLevel, CourseMode } from '@/types/admin-course';
import type { CategoryItem, SubcategoryItem } from '@/types/admin-category';
import type { Instructor } from '@/types/instructor';
import {
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Check,
  Edit3,
} from 'lucide-react';

export default function NewCoursePage() {
  const router = useRouter();

  const [activeStep, setActiveStep] = useState<number>(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryItem[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState<boolean>(true);
  const [metadataError, setMetadataError] = useState<string>('');

  // Step 1: Identity & Media
  const [courseCode, setCourseCode] = useState<string>('');
  const [courseName, setCourseName] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [isSlugManual, setIsSlugManual] = useState<boolean>(false);
  const [shortDescription, setShortDescription] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');

  // Step 2: Classification & Delivery
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<number | ''>('');
  const [selectedInstructorId, setSelectedInstructorId] = useState<number | ''>('');
  const [courseLevel, setCourseLevel] = useState<CourseLevel>('intermediate');
  const [language, setLanguage] = useState<string>('English');
  const [mode, setMode] = useState<CourseMode>('online');
  const [durationHours, setDurationHours] = useState<NumericInputValue>(40);
  const [durationDays, setDurationDays] = useState<NumericInputValue>(30);

  // Step 3: Pricing & Terms
  const [isFree, setIsFree] = useState<boolean>(false);
  const [price, setPrice] = useState<NumericInputValue>(4999);
  const [offerPrice, setOfferPrice] = useState<NumericInputValue>(2999);
  const [currency, setCurrency] = useState<string>('INR');
  const [taxInclusive, setTaxInclusive] = useState<boolean>(false);
  const [gstPercentage, setGstPercentage] = useState<NumericInputValue>(18);

  // Navigation & submission state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isAdvancing, setIsAdvancing] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [formError, setFormError] = useState<string>('');
  const actionLockRef = useRef<boolean>(false);

  // Load classification metadata
  useEffect(() => {
    async function loadMetadata() {
      setIsLoadingMetadata(true);
      setMetadataError('');
      try {
        const [cats, subs, insts] = await Promise.all([
          adminCategoriesApi.getCategories(),
          adminCategoriesApi.getSubcategories(),
          instructorApi.getAdminInstructors({ page: 1, limit: 100 }),
        ]);
        setCategories(cats);
        setSubcategories(subs);
        setInstructors(insts.items || insts.instructors || []);
      } catch (err) {
        setMetadataError(getErrorMessage(err, 'Failed to load category and instructor metadata'));
      } finally {
        setIsLoadingMetadata(false);
      }
    }
    loadMetadata();
  }, []);

  const wizardValues: CourseWizardValues = useMemo(
    () => ({
      courseCode,
      courseName,
      slug,
      shortDescription,
      description,
      thumbnailUrl,
      selectedCategoryId,
      selectedSubcategoryId,
      selectedInstructorId,
      courseLevel,
      language,
      mode,
      durationHours,
      durationDays,
      isFree,
      price,
      offerPrice,
      currency,
      taxInclusive,
      gstPercentage,
      refundPolicy: '',
      refundDays: 7,
    }),
    [
      courseCode,
      courseName,
      slug,
      shortDescription,
      description,
      thumbnailUrl,
      selectedCategoryId,
      selectedSubcategoryId,
      selectedInstructorId,
      courseLevel,
      language,
      mode,
      durationHours,
      durationDays,
      isFree,
      price,
      offerPrice,
      currency,
      taxInclusive,
      gstPercentage,
    ]
  );

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Auto-generate slug unless manually edited
  const handleNameChange = (name: string) => {
    setCourseName(name);
    clearFieldError('courseName');
    if (!isSlugManual) {
      setSlug(toCourseSlug(name));
      clearFieldError('slug');
    }
  };

  // Filter subcategories by selected category
  const filteredSubcategories = selectedCategoryId
    ? subcategories.filter((s) => s.category_id === Number(selectedCategoryId))
    : subcategories;

  const selectedSubcategoryObj = subcategories.find((s) => s.id === Number(selectedSubcategoryId));
  const selectedCategoryObj = categories.find(
    (c) => c.id === Number(selectedCategoryId || selectedSubcategoryObj?.category_id)
  );
  const selectedInstructorObj = instructors.find((i) => i.id === Number(selectedInstructorId));

  const goToStep = (targetStep: number) => {
    const safeTarget = clampStep(targetStep, CREATE_COURSE_STEPS.length);
    setFormError('');
    setFieldErrors({});
    setActiveStep(safeTarget);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextStep = () => {
    if (actionLockRef.current || isAdvancing || isSubmitting) return;
    actionLockRef.current = true;
    setIsAdvancing(true);

    try {
      const validation = validateCreateCourseStep(activeStep, wizardValues);
      if (!validation.isValid) {
        setFieldErrors(validation.errors);
        setFormError(validation.firstErrorMessage || 'Please complete the required fields on this step.');
        requestAnimationFrame(() => focusFieldByName(validation.firstErrorField));
        return;
      }

      setCompletedSteps((prev) => (prev.includes(activeStep) ? prev : [...prev, activeStep]));
      goToStep(activeStep + 1);
    } finally {
      actionLockRef.current = false;
      setIsAdvancing(false);
    }
  };

  const handlePreviousStep = () => {
    if (actionLockRef.current || isSubmitting || activeStep <= 1) return;
    goToStep(activeStep - 1);
  };

  const handleStepHeaderClick = (targetStep: number) => {
    if (targetStep === activeStep || actionLockRef.current || isSubmitting) return;
    if (targetStep < activeStep || completedSteps.includes(targetStep)) {
      goToStep(targetStep);
      return;
    }

    // Validate all intermediate steps when jumping forward
    for (let s = activeStep; s < targetStep; s += 1) {
      const validation = validateCreateCourseStep(s, wizardValues);
      if (!validation.isValid) {
        setActiveStep(s);
        setFieldErrors(validation.errors);
        setFormError(validation.firstErrorMessage);
        requestAnimationFrame(() => focusFieldByName(validation.firstErrorField));
        return;
      }
      setCompletedSteps((prev) => (prev.includes(s) ? prev : [...prev, s]));
    }
    goToStep(targetStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Pressing Enter inside steps 1-3 advances cleanly instead of prematurely submitting
    if (activeStep < CREATE_COURSE_STEPS.length) {
      handleNextStep();
      return;
    }

    if (actionLockRef.current || isSubmitting) return;
    actionLockRef.current = true;

    const fullValidation = validateAllCreateCourseSteps(wizardValues);
    if (!fullValidation.isValid) {
      setFieldErrors(fullValidation.errors);
      setFormError(fullValidation.firstErrorMessage || 'Please review required fields before submitting.');
      const firstErr = fullValidation.firstErrorField;
      if (
        ['courseCode', 'courseName', 'slug', 'shortDescription', 'description', 'thumbnailUrl'].includes(
          firstErr || ''
        )
      ) {
        setActiveStep(1);
      } else if (
        ['selectedSubcategoryId', 'language', 'durationHours', 'durationDays'].includes(firstErr || '')
      ) {
        setActiveStep(2);
      } else {
        setActiveStep(3);
      }
      requestAnimationFrame(() => focusFieldByName(firstErr));
      actionLockRef.current = false;
      return;
    }

    setFormError('');
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const payload = buildCreateCoursePayload(wizardValues);
      const created = await adminCoursesApi.createCourse(payload);
      router.push(`/admin/courses/${created.id}/edit?step=4&created=1`);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to create course');
      setFormError(msg);
      if (/code/i.test(msg)) {
        setActiveStep(1);
        setFieldErrors({ courseCode: msg });
        requestAnimationFrame(() => focusFieldByName('courseCode'));
      } else if (/slug/i.test(msg)) {
        setActiveStep(1);
        setFieldErrors({ slug: msg });
        requestAnimationFrame(() => focusFieldByName('slug'));
      } else if (/subcategory/i.test(msg)) {
        setActiveStep(2);
        setFieldErrors({ selectedSubcategoryId: msg });
        requestAnimationFrame(() => focusFieldByName('selectedSubcategoryId'));
      }
    } finally {
      setIsSubmitting(false);
      actionLockRef.current = false;
    }
  };

  const currentStepMeta = CREATE_COURSE_STEPS[activeStep - 1] || CREATE_COURSE_STEPS[0];

  return (
    <div className="space-y-6 max-w-4xl pb-16">
      <Breadcrumbs
        items={[
          { label: 'Admin Center', href: '/admin/dashboard' },
          { label: 'Courses Management', href: '/admin/courses' },
          { label: 'Create Course' },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <DashboardHeading
          title="Create New Course"
          subtitle="Complete each wizard step to initialize your course structure, pricing, and classification."
        />
        <Link href="/admin/courses" className="self-start sm:self-auto">
          <Button variant="outline" size="sm" className="flex items-center gap-1.5 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Catalog
          </Button>
        </Link>
      </div>

      {/* Step Progression Indicator */}
      <nav aria-label="Course creation steps" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {CREATE_COURSE_STEPS.map((step) => {
          const isActive = activeStep === step.id;
          const isCompleted = completedSteps.includes(step.id) && step.id < activeStep;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => handleStepHeaderClick(step.id)}
              aria-current={isActive ? 'step' : undefined}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2 ${
                isActive
                  ? 'bg-teal-600 text-white border-teal-600 shadow-sm font-semibold'
                  : isCompleted
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  isActive
                    ? 'bg-white text-teal-700'
                    : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {isCompleted ? <Check className="w-3 h-3" /> : step.id}
              </span>
              <span className="text-xs truncate">{step.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {metadataError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{metadataError}</span>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* STEP 1: Course Identity & Description */}
        {activeStep === 1 && (
          <DashboardSection
            title={currentStepMeta.label}
            subtitle={currentStepMeta.description}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="courseCode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Course Code <span className="text-rose-500">*</span>
                </label>
                <Input
                  id="courseCode"
                  name="courseCode"
                  data-field="courseCode"
                  placeholder="e.g. FSWD-2026"
                  value={courseCode}
                  onChange={(e) => {
                    setCourseCode(e.target.value);
                    clearFieldError('courseCode');
                  }}
                  aria-invalid={Boolean(fieldErrors.courseCode)}
                />
                {fieldErrors.courseCode ? (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.courseCode}</p>
                ) : (
                  <span className="text-[11px] text-slate-500">Unique internal course reference code</span>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="courseName"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Course Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  id="courseName"
                  name="courseName"
                  data-field="courseName"
                  placeholder="e.g. Full Stack Web Development with Next.js & Node.js"
                  value={courseName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.courseName)}
                />
                {fieldErrors.courseName && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.courseName}</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="slug"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                URL Slug <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">/courses/</span>
                <Input
                  id="slug"
                  name="slug"
                  data-field="slug"
                  placeholder="full-stack-web-development"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setIsSlugManual(true);
                    clearFieldError('slug');
                  }}
                  aria-invalid={Boolean(fieldErrors.slug)}
                />
              </div>
              {fieldErrors.slug && <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.slug}</p>}
            </div>

            <div className="mt-4">
              <label
                htmlFor="shortDescription"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Short Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="shortDescription"
                name="shortDescription"
                data-field="shortDescription"
                rows={2}
                placeholder="Crisp 1-2 sentence overview of the course for catalog cards..."
                value={shortDescription}
                onChange={(e) => {
                  setShortDescription(e.target.value);
                  clearFieldError('shortDescription');
                }}
                maxLength={500}
                aria-invalid={Boolean(fieldErrors.shortDescription)}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
              />
              {fieldErrors.shortDescription && (
                <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.shortDescription}</p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="description"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Full Course Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                data-field="description"
                rows={5}
                placeholder="Comprehensive course syllabus description, prerequisites, and learning outcomes (min 10 chars)..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError('description');
                }}
                aria-invalid={Boolean(fieldErrors.description)}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
              />
              {fieldErrors.description && (
                <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.description}</p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="thumbnailUrl"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Thumbnail Image URL (Optional)
              </label>
              <Input
                id="thumbnailUrl"
                name="thumbnailUrl"
                data-field="thumbnailUrl"
                type="text"
                placeholder="https://example.com/images/course-banner.jpg or /files/course.jpg"
                value={thumbnailUrl}
                onChange={(e) => {
                  setThumbnailUrl(e.target.value);
                  clearFieldError('thumbnailUrl');
                }}
                aria-invalid={Boolean(fieldErrors.thumbnailUrl)}
              />
              {fieldErrors.thumbnailUrl && (
                <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.thumbnailUrl}</p>
              )}
            </div>
          </DashboardSection>
        )}

        {/* STEP 2: Classification & Delivery */}
        {activeStep === 2 && (
          <DashboardSection
            title={currentStepMeta.label}
            subtitle={currentStepMeta.description}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="selectedCategoryId"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Category
                </label>
                <select
                  id="selectedCategoryId"
                  name="selectedCategoryId"
                  data-field="selectedCategoryId"
                  value={selectedCategoryId}
                  onChange={(e) => {
                    const nextCat = e.target.value ? Number(e.target.value) : '';
                    setSelectedCategoryId(nextCat);
                    setSelectedSubcategoryId((prevSub) => {
                      if (!prevSub || !nextCat) return prevSub;
                      const match = subcategories.find(
                        (s) => s.id === Number(prevSub) && s.category_id === Number(nextCat)
                      );
                      return match ? prevSub : '';
                    });
                    clearFieldError('selectedSubcategoryId');
                  }}
                  className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- All Categories --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="selectedSubcategoryId"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Subcategory <span className="text-rose-500">*</span>
                </label>
                <select
                  id="selectedSubcategoryId"
                  name="selectedSubcategoryId"
                  data-field="selectedSubcategoryId"
                  value={selectedSubcategoryId}
                  onChange={(e) => {
                    setSelectedSubcategoryId(e.target.value ? Number(e.target.value) : '');
                    clearFieldError('selectedSubcategoryId');
                  }}
                  aria-invalid={Boolean(fieldErrors.selectedSubcategoryId)}
                  className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Select Subcategory --</option>
                  {filteredSubcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.selectedSubcategoryId && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.selectedSubcategoryId}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="selectedInstructorId"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Primary Instructor
                </label>
                <select
                  id="selectedInstructorId"
                  name="selectedInstructorId"
                  data-field="selectedInstructorId"
                  value={selectedInstructorId}
                  onChange={(e) =>
                    setSelectedInstructorId(e.target.value ? Number(e.target.value) : '')
                  }
                  className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Unassigned --</option>
                  {instructors.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.designation})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 mt-4">
              <div>
                <label
                  htmlFor="courseLevel"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Course Level
                </label>
                <select
                  id="courseLevel"
                  name="courseLevel"
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value as CourseLevel)}
                  className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="language"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Instruction Language <span className="text-rose-500">*</span>
                </label>
                <Input
                  id="language"
                  name="language"
                  data-field="language"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    clearFieldError('language');
                  }}
                  placeholder="English / Hindi"
                  aria-invalid={Boolean(fieldErrors.language)}
                />
                {fieldErrors.language && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.language}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Delivery Mode
                </label>
                <select
                  id="mode"
                  name="mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as CourseMode)}
                  className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100"
                >
                  <option value="online">Online Live</option>
                  <option value="offline">Classroom / Offline</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="self_paced">Self Paced</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="durationHours"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Duration (Hours) <span className="text-rose-500">*</span>
                </label>
                <Input
                  id="durationHours"
                  name="durationHours"
                  data-field="durationHours"
                  type="number"
                  min={0}
                  value={durationHours}
                  onChange={(e) => {
                    setDurationHours(parseNumericInput(e.target.value));
                    clearFieldError('durationHours');
                  }}
                  aria-invalid={Boolean(fieldErrors.durationHours)}
                />
                {fieldErrors.durationHours && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.durationHours}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="durationDays"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Duration Days
                </label>
                <Input
                  id="durationDays"
                  name="durationDays"
                  data-field="durationDays"
                  type="number"
                  min={0}
                  value={durationDays}
                  onChange={(e) => {
                    setDurationDays(parseNumericInput(e.target.value));
                    clearFieldError('durationDays');
                  }}
                  placeholder="Optional"
                  aria-invalid={Boolean(fieldErrors.durationDays)}
                />
                {fieldErrors.durationDays && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.durationDays}</p>
                )}
              </div>
            </div>
          </DashboardSection>
        )}

        {/* STEP 3: Pricing & Terms */}
        {activeStep === 3 && (
          <DashboardSection
            title={currentStepMeta.label}
            subtitle={currentStepMeta.description}
          >
            <div className="mb-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  name="isFree"
                  checked={isFree}
                  onChange={(e) => {
                    setIsFree(e.target.checked);
                    clearFieldError('price');
                    clearFieldError('offerPrice');
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600"
                />
                <span>100% Free / Community Course (No admission fee required)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="price"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Regular Price ({currency || 'INR'}) {!isFree && <span className="text-rose-500">*</span>}
                </label>
                <Input
                  id="price"
                  name="price"
                  data-field="price"
                  type="number"
                  min={0}
                  disabled={isFree}
                  value={isFree ? 0 : price}
                  onChange={(e) => {
                    setPrice(parseNumericInput(e.target.value));
                    clearFieldError('price');
                    clearFieldError('offerPrice');
                  }}
                  aria-invalid={Boolean(fieldErrors.price)}
                />
                {fieldErrors.price && <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.price}</p>}
              </div>

              <div>
                <label
                  htmlFor="offerPrice"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Offer Price (Optional)
                </label>
                <Input
                  id="offerPrice"
                  name="offerPrice"
                  data-field="offerPrice"
                  type="number"
                  min={0}
                  disabled={isFree}
                  value={isFree ? '' : offerPrice}
                  placeholder="Leave blank if none"
                  onChange={(e) => {
                    setOfferPrice(parseNumericInput(e.target.value));
                    clearFieldError('offerPrice');
                  }}
                  aria-invalid={Boolean(fieldErrors.offerPrice)}
                />
                {fieldErrors.offerPrice ? (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.offerPrice}</p>
                ) : (
                  <span className="text-[11px] text-slate-500">Must be ≤ regular price</span>
                )}
              </div>

              <div>
                <label
                  htmlFor="currency"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Currency
                </label>
                <Input
                  id="currency"
                  name="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  placeholder="INR"
                  maxLength={10}
                />
              </div>

              <div>
                <label
                  htmlFor="gstPercentage"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  GST Percentage (%)
                </label>
                <Input
                  id="gstPercentage"
                  name="gstPercentage"
                  data-field="gstPercentage"
                  type="number"
                  min={0}
                  max={100}
                  value={gstPercentage}
                  onChange={(e) => {
                    setGstPercentage(parseNumericInput(e.target.value));
                    clearFieldError('gstPercentage');
                  }}
                  aria-invalid={Boolean(fieldErrors.gstPercentage)}
                />
                {fieldErrors.gstPercentage && (
                  <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.gstPercentage}</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={taxInclusive}
                  onChange={(e) => setTaxInclusive(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600"
                />
                <span>Display price as GST-inclusive</span>
              </label>
            </div>
          </DashboardSection>
        )}

        {/* STEP 4: Final Review & Create */}
        {activeStep === 4 && (
          <DashboardSection
            title={currentStepMeta.label}
            subtitle="Confirm all course details below. You can return to any previous step without losing entered data."
          >
            <div className="space-y-4 text-xs">
              {/* Identity Summary */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[11px]">
                    1. Course Identity
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => goToStep(1)}
                    className="h-7 px-2 text-xs text-teal-700 gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Code:</strong>{' '}
                    {courseCode.trim().toUpperCase()}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Title:</strong> {courseName}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Slug:</strong> /courses/
                    {slug.trim() || toCourseSlug(courseName)}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Thumbnail:</strong>{' '}
                    {thumbnailUrl.trim() || 'None'}
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  <strong className="text-slate-800 dark:text-slate-200">Short Summary:</strong>{' '}
                  {shortDescription}
                </p>
              </div>

              {/* Classification Summary */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[11px]">
                    2. Classification &amp; Delivery
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => goToStep(2)}
                    className="h-7 px-2 text-xs text-teal-700 gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Category:</strong>{' '}
                    {selectedCategoryObj?.name || 'Auto-derived from subcategory'}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Subcategory:</strong>{' '}
                    {selectedSubcategoryObj?.name || `#${selectedSubcategoryId}`}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Instructor:</strong>{' '}
                    {selectedInstructorObj?.name || 'Unassigned'}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Level / Mode:</strong>{' '}
                    <span className="capitalize">
                      {courseLevel} • {mode} ({language})
                    </span>
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Duration:</strong>{' '}
                    {durationHours} hrs{durationDays !== '' ? ` / ${durationDays} days` : ''}
                  </div>
                </div>
              </div>

              {/* Pricing Summary */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[11px]">
                    3. Pricing &amp; Terms
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => goToStep(3)}
                    className="h-7 px-2 text-xs text-teal-700 gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Tier:</strong>{' '}
                    {isFree ? 'Free Course' : 'Paid Course'}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">Pricing:</strong>{' '}
                    {isFree
                      ? `${currency} 0`
                      : `${currency} ${price}${offerPrice !== '' ? ` (Offer: ${currency} ${offerPrice})` : ''}`}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">GST:</strong>{' '}
                    {gstPercentage === '' ? 0 : gstPercentage}% ({taxInclusive ? 'Inclusive' : 'Exclusive'})
                  </div>
                </div>
              </div>
            </div>
          </DashboardSection>
        )}

        {/* Wizard Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Link href="/admin/courses">
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>
            {activeStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePreviousStep}
                disabled={isSubmitting}
                className="flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </Button>
            )}
          </div>

          {activeStep < CREATE_COURSE_STEPS.length ? (
            <Button
              type="button"
              onClick={handleNextStep}
              disabled={isAdvancing || isSubmitting || (activeStep === 2 && isLoadingMetadata)}
              className="bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-2"
            >
              <span>{activeStep === 3 ? 'Next: Review & Create' : 'Next Step'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingMetadata}
              className="bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating Course...' : 'Create Course & Continue'}</span>
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
