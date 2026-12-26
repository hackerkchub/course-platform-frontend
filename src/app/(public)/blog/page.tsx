import React, { Suspense } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';
import {
  getServerPublicBlogs,
  getServerPublicFeaturedBlogs,
  getServerPublicCategories,
  getServerPublicTags,
} from '@/lib/api/blog';
import { resolveBlogQuerySeo } from '@/lib/seo/listing-metadata';
import { BlogCard } from '@/components/blog/blog-card';
import { FeaturedBlog } from '@/components/blog/featured-blog';
import { BlogFilters } from '@/components/blog/blog-filters';
import { BlogGridSkeleton } from '@/components/blog/blog-skeletons';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { BookOpen, Sparkles, Newspaper } from 'lucide-react';

const siteUrl = getSiteUrl();

interface BlogPageProps {
  searchParams: Promise<{
    category?: string;
    tag?: string;
    search?: string;
    page?: string;
    sort?: 'newest' | 'oldest' | 'popular' | 'title';
  }>;
}

export async function generateMetadata({
  searchParams,
}: BlogPageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const parsedPage = Number(resolvedParams.page || 1);
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const limit = 9;

  const blogsRes = await getServerPublicBlogs({
    page,
    limit,
    category: resolvedParams.category,
    tag: resolvedParams.tag,
    search: resolvedParams.search,
    sort: resolvedParams.sort || 'newest',
  });

  const seo = resolveBlogQuerySeo({
    siteUrl,
    search: resolvedParams.search,
    category: resolvedParams.category,
    tag: resolvedParams.tag,
    sort: resolvedParams.sort,
    page: resolvedParams.page,
    blogsCount: blogsRes.blogs.length,
    totalPages: blogsRes.totalPages,
  });

  return {
    title: seo.title,
    description: seo.description,
    alternates: {
      canonical: seo.canonical,
    },
    robots: {
      index: seo.index,
      follow: seo.follow,
    },
    openGraph: {
      title: `${seo.title} | Vidyarthiwala`,
      description: seo.description,
      url: seo.canonical,
      siteName: 'Vidyarthiwala',
      type: 'website',
      images: [
        {
          url: `${siteUrl}/brand/vidyarthiwala-og.png`,
          width: 1200,
          height: 630,
          alt: 'Vidyarthiwala Blog & Engineering Insights',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${seo.title} | Vidyarthiwala`,
      description: seo.description,
      images: [`${siteUrl}/brand/vidyarthiwala-og.png`],
    },
  };
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const resolvedParams = await searchParams;

  const parsedPage = Number(resolvedParams.page || 1);
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const limit = 9;

  // Parallel fetch: blogs, featured blogs, categories, tags
  const [blogsRes, featuredBlogs, categories, tags] = await Promise.all([
    getServerPublicBlogs({
      page,
      limit,
      category: resolvedParams.category,
      tag: resolvedParams.tag,
      search: resolvedParams.search,
      sort: resolvedParams.sort || 'newest',
    }),
    getServerPublicFeaturedBlogs(),
    getServerPublicCategories(),
    getServerPublicTags(),
  ]);

  const blogs = blogsRes.blogs;
  const { total, totalPages } = blogsRes;

  // Determine top featured blog (show on page 1 only when no specific search/filter is active)
  const isFiltering = Boolean(resolvedParams.category || resolvedParams.tag || resolvedParams.search);
  const showFeaturedHero = page === 1 && !isFiltering && featuredBlogs.length > 0;
  const topFeaturedBlog = showFeaturedHero ? featuredBlogs[0] : null;

  // Filter out top featured blog from regular grid to prevent visual duplication on page 1
  const gridBlogs = topFeaturedBlog
    ? blogs.filter((b) => b.id !== topFeaturedBlog.id)
    : blogs;

  // Breadcrumbs JSON-LD schema
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: `${siteUrl}/blog`,
      },
    ],
  };

  return (
    <>
      {/* Schema.org Breadcrumbs */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />

      <main className="min-h-screen bg-slate-50/50 dark:bg-slate-950/40 pb-20">
        {/* Hero Header Section */}
        <section className="bg-gradient-to-b from-white via-slate-50 to-transparent dark:from-slate-900 dark:via-slate-950 dark:to-transparent border-b border-slate-200/60 dark:border-slate-800/60 pt-8 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Breadcrumb Navigation */}
            <div className="mb-6">
              <Breadcrumbs
                items={[
                  { label: 'Home', href: '/' },
                  { label: 'Blog' },
                ]}
              />
            </div>

            {/* Header Title */}
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-4">
                <Newspaper className="w-3.5 h-3.5" />
                <span>Vidyarthiwala Knowledge Base</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-4">
                Insights, Tutorials & Engineering Perspectives
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                Stay updated with the latest in modern cloud architecture, full stack web development, scalable software design, and expert career strategies.
              </p>
            </div>
          </div>
        </section>

        {/* Content Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          {/* Featured Hero (if eligible) */}
          {topFeaturedBlog && <FeaturedBlog blog={topFeaturedBlog} />}

          {/* Search & Category Filter Controls */}
          <BlogFilters
            categories={categories}
            tags={tags}
            initialSearch={resolvedParams.search || ''}
            initialCategory={resolvedParams.category || ''}
            initialTag={resolvedParams.tag || ''}
          />

          {/* Blog Grid or Empty State */}
          <Suspense fallback={<BlogGridSkeleton />}>
            {gridBlogs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {gridBlogs.map((blog, idx) => (
                  <BlogCard key={blog.id} blog={blog} priority={idx < 3} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No articles found"
                description={
                  isFiltering
                    ? "We couldn't find any articles matching your search or filters. Try adjusting your keywords or clearing selected filters."
                    : 'Check back soon for fresh technical articles and career guides from our mentors.'
                }
              />
            )}
          </Suspense>

          {/* Pagination Navigation */}
          {totalPages > 1 && (
            <div className="mt-12 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={total}
                pageSize={limit}
                onPageChange={(p) => {
                  if (typeof window !== 'undefined') {
                    const params = new URLSearchParams(window.location.search);
                    params.set('page', String(p));
                    window.location.href = `${window.location.pathname}?${params.toString()}`;
                  }
                }}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
