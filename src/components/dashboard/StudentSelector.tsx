'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  User,
  Mail,
  Phone,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { adminEnrollmentsApi } from '@/lib/api/admin-enrollments';
import { getErrorMessage } from '@/lib/utils';
import type { AdminStudentSearchItem } from '@/types/admin-enrollment';

export interface StudentSelectorProps {
  selectedStudent: AdminStudentSearchItem | null;
  onSelect: (student: AdminStudentSearchItem | null) => void;
  courseId?: number | '';
}

export function StudentSelector({
  selectedStudent,
  onSelect,
  courseId,
}: StudentSelectorProps) {
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [students, setStudents] = useState<AdminStudentSearchItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string>('');

  // Debounce server-side query by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStudents = useCallback(async () => {
    if (selectedStudent) return;
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await adminEnrollmentsApi.searchStudents({
        search: debouncedSearch || undefined,
        page,
        limit: 8,
        course_id: courseId ? Number(courseId) : undefined,
      });
      setStudents(res.students);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setFetchError(getErrorMessage(err, 'Failed to search students'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedStudent, debouncedSearch, page, courseId]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  if (selectedStudent) {
    const displayName = selectedStudent.name?.trim() || 'Unnamed Student';
    const isBlocked = selectedStudent.status !== 'active';

    return (
      <div className="rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/60 dark:bg-teal-950/30 p-3.5 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                  {displayName}
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  User ID: {selectedStudent.id}
                </span>
                {isBlocked && <Badge variant="destructive">BLOCKED</Badge>}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1 min-w-0 truncate">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{selectedStudent.email || 'No email on file'}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 shrink-0" />
                  <span>{selectedStudent.phone || 'No mobile on file'}</span>
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Existing Enrollments: <strong>{selectedStudent.enrollment_count}</strong>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelect(null)}
            className="text-xs h-7 px-2 shrink-0 gap-1"
          >
            <X className="w-3 h-3" />
            Change
          </Button>
        </div>

        {selectedStudent.is_enrolled_in_course && (
          <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>This student is already enrolled in the selected course.</span>
          </div>
        )}
        {isBlocked && (
          <div className="flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Blocked student accounts cannot receive new enrollments.</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/50 p-3">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search student by name, email, mobile, or user ID..."
          aria-label="Search student"
          className="w-full h-9 pl-9 pr-8 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput('')}
            aria-label="Clear student search"
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {fetchError && (
        <div className="text-xs text-rose-600 dark:text-rose-400 px-1">{fetchError}</div>
      )}

      <div className="max-h-52 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        {isLoading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
            <span>Searching registered students...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="py-6 px-3 text-center text-xs text-slate-500">
            <User className="w-5 h-5 mx-auto mb-1 text-slate-400" />
            No registered students found matching &ldquo;{debouncedSearch || 'criteria'}&rdquo;.
          </div>
        ) : (
          students.map((student) => {
            const displayName = student.name?.trim() || 'Unnamed Student';
            const disabled = student.status !== 'active';

            return (
              <button
                key={student.id}
                type="button"
                onClick={() => onSelect(student)}
                className="w-full text-left px-3 py-2.5 hover:bg-teal-50/70 dark:hover:bg-teal-950/30 transition-colors flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                      {displayName}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      ID: {student.id}
                    </span>
                    {disabled && <Badge variant="destructive">Blocked</Badge>}
                    {student.is_enrolled_in_course && (
                      <Badge variant="warning">Already Enrolled</Badge>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{student.email || 'No email on file'}</span>
                    <span>•</span>
                    <span>{student.phone || 'No mobile on file'}</span>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-slate-500 shrink-0">
                  {student.enrollment_count} enrolled
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      {total > 0 && (
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
          <span>
            {total} student{total === 1 ? '' : 's'} • Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-6 px-2 text-[11px]"
            >
              <ChevronLeft className="w-3 h-3" />
              Prev
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-6 px-2 text-[11px]"
            >
              Next
              <ChevronRight className="w-3 h-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentSelector;
