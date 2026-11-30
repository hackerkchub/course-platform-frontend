'use client';

import React from 'react';

interface ContentRendererProps {
  sanitizedHtml: string;
}

export function ContentRenderer({ sanitizedHtml }: ContentRendererProps) {
  return (
    <div
      className="prose prose-slate dark:prose-invert max-w-none 
        prose-headings:font-bold prose-headings:text-slate-900 dark:prose-headings:text-white
        prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:scroll-mt-24
        prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3 prose-h3:scroll-mt-24
        prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-relaxed prose-p:mb-5
        prose-a:text-primary prose-a:font-medium prose-a:underline hover:prose-a:text-primary/80
        prose-blockquote:border-l-4 prose-blockquote:border-primary prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-slate-600 dark:prose-blockquote:text-slate-400
        prose-code:bg-slate-100 dark:prose-code:bg-slate-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono prose-code:before:content-none prose-code:after:content-none
        prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:p-4 prose-pre:rounded-xl prose-pre:overflow-x-auto
        prose-ul:list-disc prose-ul:pl-6 prose-ul:mb-5
        prose-ol:list-decimal prose-ol:pl-6 prose-ol:mb-5
        prose-li:mb-2 prose-li:text-slate-700 dark:prose-li:text-slate-300
        prose-img:rounded-xl prose-img:shadow-sm prose-img:my-6 prose-img:w-full prose-img:object-cover
        prose-table:w-full prose-table:border-collapse prose-table:my-6
        prose-th:border prose-th:border-slate-300 dark:prose-th:border-slate-700 prose-th:p-2 prose-th:bg-slate-50 dark:prose-th:bg-slate-800 prose-th:text-left
        prose-td:border prose-td:border-slate-300 dark:prose-td:border-slate-700 prose-td:p-2
      "
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
