'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Save,
  Loader2,
} from 'lucide-react';
import {
  fetchInstructorSessions,
  fetchSessionAttendance,
  saveSessionAttendance,
  type InstructorSessionItem,
  type SessionAttendanceSheet,
} from '@/lib/api/instructor-portal';
import { getErrorMessage } from '@/lib/utils';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

function buildRecordsMap(students: SessionAttendanceSheet['students']) {
  const initialMap: Record<number, { status: AttendanceStatus; notes: string }> = {};
  students.forEach((s) => {
    initialMap[s.student_id] = {
      status: (s.attendance_status || 'present') as AttendanceStatus,
      notes: s.notes || '',
    };
  });
  return initialMap;
}

function InstructorAttendanceContent() {
  const searchParams = useSearchParams();
  const rawSessionParam = searchParams.get('session_id');
  const parsedSessionParam = rawSessionParam ? Number(rawSessionParam) : NaN;
  const initialSessionId =
    Number.isInteger(parsedSessionParam) && parsedSessionParam > 0 ? parsedSessionParam : null;

  const [sessions, setSessions] = useState<InstructorSessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(initialSessionId);
  const [sheet, setSheet] = useState<SessionAttendanceSheet | null>(null);

  // Editable records map: student_id -> { status, notes }
  const [recordsMap, setRecordsMap] = useState<
    Record<number, { status: AttendanceStatus; notes: string }>
  >({});

  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const saveInFlightRef = useRef(false);
  const saveSuccessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear pending timeout on unmount to prevent stale state updates after navigation
  useEffect(() => {
    return () => {
      if (saveSuccessTimerRef.current) {
        clearTimeout(saveSuccessTimerRef.current);
      }
    };
  }, []);

  // Load available sessions
  useEffect(() => {
    let cancelled = false;

    async function loadSessions() {
      try {
        setIsLoadingSessions(true);
        const data = await fetchInstructorSessions();
        if (cancelled) return;
        const safeSessions = Array.isArray(data) ? data : [];
        setSessions(safeSessions);
        setSelectedSessionId((prev) => prev ?? (safeSessions[0]?.id ?? null));
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load sessions'));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSessions(false);
        }
      }
    }

    loadSessions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load attendance sheet when session changes
  useEffect(() => {
    if (!selectedSessionId) {
      setSheet(null);
      setRecordsMap({});
      return;
    }

    let cancelled = false;

    async function loadSheet() {
      try {
        setIsLoadingSheet(true);
        setError(null);
        setSaveSuccess(false);
        const data = await fetchSessionAttendance(selectedSessionId!);
        if (cancelled) return;
        setSheet(data);
        setRecordsMap(buildRecordsMap(data?.students || []));
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load session attendance'));
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSheet(false);
        }
      }
    }

    loadSheet();
    return () => {
      cancelled = true;
    };
  }, [selectedSessionId]);

  function handleStatusChange(studentId: number, status: AttendanceStatus) {
    setSaveSuccess(false);
    setRecordsMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { notes: '' }),
        status,
      },
    }));
  }

  function handleNotesChange(studentId: number, notes: string) {
    setSaveSuccess(false);
    setRecordsMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { status: 'present' }),
        notes,
      },
    }));
  }

  function markAll(status: 'present' | 'absent') {
    if (!sheet) return;
    setSaveSuccess(false);
    setRecordsMap((prev) => {
      const updated = { ...prev };
      sheet.students.forEach((s) => {
        updated[s.student_id] = {
          ...(updated[s.student_id] || { notes: '' }),
          status,
        };
      });
      return updated;
    });
  }

  async function handleSaveAttendance() {
    if (!selectedSessionId || !sheet || saveInFlightRef.current || isSaving) return;
    if (!Array.isArray(sheet.students) || sheet.students.length === 0) return;

    saveInFlightRef.current = true;
    if (saveSuccessTimerRef.current) {
      clearTimeout(saveSuccessTimerRef.current);
      saveSuccessTimerRef.current = null;
    }

    try {
      setIsSaving(true);
      setError(null);
      setSaveSuccess(false);

      const records = sheet.students.map((s) => ({
        student_id: s.student_id,
        status: recordsMap[s.student_id]?.status || 'present',
        notes: recordsMap[s.student_id]?.notes?.trim() || null,
      }));

      const res = await saveSessionAttendance(selectedSessionId, records);
      if (res?.data?.students) {
        setSheet(res.data);
        setRecordsMap(buildRecordsMap(res.data.students));
      }

      setSaveSuccess(true);
      saveSuccessTimerRef.current = setTimeout(() => {
        setSaveSuccess(false);
        saveSuccessTimerRef.current = null;
      }, 3000);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to save attendance'));
    } finally {
      setIsSaving(false);
      saveInFlightRef.current = false;
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Session Attendance</h1>
          <p className="text-sm text-muted-foreground">
            Mark and verify student attendance records for conducted batch sessions.
          </p>
        </div>

        {sheet && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSaving || isLoadingSheet || sheet.students.length === 0}
              onClick={() => markAll('present')}
              className="rounded-md border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
            >
              <span>Mark All Present</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={isSaving || isLoadingSheet || sheet.students.length === 0}
              aria-busy={isSaving}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50"
            >
              <span
                className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                {isSaving ? (
                  <Loader2 key="saving-icon" className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save key="save-icon" className="h-3.5 w-3.5" />
                )}
              </span>
              <span>{isSaving ? 'Saving...' : 'Save Attendance'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Session Selector */}
      <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4">
        <label
          htmlFor="attendance-session-select"
          className="text-sm font-semibold text-foreground whitespace-nowrap"
        >
          Select Session:
        </label>
        {isLoadingSessions ? (
          <span className="inline-flex items-center" aria-label="Loading sessions">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          </span>
        ) : sessions.length === 0 ? (
          <span className="text-sm text-muted-foreground">
            No sessions available. Please schedule a session first.
          </span>
        ) : (
          <select
            id="attendance-session-select"
            value={selectedSessionId ?? ''}
            onChange={(e) => {
              const nextVal = Number(e.target.value);
              setSelectedSessionId(Number.isInteger(nextVal) && nextVal > 0 ? nextVal : null);
            }}
            className="flex-1 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {sessions.map((s) => (
              <option key={`session-${s.id}`} value={s.id}>
                {s.batch_name} — {s.title || `Session #${s.session_number}`} ({s.session_date})
              </option>
            ))}
          </select>
        )}
      </div>

      {saveSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
        >
          <span className="inline-flex shrink-0" aria-hidden="true">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </span>
          <span>Attendance records saved successfully!</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
        </div>
      )}

      {/* Attendance Sheet Table */}
      {isLoadingSheet ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : sheet ? (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <div className="border-b bg-muted/30 px-6 py-3.5 flex justify-between items-center text-xs text-muted-foreground">
            <span>
              <strong>Course:</strong> {sheet.session.course_name} • <strong>Batch:</strong>{' '}
              {sheet.session.batch_name}
            </span>
            <span>
              <strong>Total Enrolled:</strong> {sheet.students.length}
            </span>
          </div>

          {sheet.students.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No students enrolled in this course batch.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-6 py-3.5">Attendance Status</th>
                    <th className="px-6 py-3.5">Notes / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sheet.students.map((student) => {
                    const currentStatus = recordsMap[student.student_id]?.status || 'present';
                    const currentNotes = recordsMap[student.student_id]?.notes || '';
                    return (
                      <tr key={`student-${student.student_id}`} className="hover:bg-muted/30">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-foreground">{student.student_name}</div>
                          <div className="text-xs text-muted-foreground">{student.student_email}</div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            {(['present', 'absent', 'late', 'excused'] as const).map((status) => (
                              <button
                                key={`${student.student_id}-${status}`}
                                type="button"
                                onClick={() => handleStatusChange(student.student_id, status)}
                                className={`rounded px-2.5 py-1 text-xs font-semibold capitalize transition ${
                                  currentStatus === status
                                    ? status === 'present'
                                      ? 'bg-emerald-600 text-white'
                                      : status === 'absent'
                                      ? 'bg-rose-600 text-white'
                                      : status === 'late'
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-blue-600 text-white'
                                    : 'border bg-background text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                <span>{status}</span>
                              </button>
                            ))}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <input
                            type="text"
                            aria-label={`Attendance remarks for ${student.student_name}`}
                            placeholder="Optional remark..."
                            value={currentNotes}
                            onChange={(e) => handleNotesChange(student.student_id, e.target.value)}
                            className="w-full max-w-xs rounded border bg-background px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function InstructorAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <InstructorAttendanceContent />
    </Suspense>
  );
}
