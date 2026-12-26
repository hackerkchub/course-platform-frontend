import { slugify } from '@/lib/utils';
import type {
  CourseLevel,
  CourseMode,
  CourseStatus,
  CreateCoursePayload,
  UpdateCoursePayload,
} from '@/types/admin-course';

export interface WizardStepMeta {
  id: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const CREATE_COURSE_STEPS: WizardStepMeta[] = [
  {
    id: 1,
    label: '1. Course Identity',
    shortLabel: 'Identity',
    description: 'Course code, title, URL slug, descriptions, and thumbnail.',
  },
  {
    id: 2,
    label: '2. Classification & Delivery',
    shortLabel: 'Classification',
    description: 'Category track, subcategory, instructor, level, mode, and duration.',
  },
  {
    id: 3,
    label: '3. Pricing & Terms',
    shortLabel: 'Pricing',
    description: 'Free/paid configuration, regular price, offer price, and GST.',
  },
  {
    id: 4,
    label: '4. Review & Create',
    shortLabel: 'Review',
    description: 'Verify all course details before creating the course draft.',
  },
];

export const EDIT_COURSE_STEPS: WizardStepMeta[] = [
  { id: 1, label: '1. Basic Info', shortLabel: 'Basic Info', description: 'Identity, descriptions, and media.' },
  { id: 2, label: '2. Classification', shortLabel: 'Classification', description: 'Category track and primary faculty.' },
  { id: 3, label: '3. Pricing & Content', shortLabel: 'Pricing & Content', description: 'Commercials, demo, WhatsApp, highlights, FAQs, and materials.' },
  { id: 4, label: '4. Curriculum', shortLabel: 'Curriculum', description: 'Course modules and lessons.' },
  { id: 5, label: '5. Batches', shortLabel: 'Batches', description: 'Scheduled cohorts and seats.' },
  { id: 6, label: '6. SEO & Publish', shortLabel: 'SEO & Publish', description: 'Search metadata and publication state.' },
];

export type NumericInputValue = number | '';

export interface CourseWizardValues {
  courseCode: string;
  courseName: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  selectedCategoryId: number | '';
  selectedSubcategoryId: number | '';
  selectedInstructorId: number | '';
  courseLevel: CourseLevel;
  language: string;
  mode: CourseMode;
  durationHours: NumericInputValue;
  durationDays: NumericInputValue;
  isFree: boolean;
  price: NumericInputValue;
  offerPrice: NumericInputValue;
  currency: string;
  taxInclusive: boolean;
  gstPercentage: NumericInputValue;
  refundPolicy: string;
  refundDays: NumericInputValue;
  demoEnabled?: boolean;
  demoTypeLive?: boolean;
  demoTypeRecorded?: boolean;
  waRoutingMode?: 'default' | 'custom' | 'disabled';
  waSelectedContactId?: number | null;
  seoTitle?: string;
  seoDescription?: string;
  status?: CourseStatus;
}

export type FieldErrorMap = Record<string, string>;

export interface StepValidationResult {
  isValid: boolean;
  errors: FieldErrorMap;
  firstErrorField: string | null;
  firstErrorMessage: string;
}

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function toCourseSlug(text: string): string {
  return slugify(text)
    .replace(/_/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export function clampStep(step: number, totalSteps: number): number {
  if (!Number.isFinite(step)) return 1;
  return Math.min(totalSteps, Math.max(1, Math.trunc(step)));
}

export function isValidOptionalMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return trimmed.length > 1;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseNumericInput(raw: string): NumericInputValue {
  if (raw === '' || raw === null || raw === undefined) return '';
  const n = Number(raw);
  return Number.isFinite(n) ? n : '';
}

function finalizeResult(errors: FieldErrorMap, orderedFields: string[]): StepValidationResult {
  const firstErrorField =
    orderedFields.find((key) => Boolean(errors[key])) || Object.keys(errors)[0] || null;
  const firstErrorMessage = firstErrorField ? errors[firstErrorField] : '';
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstErrorField,
    firstErrorMessage,
  };
}

function validateIdentityFields(values: CourseWizardValues): FieldErrorMap {
  const errors: FieldErrorMap = {};

  const code = values.courseCode.trim();
  if (!code) {
    errors.courseCode = 'Course code is required (e.g. FSWD-101).';
  } else if (code.length < 2) {
    errors.courseCode = 'Course code must be at least 2 characters.';
  } else if (code.length > 50) {
    errors.courseCode = 'Course code must not exceed 50 characters.';
  }

  const name = values.courseName.trim();
  if (!name) {
    errors.courseName = 'Course title is required.';
  } else if (name.length < 3) {
    errors.courseName = 'Course title must be at least 3 characters.';
  } else if (name.length > 255) {
    errors.courseName = 'Course title must not exceed 255 characters.';
  }

  const rawSlug = values.slug.trim();
  if (!rawSlug) {
    errors.slug = 'URL slug is required.';
  } else if (!SLUG_REGEX.test(rawSlug)) {
    errors.slug = 'URL slug may contain only lowercase letters, numbers, and hyphens.';
  }

  const shortDesc = values.shortDescription.trim();
  if (!shortDesc) {
    errors.shortDescription = 'Short description is required.';
  } else if (shortDesc.length > 500) {
    errors.shortDescription = 'Short description must not exceed 500 characters.';
  }

  const fullDesc = values.description.trim();
  if (!fullDesc) {
    errors.description = 'Full course description is required.';
  } else if (fullDesc.length < 10) {
    errors.description = 'Full description must be at least 10 characters.';
  }

  if (values.thumbnailUrl.trim() && !isValidOptionalMediaUrl(values.thumbnailUrl)) {
    errors.thumbnailUrl = 'Enter a valid http(s) URL or /relative/path for the thumbnail.';
  } else if (values.thumbnailUrl.trim().length > 500) {
    errors.thumbnailUrl = 'Thumbnail URL must not exceed 500 characters.';
  }

  return errors;
}

function validateDeliveryFields(
  values: CourseWizardValues,
  options: { includeSubcategory: boolean }
): FieldErrorMap {
  const errors: FieldErrorMap = {};

  if (options.includeSubcategory) {
    if (!values.selectedSubcategoryId || Number(values.selectedSubcategoryId) <= 0) {
      errors.selectedSubcategoryId = 'Please select a valid subcategory.';
    }
  }

  const lang = values.language.trim();
  if (!lang) {
    errors.language = 'Instruction language is required.';
  } else if (lang.length > 50) {
    errors.language = 'Language must not exceed 50 characters.';
  }

  const hasPositiveDays =
    values.durationDays !== '' &&
    values.durationDays !== null &&
    values.durationDays !== undefined &&
    Number.isFinite(Number(values.durationDays)) &&
    Math.trunc(Number(values.durationDays)) > 0;

  if (values.durationHours === '' || !Number.isFinite(Number(values.durationHours))) {
    if (!hasPositiveDays) {
      errors.durationHours = 'Duration (hours) is required unless duration (days) is specified.';
    }
  } else if (Number(values.durationHours) < 0) {
    errors.durationHours = 'Duration (hours) must be 0 or greater.';
  }

  if (values.durationDays !== '' && values.durationDays !== null && values.durationDays !== undefined) {
    const days = Number(values.durationDays);
    if (!Number.isFinite(days) || !Number.isInteger(days) || days < 0) {
      errors.durationDays = 'Duration (days) must be a whole number of 0 or greater.';
    }
  }

  return errors;
}

function validatePricingFields(values: CourseWizardValues): FieldErrorMap {
  const errors: FieldErrorMap = {};

  if (!values.isFree) {
    if (values.price === '' || !Number.isFinite(Number(values.price))) {
      errors.price = 'Regular price is required for paid courses.';
    } else if (Number(values.price) < 0) {
      errors.price = 'Regular price cannot be negative.';
    }

    if (values.offerPrice !== '' && values.offerPrice !== null && values.offerPrice !== undefined) {
      const offer = Number(values.offerPrice);
      const regular = Number(values.price || 0);
      if (!Number.isFinite(offer) || offer < 0) {
        errors.offerPrice = 'Offer price must be 0 or greater.';
      } else if (values.price !== '' && offer > regular) {
        errors.offerPrice = 'Offer price cannot exceed the regular price.';
      }
    }
  }

  if (values.gstPercentage !== '' && values.gstPercentage !== null && values.gstPercentage !== undefined) {
    const gst = Number(values.gstPercentage);
    if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
      errors.gstPercentage = 'GST percentage must be between 0 and 100.';
    }
  }

  if (values.refundDays !== '' && values.refundDays !== null && values.refundDays !== undefined) {
    const days = Number(values.refundDays);
    if (!Number.isFinite(days) || !Number.isInteger(days) || days < 0) {
      errors.refundDays = 'Refund window days must be 0 or greater.';
    }
  }

  return errors;
}

/**
 * Validate a single step in the Create Course 4-step wizard.
 */
export function validateCreateCourseStep(
  step: number,
  values: CourseWizardValues
): StepValidationResult {
  if (step === 1) {
    return finalizeResult(validateIdentityFields(values), [
      'courseCode',
      'courseName',
      'slug',
      'shortDescription',
      'description',
      'thumbnailUrl',
    ]);
  }

  if (step === 2) {
    return finalizeResult(validateDeliveryFields(values, { includeSubcategory: true }), [
      'selectedSubcategoryId',
      'language',
      'durationHours',
      'durationDays',
    ]);
  }

  if (step === 3) {
    return finalizeResult(validatePricingFields(values), [
      'price',
      'offerPrice',
      'gstPercentage',
      'refundDays',
    ]);
  }

  if (step === 4) {
    return validateAllCreateCourseSteps(values);
  }

  return finalizeResult({}, []);
}

export function validateAllCreateCourseSteps(values: CourseWizardValues): StepValidationResult {
  const combinedErrors: FieldErrorMap = {
    ...validateIdentityFields(values),
    ...validateDeliveryFields(values, { includeSubcategory: true }),
    ...validatePricingFields(values),
  };

  return finalizeResult(combinedErrors, [
    'courseCode',
    'courseName',
    'slug',
    'shortDescription',
    'description',
    'thumbnailUrl',
    'selectedSubcategoryId',
    'language',
    'durationHours',
    'durationDays',
    'price',
    'offerPrice',
    'gstPercentage',
    'refundDays',
  ]);
}

/**
 * Validate a single step in the Edit Course 6-step wizard.
 * Only validates fields visible on the active step so unmounted steps never block navigation.
 */
export function validateEditCourseStep(
  step: number,
  values: CourseWizardValues,
  options: { activeStep3Tab?: string } = {}
): StepValidationResult {
  if (step === 1) {
    const errors: FieldErrorMap = {
      ...validateIdentityFields(values),
      ...validateDeliveryFields(values, { includeSubcategory: false }),
    };
    return finalizeResult(errors, [
      'courseCode',
      'courseName',
      'slug',
      'shortDescription',
      'description',
      'language',
      'durationHours',
      'durationDays',
      'thumbnailUrl',
    ]);
  }

  if (step === 2) {
    const errors: FieldErrorMap = {};
    if (!values.selectedSubcategoryId || Number(values.selectedSubcategoryId) <= 0) {
      errors.selectedSubcategoryId = 'Subcategory is required.';
    }
    return finalizeResult(errors, ['selectedSubcategoryId']);
  }

  if (step === 3) {
    const errors: FieldErrorMap = {
      ...validatePricingFields(values),
    };

    if (options.activeStep3Tab === 'demo' && values.demoEnabled) {
      if (!values.demoTypeLive && !values.demoTypeRecorded) {
        errors.demoAllowedTypes = 'Select at least one allowed demo type (Live or Recorded).';
      }
    }

    if (options.activeStep3Tab === 'whatsapp' && values.waRoutingMode === 'custom') {
      if (!values.waSelectedContactId) {
        errors.waSelectedContactId = 'Please select a specific WhatsApp line for this course.';
      }
    }

    return finalizeResult(errors, [
      'price',
      'offerPrice',
      'gstPercentage',
      'refundDays',
      'demoAllowedTypes',
      'waSelectedContactId',
    ]);
  }

  if (step === 6) {
    const errors: FieldErrorMap = {};
    if (values.seoTitle && values.seoTitle.trim().length > 70) {
      errors.seoTitle = 'SEO Meta Title cannot exceed 70 characters.';
    }
    if (values.seoDescription && values.seoDescription.trim().length > 160) {
      errors.seoDescription = 'SEO Meta Description cannot exceed 160 characters.';
    }

    if (values.status === 'published') {
      const prereq = validateAllCreateCourseSteps(values);
      if (!prereq.isValid) {
        Object.assign(errors, prereq.errors);
      }
    }

    return finalizeResult(errors, [
      'seoTitle',
      'seoDescription',
      'courseCode',
      'courseName',
      'slug',
      'shortDescription',
      'description',
      'selectedSubcategoryId',
      'price',
      'offerPrice',
    ]);
  }

  return finalizeResult({}, []);
}

export function buildCreateCoursePayload(values: CourseWizardValues): CreateCoursePayload {
  const effectiveSlug = values.slug.trim() ? toCourseSlug(values.slug) : toCourseSlug(values.courseName);
  const price = values.isFree ? 0 : Number(values.price || 0);
  const offerPrice =
    values.isFree || values.offerPrice === '' || values.offerPrice === null || values.offerPrice === undefined
      ? null
      : Number(values.offerPrice);

  return {
    course_code: values.courseCode.trim().toUpperCase(),
    course_name: values.courseName.trim(),
    slug: effectiveSlug,
    short_description: values.shortDescription.trim(),
    description: values.description.trim(),
    subcategory_id: Number(values.selectedSubcategoryId),
    instructor_id: values.selectedInstructorId ? Number(values.selectedInstructorId) : null,
    course_level: values.courseLevel,
    language: values.language.trim() || 'English',
    mode: values.mode,
    duration_hours: Number(values.durationHours || 0),
    duration_days:
      values.durationDays === '' || values.durationDays === null || values.durationDays === undefined
        ? null
        : Number(values.durationDays),
    thumbnail_url: values.thumbnailUrl.trim() || null,
    price,
    offer_price: offerPrice,
    currency: values.currency.trim() || 'INR',
    tax_inclusive: Boolean(values.taxInclusive),
    gst_percentage:
      values.gstPercentage === '' || values.gstPercentage === null || values.gstPercentage === undefined
        ? 0
        : Number(values.gstPercentage),
    is_free: Boolean(values.isFree),
  };
}

export function buildStep1UpdatePayload(values: CourseWizardValues): UpdateCoursePayload {
  return {
    course_code: values.courseCode.trim().toUpperCase(),
    course_name: values.courseName.trim(),
    slug: values.slug.trim() ? toCourseSlug(values.slug) : undefined,
    short_description: values.shortDescription.trim(),
    description: values.description.trim(),
    course_level: values.courseLevel,
    language: values.language.trim() || 'English',
    mode: values.mode,
    duration_hours: Number(values.durationHours || 0),
    duration_days:
      values.durationDays === '' || values.durationDays === null || values.durationDays === undefined
        ? null
        : Number(values.durationDays),
    thumbnail_url: values.thumbnailUrl.trim() || null,
  };
}

export function buildStep2UpdatePayload(values: CourseWizardValues): UpdateCoursePayload {
  return {
    subcategory_id: Number(values.selectedSubcategoryId),
    instructor_id: values.selectedInstructorId ? Number(values.selectedInstructorId) : null,
  };
}

/**
 * Find the first Edit step (1..6) containing an error field.
 */
export function findStepForErrorField(field: string | null): number | null {
  if (!field) return null;
  if (
    ['courseCode', 'courseName', 'slug', 'shortDescription', 'description', 'language', 'durationHours', 'durationDays', 'thumbnailUrl'].includes(
      field
    )
  ) {
    return 1;
  }
  if (['selectedSubcategoryId', 'selectedInstructorId'].includes(field)) {
    return 2;
  }
  if (['price', 'offerPrice', 'gstPercentage', 'refundDays', 'demoAllowedTypes', 'waSelectedContactId'].includes(field)) {
    return 3;
  }
  if (['seoTitle', 'seoDescription'].includes(field)) {
    return 6;
  }
  return null;
}

export function focusFieldByName(fieldName: string | null): void {
  if (!fieldName || typeof document === 'undefined') return;
  const el = document.querySelector<HTMLElement>(`[data-field="${fieldName}"], [name="${fieldName}"]`);
  if (!el) return;
  if (typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (typeof el.focus === 'function') {
    el.focus({ preventScroll: true });
  }
}
