'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { getErrorMessage } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/components/ui/toast';

interface WishlistContextValue {
  wishlistedIds: Set<number>;
  isLoading: boolean;
  isLoaded: boolean;
  isWishlisted: (courseId: number, initialHint?: boolean) => boolean;
  isToggling: (courseId: number) => boolean;
  toggleWishlist: (
    courseId: number,
    courseSlug?: string,
    initialHint?: boolean
  ) => Promise<boolean | null>;
  syncWishlistItem: (courseId: number, wishlisted: boolean) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

async function fetchAllWishlistedCourseIds(): Promise<number[]> {
  const firstRes = await apiClient.get(API_ENDPOINTS.wishlist.myList, {
    params: { page: 1, limit: 100 },
  });
  const firstEnvelope = firstRes.data ?? {};
  const firstPayload = firstEnvelope.data ?? firstEnvelope;
  const firstPagination = firstEnvelope.pagination ?? firstPayload?.pagination ?? {};
  const firstCourses = Array.isArray(firstPayload)
    ? firstPayload
    : Array.isArray(firstPayload?.courses)
      ? firstPayload.courses
      : [];

  const ids = new Set<number>(
    firstCourses
      .map((item: { id?: number | string }) => Number(item?.id))
      .filter((id: number) => Number.isInteger(id) && id > 0)
  );

  const totalPages = Math.max(
    1,
    Number(
      firstPagination.total_pages ??
        firstPagination.totalPages ??
        firstPayload?.totalPages ??
        firstPayload?.total_pages ??
        1
    )
  );

  if (totalPages > 1) {
    const pageRequests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      pageRequests.push(
        apiClient.get(API_ENDPOINTS.wishlist.myList, {
          params: { page, limit: 100 },
        })
      );
    }
    const restResponses = await Promise.all(pageRequests);
    for (const res of restResponses) {
      const payload = res.data?.data ?? res.data ?? {};
      const courses = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.courses)
          ? payload.courses
          : [];
      for (const item of courses) {
        const id = Number(item?.id);
        if (Number.isInteger(id) && id > 0) {
          ids.add(id);
        }
      }
    }
  }

  return Array.from(ids);
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const inFlightRef = useRef<Set<number>>(new Set());
  const knownHintsRef = useRef<Map<number, boolean>>(new Map());
  const [optimisticOverrides, setOptimisticOverrides] = useState<Map<number, boolean>>(new Map());
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());

  const queryKey = useMemo(
    () => ['me', 'wishlist-ids', user?.id ?? 'guest'] as const,
    [user?.id]
  );

  const { data, isLoading, isSuccess } = useQuery<number[]>({
    queryKey,
    queryFn: fetchAllWishlistedCourseIds,
    enabled: Boolean(user?.id),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!user?.id) {
      queryClient.removeQueries({ queryKey: ['me', 'wishlist-ids'] });
      inFlightRef.current.clear();
      knownHintsRef.current.clear();
      setOptimisticOverrides(new Map());
      setTogglingIds(new Set());
    }
  }, [user?.id, queryClient]);

  useEffect(() => {
    if (isSuccess && optimisticOverrides.size > 0 && inFlightRef.current.size === 0) {
      setOptimisticOverrides(new Map());
    }
  }, [isSuccess, data, optimisticOverrides.size]);

  const wishlistedIds = useMemo(() => new Set<number>(data || []), [data]);

  const isWishlisted = useCallback(
    (courseId: number, initialHint = false): boolean => {
      if (!user?.id) return false;
      if (optimisticOverrides.has(courseId)) {
        return Boolean(optimisticOverrides.get(courseId));
      }
      if (isSuccess && data !== undefined) {
        return wishlistedIds.has(courseId);
      }
      knownHintsRef.current.set(courseId, Boolean(initialHint));
      return Boolean(initialHint);
    },
    [user?.id, optimisticOverrides, isSuccess, data, wishlistedIds]
  );

  const isToggling = useCallback(
    (courseId: number) => togglingIds.has(courseId),
    [togglingIds]
  );

  const syncWishlistItem = useCallback(
    (courseId: number, wishlisted: boolean) => {
      if (!user?.id) return;
      knownHintsRef.current.set(courseId, wishlisted);
      setOptimisticOverrides((prev) => {
        const next = new Map(prev);
        next.set(courseId, wishlisted);
        return next;
      });
      queryClient.setQueryData<number[]>(queryKey, (prev) => {
        if (prev === undefined) return prev;
        const next = new Set<number>(prev);
        if (wishlisted) {
          next.add(courseId);
        } else {
          next.delete(courseId);
        }
        return Array.from(next);
      });
    },
    [user?.id, queryClient, queryKey]
  );

  const toggleWishlist = useCallback(
    async (
      courseId: number,
      courseSlug?: string,
      initialHint?: boolean
    ): Promise<boolean | null> => {
      if (!user?.id) {
        const returnUrl =
          courseSlug
            ? `/courses/${courseSlug}`
            : typeof window !== 'undefined'
              ? window.location.pathname + window.location.search
              : '/courses';
        if (typeof window !== 'undefined') {
          window.location.href = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
        }
        return null;
      }

      if (inFlightRef.current.has(courseId)) {
        return null;
      }

      inFlightRef.current.add(courseId);
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.add(courseId);
        return next;
      });

      const previousIds = queryClient.getQueryData<number[]>(queryKey);
      const currentlyWishlisted = optimisticOverrides.has(courseId)
        ? Boolean(optimisticOverrides.get(courseId))
        : previousIds !== undefined
          ? previousIds.includes(courseId)
          : isSuccess
            ? wishlistedIds.has(courseId)
            : Boolean(initialHint ?? knownHintsRef.current.get(courseId) ?? false);
      const targetState = !currentlyWishlisted;

      syncWishlistItem(courseId, targetState);

      try {
        if (targetState) {
          await apiClient.post(API_ENDPOINTS.wishlist.add(courseId));
          toast({
            type: 'success',
            title: 'Saved to Wishlist',
            message: 'Course added to your saved favorites.',
          });
        } else {
          await apiClient.delete(API_ENDPOINTS.wishlist.remove(courseId));
          toast({
            type: 'info',
            title: 'Removed from Wishlist',
            message: 'Course removed from your saved favorites.',
          });
        }

        queryClient.invalidateQueries({ queryKey: ['student', 'wishlist'] });
        await queryClient.invalidateQueries({ queryKey });
        return targetState;
      } catch (err) {
        if (previousIds !== undefined) {
          queryClient.setQueryData<number[]>(queryKey, previousIds);
        }
        knownHintsRef.current.set(courseId, currentlyWishlisted);
        setOptimisticOverrides((prev) => {
          const next = new Map(prev);
          next.set(courseId, currentlyWishlisted);
          return next;
        });
        toast({
          type: 'error',
          title: 'Wishlist update failed',
          message: getErrorMessage(err, 'Unable to update wishlist. Please try again.'),
        });
        return null;
      } finally {
        inFlightRef.current.delete(courseId);
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(courseId);
          return next;
        });
      }
    },
    [
      user?.id,
      queryClient,
      queryKey,
      optimisticOverrides,
      isSuccess,
      wishlistedIds,
      syncWishlistItem,
      toast,
    ]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistedIds,
      isLoading,
      isLoaded: isSuccess,
      isWishlisted,
      isToggling,
      toggleWishlist,
      syncWishlistItem,
    }),
    [wishlistedIds, isLoading, isSuccess, isWishlisted, isToggling, toggleWishlist, syncWishlistItem]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
