import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, BookOpen, CheckCircle } from 'lucide-react';

interface CourseCtaCardProps {
  categoryName?: string;
  className?: string;
}

export function CourseCtaCard({ categoryName, className }: CourseCtaCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600/10 via-blue-600/5 to-transparent p-6 border border-blue-600/20 ${className || ''}`}
    >
      <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 rounded-full bg-blue-600/10 blur-2xl pointer-events-none" />

      <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400 font-semibold text-xs tracking-wider uppercase">
        <Sparkles className="w-4 h-4" />
        <span>Accelerate Your Career</span>
      </div>

      <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
        Ready to master {categoryName || 'these in-demand skills'}?
      </h3>

      <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
        Join live interactive classes led by industry leaders, work on real production projects, and earn recognized credentials with Vidyarthiwala.
      </p>

      <div className="space-y-1.5 mb-5 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>Live 1:1 mentorship and code reviews</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>Hands-on portfolio-grade assignments</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Link
          href="/courses"
          className="inline-flex items-center justify-center font-medium rounded-lg h-9 px-4 text-xs gap-1.5 bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          <BookOpen className="w-3.5 h-3.5 mr-1" />
          Explore Courses
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center font-medium rounded-lg h-9 px-4 text-xs gap-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
        >
          Talk to Advisor
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Link>
      </div>
    </div>
  );
}
