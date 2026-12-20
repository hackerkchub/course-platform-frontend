import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getSiteUrl, stripBrandTitleSuffix } from '@/lib/site-url';
import { getServerPublicBlogBySlug, getServerRelatedBlogs } from '@/lib/api/blog';
import { sanitizeBlogHtml } from '@/lib/sanitize';
import { ContentRenderer } from '@/components/blog/content-renderer';
import { TableOfContents } from '@/components/blog/table-of-contents';
import { SocialShare } from '@/components/blog/social-share';
import { AuthorCard } from '@/components/blog/author-card';
import { CourseCtaCard } from '@/components/blog/course-cta-card';
import { BlogCard } from '@/components/blog/blog-card';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Clock,
  ArrowLeft,
  Sparkles,
  BookOpen,
  Share2,
  Tag as TagIcon,
  Eye,
} from 'lucide-react';

const siteUrl = getSiteUrl();

interface BlogDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: BlogDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getServerPublicBlogBySlug(slug);

  if (!blog) {
    return {
      title: 'Article Not Found — Blog',
      robots: { index: false, follow: false },
    };
  }

  const cleanSeoTitle = stripBrandTitleSuffix(blog.seo?.title);
  const title = cleanSeoTitle || `${blog.title} — Blog`;
  const socialTitle = `${title} | Vidyarthiwala`;
  const description =
    blog.seo?.description ||
    blog.excerpt ||
    'Read insightful tutorials, systems engineering guides, and career advice from Vidyarthiwala.';
  const canonical = blog.seo?.canonical_url || `${siteUrl}/blog/${slug}`;
  const ogImage =
    blog.seo?.og_image_url || blog.featured_image || `${siteUrl}/brand/vidyarthiwala-og.png`;

  return {
    title,
    description,
    keywords: blog.seo?.keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      siteName: 'Vidyarthiwala',
      type: 'article',
      publishedTime: blog.published_at || undefined,
      modifiedTime: blog.updated_at || undefined,
      authors: [blog.instructor?.name || blog.author?.name || 'Vidyarthiwala Editorial'],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: blog.featured_image_alt || blog.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  };
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  const blog = await getServerPublicBlogBySlug(slug);

  if (!blog) {
    notFound();
  }

  // Fetch related articles concurrently
  const relatedBlogs = await getServerRelatedBlogs(slug);

  // Securely sanitize content & extract headings for Table of Contents
  const { sanitizedHtml, headings } = sanitizeBlogHtml(blog.content);

  const formattedPublishedDate = blog.published_at
    ? new Date(blog.published_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const formattedUpdatedDate = blog.updated_at
    ? new Date(blog.updated_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const showUpdatedDate =
    formattedUpdatedDate && formattedUpdatedDate !== formattedPublishedDate;

  const authorName = blog.instructor?.name || blog.author?.name || 'Vidyarthiwala Editorial';

  // Schema.org BlogPosting Structured Data
  const blogPostingSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${siteUrl}/blog/${blog.slug}`,
    },
    headline: blog.title,
    description: blog.excerpt || blog.title,
    image: blog.featured_image ? [blog.featured_image] : undefined,
    datePublished: blog.published_at || blog.created_at,
    dateModified: blog.updated_at || blog.published_at || blog.created_at,
    author: {
      '@type': 'Person',
      name: authorName,
      url: blog.instructor?.id ? `${siteUrl}/instructors/${blog.instructor.id}` : undefined,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Vidyarthiwala',
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/brand/vidyarthiwala-mark.png`,
      },
    },
    keywords: blog.seo?.keywords,
  };

  // Breadcrumb Schema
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
      ...(blog.category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: blog.category.name,
              item: `${siteUrl}/blog?category=${blog.category.slug}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: blog.title,
              item: `${siteUrl}/blog/${blog.slug}`,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 3,
              name: blog.title,
              item: `${siteUrl}/blog/${blog.slug}`,
            },
          ]),
    ],
  };

  return (
    <>
      {/* Schema.org BlogPosting & Breadcrumb Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />

      <article className="min-h-screen bg-white dark:bg-slate-950 pb-20">
        {/* Header Hero Area */}
        <header className="bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200/60 dark:border-slate-800/60 pt-6 pb-10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            {/* Top Navigation & Breadcrumbs */}
            <div className="flex items-center justify-between gap-4 mb-6">
              <Breadcrumbs
                items={[
                  { label: 'Home', href: '/' },
                  { label: 'Blog', href: '/blog' },
                  ...(blog.category
                    ? [{ label: blog.category.name, href: `/blog?category=${blog.category.slug}` }]
                    : []),
                  { label: blog.title },
                ]}
              />
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs h-8 px-3 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                All Articles
              </Link>
            </div>

            {/* Category Badge */}
            {blog.category && (
              <div className="mb-4">
                <Link href={`/blog?category=${blog.category.slug}`}>
                  <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold hover:bg-slate-200 transition-colors">
                    {blog.category.name}
                  </Badge>
                </Link>
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-4">
              {blog.title}
            </h1>

            {/* Excerpt */}
            {blog.excerpt && (
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-6 font-normal">
                {blog.excerpt}
              </p>
            )}

            {/* Metadata Bar: Author, Dates, Reading Time, View Count, Social Share */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-white">
                  By {authorName}
                </span>
                {formattedPublishedDate && (
                  <>
                    <span>•</span>
                    <time dateTime={blog.published_at || undefined} className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formattedPublishedDate}
                    </time>
                  </>
                )}
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {blog.reading_time_minutes} min read
                </span>
                {blog.view_count > 0 && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Eye className="w-3.5 h-3.5" />
                      {blog.view_count.toLocaleString()} views
                    </span>
                  </>
                )}
                {showUpdatedDate && (
                  <span className="italic text-[11px] text-slate-400">
                    (Updated {formattedUpdatedDate})
                  </span>
                )}
              </div>

              {/* Social Share Header */}
              <SocialShare slug={blog.slug} title={blog.title} />
            </div>
          </div>
        </header>

        {/* Featured Cover Image */}
        {blog.featured_image && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 my-8">
            <div className="relative aspect-[16/9] w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-100 dark:bg-slate-900">
              <Image
                src={blog.featured_image}
                alt={blog.featured_image_alt || blog.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Article Body & Sidebar Grid */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content Column */}
            <main className="lg:col-span-8 min-w-0">
              {/* Sanitized Article HTML */}
              <ContentRenderer sanitizedHtml={sanitizedHtml} />

              {/* Tags Section */}
              {blog.tags && blog.tags.length > 0 && (
                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mr-1">
                      <TagIcon className="w-3.5 h-3.5 text-primary" />
                      Tags:
                    </span>
                    {blog.tags.map((t) => (
                      <Link
                        key={t.id}
                        href={`/blog?tag=${t.slug}`}
                        className="text-xs font-medium px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        #{t.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom Social Share */}
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Did you find this article valuable?
                </span>
                <SocialShare slug={blog.slug} title={blog.title} />
              </div>

              {/* Author Bio Box */}
              <div className="mt-10">
                <AuthorCard
                  author={blog.author}
                  instructor={blog.instructor}
                />
              </div>

              {/* Course CTA on Mobile/Tablet */}
              <div className="block lg:hidden mt-10">
                <CourseCtaCard categoryName={blog.category?.name} />
              </div>
            </main>

            {/* Sidebar Column */}
            <aside className="hidden lg:block lg:col-span-4 space-y-6">
              <div className="sticky top-24 space-y-6">
                {/* Table of Contents */}
                {headings.length > 0 && (
                  <TableOfContents headings={headings} />
                )}

                {/* Author Card Sidebar */}
                <AuthorCard
                  author={blog.author}
                  instructor={blog.instructor}
                />

                {/* Relevant Course CTA */}
                <CourseCtaCard categoryName={blog.category?.name} />
              </div>
            </aside>
          </div>
        </div>

        {/* Related Articles Section */}
        {relatedBlogs.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-20 pt-12 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Related Articles
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Continue exploring topics related to this article
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Explore all
                <BookOpen className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedBlogs.map((related) => (
                <BlogCard key={related.id} blog={related} />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
