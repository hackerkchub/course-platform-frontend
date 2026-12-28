'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import apiClient from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { getErrorMessage } from '@/lib/utils';
import {
  AlertCircle,
  MessageCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';

const INQUIRY_CATEGORIES = [
  'General Inquiry',
  'Course Information',
  'Admissions',
  'Enrollment Support',
  'Technical Support',
  'Other',
] as const;

const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .max(191, 'Email cannot exceed 191 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .min(7, 'Phone number must be at least 7 digits')
    .max(20, 'Phone cannot exceed 20 characters')
    .regex(/^[0-9+\s\-()]+$/, 'Invalid phone number format (only digits, +, -, and spaces allowed)'),
  category: z.enum(INQUIRY_CATEGORIES, {
    message: 'Please select an inquiry category',
  }),
  courseOfInterest: z.string().trim().max(150).optional(),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(150, 'Subject cannot exceed 150 characters'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(1000, 'Message cannot exceed 1000 characters'),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

function ContactFormInner({ waUrl }: { waUrl: string | null }) {
  const searchParams = useSearchParams();
  const courseParam = searchParams.get('course') || '';

  const [submissionResult, setSubmissionResult] = useState<{
    success: boolean;
    message: string;
    referenceId?: number;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      category: courseParam ? 'Course Information' : 'General Inquiry',
      courseOfInterest: courseParam,
      subject: courseParam ? `Inquiry regarding ${courseParam}` : '',
    },
  });

  useEffect(() => {
    if (courseParam) {
      setValue('category', 'Course Information');
      setValue('courseOfInterest', courseParam);
      setValue('subject', `Inquiry regarding ${courseParam}`);
    }
  }, [courseParam, setValue]);

  const onSubmit = async (data: ContactFormData) => {
    setServerError(null);
    setSubmissionResult(null);

    const payload = {
      name: data.name,
      email: data.email,
      phone: data.phone.trim(),
      subject: `[${data.category}] ${data.subject}`,
      message: data.courseOfInterest
        ? `Course of Interest: ${data.courseOfInterest}\n\n${data.message}`
        : data.message,
    };

    try {
      const response = await apiClient.post<{
        success: boolean;
        message: string;
        reference_id?: number;
      }>(API_ENDPOINTS.contact.submit, payload);

      if (response.data?.success) {
        setSubmissionResult({
          success: true,
          message:
            response.data.message ||
            'Thank you for reaching out! Our team has received your message and will get back to you shortly.',
          referenceId: response.data.reference_id,
        });
        reset({
          name: '',
          email: '',
          phone: '',
          category: 'General Inquiry',
          courseOfInterest: '',
          subject: '',
          message: '',
        });
      } else {
        setServerError(response.data?.message || 'Failed to submit inquiry. Please try again.');
      }
    } catch (err: unknown) {
      setServerError(
        getErrorMessage(err, 'Failed to submit inquiry. Please check your details and try again.')
      );
    }
  };

  return (
    <>
      {submissionResult?.success && (
        <div className="mb-6 p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-start gap-3 text-xs sm:text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-1.5 flex-1">
            <p className="font-bold text-base">Inquiry Submitted Successfully</p>
            <p className="leading-relaxed">{submissionResult.message}</p>
            {submissionResult.referenceId && (
              <p className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Inquiry Reference ID: #{submissionResult.referenceId}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSubmissionResult(null)}
              className="mt-2 text-xs border-emerald-300 dark:border-emerald-700"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              <span>Send Another Message</span>
            </Button>
          </div>
        </div>
      )}

      {serverError && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 flex items-start gap-3 text-xs sm:text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <p className="font-bold">Submission Failed</p>
            <p className="leading-relaxed">{serverError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="contact-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <Input
              id="contact-name"
              {...register('name')}
              placeholder="e.g. Rahul Sharma"
              error={errors.name?.message}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <Input
              id="contact-email"
              type="email"
              {...register('email')}
              placeholder="e.g. rahul@example.com"
              error={errors.email?.message}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="contact-phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <Input
              id="contact-phone"
              type="tel"
              {...register('phone')}
              placeholder="e.g. +91 98765 43210 or 9876543210"
              error={errors.phone?.message}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-category" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Inquiry Category <span className="text-rose-500">*</span>
            </label>
            <select
              id="contact-category"
              {...register('category')}
              className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {INQUIRY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="text-xs text-rose-500 font-medium">{errors.category.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="contact-course" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Course of Interest <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <Input
              id="contact-course"
              {...register('courseOfInterest')}
              placeholder="e.g. Full Stack Web Development"
              error={errors.courseOfInterest?.message}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-subject" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subject <span className="text-rose-500">*</span>
            </label>
            <Input
              id="contact-subject"
              {...register('subject')}
              placeholder="e.g. Cohort Prerequisites & Batch Timings"
              error={errors.subject?.message}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-message" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Message / Question <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="contact-message"
            {...register('message')}
            rows={5}
            placeholder="Please describe your background, learning goals, or questions in detail..."
            className="w-full px-3.5 py-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          {errors.message && (
            <p className="text-xs text-rose-500 font-medium">{errors.message.message}</p>
          )}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="w-full sm:w-auto font-bold px-8 gap-2 min-h-[44px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Inquiry...</span>
              </>
            ) : (
              <span>Submit Inquiry</span>
            )}
          </Button>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto gap-2 border-emerald-500/40 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40 font-semibold min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Inquire via WhatsApp</span>
              </Button>
            </a>
          )}
        </div>
      </form>
    </>
  );
}

export function ContactFormCard({ waUrl }: { waUrl: string | null }) {
  return (
    <Suspense
      fallback={
        <div className="py-12 flex items-center justify-center text-sm text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Loading inquiry form...</span>
        </div>
      }
    >
      <ContactFormInner waUrl={waUrl} />
    </Suspense>
  );
}
