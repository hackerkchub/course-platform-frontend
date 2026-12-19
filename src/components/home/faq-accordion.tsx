'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { HomepageFaqItem } from '@/types/homepage';

export interface HomeFaqItem {
  question: string;
  answer: string;
}

export const HOMEPAGE_FAQS: HomeFaqItem[] = [
  {
    question: 'Do I need programming experience to join?',
    answer:
      'No prior programming experience is required for our beginner-focused programs, such as Python Fundamentals and Web Development Basics. For intermediate or advanced tracks, we clearly outline prerequisites on the course page.',
  },
  {
    question: 'Which course should I start with?',
    answer:
      'If you are completely new to coding, start with Python & Problem Solving or Web Development Fundamentals. If you already know basics and want production engineering skills, our Full Stack Web Development (MERN) or Data Structures & Algorithms courses are ideal starting points.',
  },
  {
    question: 'Will I work on real projects?',
    answer:
      'Yes. Practical, project-based learning is the cornerstone of Vidyarthiwala. Depending on your program, you will complete hands-on coding exercises, mini-projects, full-stack web applications, API integrations, and industry-level capstone projects.',
  },
  {
    question: 'Will I get course materials?',
    answer:
      'Yes. Enrolled students receive full access to comprehensive learning resources, including structured lesson notes, code repositories, cheatsheets, practical assignments, and downloadable guides directly inside the platform.',
  },
  {
    question: 'Can I track my learning progress?',
    answer:
      'Yes. Vidyarthiwala features an integrated student dashboard where you can monitor completed lessons, track assignment submissions, review quiz scores, and track your real-time progress across every enrolled course.',
  },
  {
    question: 'How do live & self-paced cohorts work?',
    answer:
      'Each program publishes clear schedule details, live mentoring hours, and recorded session access so learners can follow structured weekly milestones or revisit lectures at their own pace.',
  },
  {
    question: 'Are verifiable certificates available?',
    answer:
      'Yes. Upon completing the required curriculum modules, assessments, and capstone projects in a program, you receive an official Vidyarthiwala Certificate of Completion with a verifiable credential ID.',
  },
];

export function FaqAccordion({
  faqs,
  maxItems = 7,
}: {
  faqs?: HomepageFaqItem[];
  maxItems?: number;
} = {}) {
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const items: HomeFaqItem[] =
    Array.isArray(faqs) && faqs.length > 0
      ? faqs
          .filter((f) => f.is_active !== false)
          .slice(0, maxItems)
          .map((f) => ({ question: f.question, answer: f.answer }))
      : HOMEPAGE_FAQS.slice(0, maxItems);

  const toggleIndex = (idx: number) => {
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="space-y-3">
      {items.map((faq, idx) => {
        const isOpen = openIndices.includes(idx);
        return (
          <div
            key={`${faq.question}-${idx}`}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors"
          >
            <button
              type="button"
              onClick={() => toggleIndex(idx)}
              aria-expanded={isOpen}
              className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 dark:text-white text-sm sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span>{faq.question}</span>
              {isOpen ? (
                <ChevronUp className="w-4 h-4 text-blue-600 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
            {isOpen && (
              <div className="px-5 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
