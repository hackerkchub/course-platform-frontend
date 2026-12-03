'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Edit3,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDateKolkata, getErrorMessage } from '@/lib/utils';
import {
  fetchCourseReviews,
  fetchMyReviews,
  submitCourseReview,
  updateStudentReview,
} from '@/lib/api/student';
import type { CourseReview, StudentReviewItem } from '@/types/student';

interface CourseReviewsSectionProps {
  courseId: number;
  courseSlug: string;
  isEnrolled: boolean;
  initialSummary?: {
    average_rating?: number;
    review_count?: number;
    total_reviews?: number;
  };
}

type SortOption = 'newest' | 'rating_high' | 'rating_low';

export function CourseReviewsSection({
  courseId,
  courseSlug,
  isEnrolled,
  initialSummary,
}: CourseReviewsSectionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState<number>(1);
  const [sort, setSort] = useState<SortOption>('newest');
  const [isEditingExisting, setIsEditingExisting] = useState<boolean>(false);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [title, setTitle] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const {
    data: reviewsData,
    isLoading: isLoadingReviews,
    isError: isReviewsError,
    refetch: refetchReviews,
  } = useQuery({
    queryKey: ['course-reviews', courseId, { page, sort }],
    queryFn: () => fetchCourseReviews(courseId, { page, limit: 6, sort }),
    staleTime: 30_000,
  });

  const { data: myReviews } = useQuery<StudentReviewItem[]>({
    queryKey: ['me', 'reviews', user?.id],
    queryFn: fetchMyReviews,
    enabled: Boolean(user?.id),
    staleTime: 30_000,
  });

  const myCourseReview = useMemo(
    () => (myReviews || []).find((r) => Number(r.course_id) === Number(courseId)) || null,
    [myReviews, courseId]
  );

  const summary = reviewsData?.summary || {
    average_rating: Number(initialSummary?.average_rating || 0),
    total_reviews: Number(initialSummary?.total_reviews ?? initialSummary?.review_count ?? 0),
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  };

  const totalReviews = Number(summary.total_reviews || 0);
  const averageRating = totalReviews > 0 ? Number(summary.average_rating || 0) : 0;
  const breakdown = summary.breakdown || summary.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  const reviews: CourseReview[] = reviewsData?.reviews || [];
  const totalPages = Math.max(
    1,
    Number(reviewsData?.pagination?.total_pages ?? reviewsData?.pagination?.totalPages ?? 1)
  );

  const submitMutation = useMutation({
    mutationFn: () =>
      submitCourseReview(courseId, {
        rating,
        title: title.trim() || undefined,
        text: text.trim() || undefined,
      }),
    onSuccess: () => {
      setFormError(null);
      setTitle('');
      setText('');
      toast({
        type: 'success',
        title: 'Review Submitted',
        message: 'Thank you! Your review has been queued for staff moderation.',
      });
      queryClient.invalidateQueries({ queryKey: ['me', 'reviews'] });
      queryClient.invalidateQueries({ queryKey: ['course-reviews', courseId] });
    },
    onError: (err) => {
      const msg = getErrorMessage(err, 'Unable to submit review.');
      setFormError(msg);
      toast({
        type: 'error',
        title: 'Review Submission Failed',
        message: msg,
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (reviewId: number) =>
      updateStudentReview(reviewId, {
        rating,
        title: title.trim() || undefined,
        text: text.trim() || undefined,
      }),
    onSuccess: () => {
      setFormError(null);
      setIsEditingExisting(false);
      toast({
        type: 'success',
        title: 'Review Updated',
        message: 'Your updated review is awaiting re-approval.',
      });
      queryClient.invalidateQueries({ queryKey: ['me', 'reviews'] });
      queryClient.invalidateQueries({ queryKey: ['course-reviews', courseId] });
    },
    onError: (err) => {
      const msg = getErrorMessage(err, 'Unable to update review.');
      setFormError(msg);
      toast({
        type: 'error',
        title: 'Review Update Failed',
        message: msg,
      });
    },
  });

  const startEditMyReview = () => {
    if (!myCourseReview) return;
    setRating(Math.max(1, Math.min(5, Number(myCourseReview.rating || 5))));
    setTitle(myCourseReview.title || '');
    setText(myCourseReview.text || '');
    setFormError(null);
    setIsEditingExisting(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitMutation.isPending || updateMutation.isPending) return;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setFormError('Please select a rating between 1 and 5 stars.');
      return;
    }

    setFormError(null);
    if (myCourseReview && isEditingExisting) {
      updateMutation.mutate(myCourseReview.id);
    } else if (!myCourseReview) {
      submitMutation.mutate();
    }
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSort(nextSort);
    setPage(1);
  };

  const isMutating = submitMutation.isPending || updateMutation.isPending;

  return (
    <section id="reviews" className="space-y-6 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Student Ratings &amp; Reviews
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="course-reviews-sort" className="text-xs font-medium text-slate-500">
            Sort by:
          </label>
          <select
            id="course-reviews-sort"
            value={sort}
            onChange={(e) => handleSortChange(e.target.value as SortOption)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="newest">Newest First</option>
            <option value="rating_high">Highest Rated</option>
            <option value="rating_low">Lowest Rated</option>
          </select>
        </div>
      </div>

      {/* Rating Summary + Star Breakdown */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left md:border-r md:border-slate-100 md:dark:border-slate-800 md:pr-6">
              <div className="text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
              </div>
              <div className="flex items-center gap-1 my-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      totalReviews > 0 && Math.round(averageRating) >= star
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {totalReviews > 0
                  ? `Based on ${totalReviews} verified ${totalReviews === 1 ? 'review' : 'reviews'}`
                  : 'No published reviews yet'}
              </p>
            </div>

            <div className="md:col-span-8 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(breakdown[star] || 0);
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-10 font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      {star}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-14 text-right text-slate-500 dark:text-slate-400 tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Review Submission / My Review Status Panel */}
      <Card className="border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
        <CardContent className="p-5 sm:p-6">
          {!user ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Share Your Course Experience
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Sign in as an enrolled student to submit a verified rating and review.
                </p>
              </div>
              <Link href={`/login?returnUrl=${encodeURIComponent(`/courses/${courseSlug}#reviews`)}`}>
                <Button variant="primary" size="sm" className="font-semibold">
                  Sign In to Review
                </Button>
              </Link>
            </div>
          ) : !isEnrolled ? (
            <div className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  Verified Student Reviews Only
                </p>
                <p className="mt-0.5">
                  Enroll in this course to rate the curriculum and share feedback with upcoming learners.
                </p>
              </div>
            </div>
          ) : myCourseReview && !isEditingExisting ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Your Review
                  </span>
                  {myCourseReview.moderation_status === 'approved' ? (
                    <Badge variant="success" className="gap-1 text-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      Approved &amp; Published
                    </Badge>
                  ) : myCourseReview.moderation_status === 'rejected' ? (
                    <Badge variant="destructive" className="gap-1 text-xs">
                      <AlertCircle className="w-3 h-3" />
                      Rejected
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="gap-1 text-xs">
                      <Clock className="w-3 h-3" />
                      Pending Moderation
                    </Badge>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={startEditMyReview}
                  className="gap-1.5 text-xs font-semibold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Review
                </Button>
              </div>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      myCourseReview.rating >= star
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 ml-1">
                  {myCourseReview.rating} / 5
                </span>
              </div>

              {myCourseReview.title && (
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {myCourseReview.title}
                </p>
              )}
              {myCourseReview.text && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {myCourseReview.text}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isEditingExisting ? 'Update Your Review' : 'Write a Verified Student Review'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Submissions are reviewed by our moderation team before publishing.
                  </p>
                </div>
                {isEditingExisting && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsEditingExisting(false);
                      setFormError(null);
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Rating
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                        className="p-0.5 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            active ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 ml-2">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="review-title-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Review Title (Optional)
                  </label>
                  <Input
                    id="review-title-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={150}
                    placeholder="Summarize your learning experience"
                  />
                </div>

                <div>
                  <label htmlFor="review-body-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Review (Optional)
                  </label>
                  <textarea
                    id="review-body-input"
                    rows={3}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={2000}
                    placeholder="Share how the curriculum, instructor, and hands-on projects helped you..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isMutating}
                  disabled={isMutating}
                  className="gap-1.5 font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isEditingExisting ? 'Update Review' : 'Submit Review'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Public Reviews Feed */}
      {isLoadingReviews ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : isReviewsError ? (
        <div className="p-6 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/30 flex items-center justify-between gap-4">
          <span className="text-xs text-rose-700 dark:text-rose-300">
            Could not load student reviews right now.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => refetchReviews()}>
            Retry
          </Button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No approved student reviews yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enrolled learners&apos; moderated feedback will appear here once published.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const reviewerName = review.user_name || 'Learner';
            const avatar = review.avatar_url || review.user_avatar;
            return (
              <Card
                key={review.id}
                className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatar}
                          alt={reviewerName}
                          className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-sm shrink-0">
                          {reviewerName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-sm font-bold text-slate-900 dark:text-white break-words [overflow-wrap:anywhere] max-w-full">
                            {reviewerName}
                          </span>
                          {review.is_verified_enrollment === true && (
                            <Badge variant="success" className="text-[11px] gap-1 font-semibold shrink-0">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified Learner
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">
                          {formatDateKolkata(review.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            review.rating >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {review.title && (
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {review.title}
                    </h4>
                  )}

                  {review.text && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {review.text}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="gap-1 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-xs font-medium text-slate-500">
                Page {page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="gap-1 text-xs"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
