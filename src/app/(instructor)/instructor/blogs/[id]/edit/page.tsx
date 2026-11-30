'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BlogPost } from '@/types/blog';
import { fetchInstructorBlogById } from '@/lib/api/instructor-blogs';
import { BlogEditor } from '@/components/instructor/blog/blog-editor';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function EditInstructorBlogPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let isMounted = true;
    async function loadBlog() {
      try {
        setIsLoading(true);
        setError(null);
        const data = await fetchInstructorBlogById(id);
        if (isMounted) {
          setBlog(data);
        }
      } catch (err: any) {
        if (isMounted) {
          const status = err?.response?.status;
          if (status === 401) {
            router.push('/login?redirect=/instructor/blogs');
            return;
          }
          const message =
            err?.response?.data?.message ||
            (status === 404
              ? 'Article not found. It may have been removed or does not exist.'
              : status === 403
              ? 'You do not have permission to view or edit this article.'
              : 'Failed to load article details.');
          setError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadBlog();

    return () => {
      isMounted = false;
    };
  }, [id, router]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading article editor...</p>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="p-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-red-800 dark:text-red-200">
                Unable to Open Article
              </h2>
              <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                {error || 'The requested article could not be loaded.'}
              </p>
            </div>
          </div>
          <div className="pt-2">
            <Link
              href="/instructor/blogs"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to My Articles
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <BlogEditor initialBlog={blog} isEditMode={true} />;
}
