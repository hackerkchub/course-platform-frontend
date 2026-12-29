import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BlogAuthor, BlogInstructor } from '@/types/blog';
import { resolveAssetUrl } from '@/lib/api/config';
import { User, Award, ArrowUpRight } from 'lucide-react';

interface AuthorCardProps {
  author: BlogAuthor;
  instructor?: BlogInstructor | null;
  className?: string;
}

export function AuthorCard({ author, instructor, className }: AuthorCardProps) {
  const isInstructor = author.type === 'instructor' && instructor?.id;
  const authorName = instructor?.name || author.name || 'Editorial Team';
  const authorPhoto = resolveAssetUrl(instructor?.photo || author.avatar);
  const designation = instructor?.designation || (author.type === 'admin' ? 'Vidyarthiwala Editorial Team' : 'Expert Instructor');

  const content = (
    <div className="flex items-center gap-3">
      <div className="relative w-11 h-11 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center">
        {authorPhoto ? (
          <Image
            src={authorPhoto}
            alt={authorName}
            fill
            sizes="44px"
            className="object-cover"
          />
        ) : (
          <User className="w-5 h-5 text-slate-400" />
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
            {authorName}
          </span>
          {isInstructor && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
              <Award className="w-2.5 h-2.5" />
              Instructor
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {designation}
        </p>
      </div>
      {isInstructor && (
        <ArrowUpRight className="w-4 h-4 text-slate-400 ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </div>
  );

  if (isInstructor) {
    return (
      <Link
        href={`/instructors/${instructor.id}`}
        className={`group block p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-primary/50 transition-colors ${className || ''}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 ${className || ''}`}>
      {content}
    </div>
  );
}
