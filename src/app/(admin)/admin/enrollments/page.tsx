'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DashboardHeading,
  DashboardSection,
  DataTable,
  SearchFilterToolbar,
  StudentSelector,
  DataTableColumn,
} from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Pagination } from '@/components/ui/pagination';
import { Dialog } from '@/components/ui/dialog';
import { adminEnrollmentsApi } from '@/lib/api/admin-enrollments';
import { adminCoursesApi } from '@/lib/api/admin-courses';
import { formatDateKolkata, getErrorMessage } from '@/lib/utils';
import type {
  AdminEnrollmentItem,
  AdminStudentProfileResponse,
  AdminStudentSearchItem,
  EnrollmentStatus,
  EnrollmentSource,
} from '@/types/admin-enrollment';
import type { AdminCourseItem, BatchItem } from '@/types/admin-course';
import {
  Plus,
  RefreshCw,
  Edit3,
  AlertCircle,
  CheckCircle2,
  Mail,
  Phone,
  User,
  Calendar,
  Loader2,
} from 'lucide-react';

export default function AdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<AdminEnrollmentItem[]>([]);
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(15);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>('');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Manual Grant Modal
  const [isGrantModalOpen, setIsGrantModalOpen] = useState<boolean>(false);
  const [selectedGrantStudent, setSelectedGrantStudent] = useState<AdminStudentSearchItem | null>(null);
  const [grantCourseId, setGrantCourseId] = useState<number | ''>('');
  const [grantBatchId, setGrantBatchId] = useState<number | ''>('');
  const [courseBatches, setCourseBatches] = useState<BatchItem[]>([]);
  const [grantExpiresAt, setGrantExpiresAt] = useState<string>('');
  const [grantNotes, setGrantNotes] = useState<string>('');
  const [isGranting, setIsGranting] = useState<boolean>(false);

  // Student Profile & Enrollment History Modal
  const [studentProfileUserId, setStudentProfileUserId] = useState<number | null>(null);
  const [studentProfile, setStudentProfile] = useState<AdminStudentProfileResponse | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string>('');

  // Edit Enrollment Modal
  const [editingEnrollment, setEditingEnrollment] = useState<AdminEnrollmentItem | null>(null);
  const [editStatus, setEditStatus] = useState<EnrollmentStatus>('active');
  const [editExpiresAt, setEditExpiresAt] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Load Enrollments
  const fetchEnrollments = useCallback(
    async (targetPage = 1) => {
      setIsLoading(true);
      setError('');
      try {
        const params: Record<string, string | number> = {
          page: targetPage,
          limit,
        };
        if (searchQuery.trim()) params.search = searchQuery.trim();
        if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
        if (sourceFilter && sourceFilter !== 'all') params.source = sourceFilter;
        if (selectedCourseId) params.course_id = Number(selectedCourseId);

        const res = await adminEnrollmentsApi.getEnrollments(params);
        setEnrollments(res.enrollments);
        setTotalCount(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setPage(res.pagination.page);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to fetch enrollments'));
      } finally {
        setIsLoading(false);
      }
    },
    [limit, searchQuery, statusFilter, sourceFilter, selectedCourseId]
  );

  // Load Courses for dropdown
  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await adminCoursesApi.getCourses({ limit: 100 });
        setCourses(res.courses);
      } catch (err) {
        console.error('Failed to load courses for filter', err);
      }
    }
    loadCourses();
  }, []);

  useEffect(() => {
    fetchEnrollments(page);
  }, [fetchEnrollments, page]);

  // Load batches when grant course changes
  useEffect(() => {
    async function loadBatches(cId: number) {
      try {
        const b = await adminCoursesApi.getBatches(cId);
        setCourseBatches(b);
      } catch {
        setCourseBatches([]);
      }
    }
    if (grantCourseId) {
      loadBatches(Number(grantCourseId));
    } else {
      setCourseBatches([]);
      setGrantBatchId('');
    }
  }, [grantCourseId]);

  // Open Student Profile Modal
  const openStudentProfile = useCallback(async (userId: number) => {
    setStudentProfileUserId(userId);
    setStudentProfile(null);
    setProfileError('');
    setIsLoadingProfile(true);
    try {
      const data = await adminEnrollmentsApi.getStudentProfile(userId);
      setStudentProfile(data);
    } catch (err) {
      setProfileError(getErrorMessage(err, 'Failed to load student profile'));
    } finally {
      setIsLoadingProfile(false);
    }
  }, []);

  // Handle Grant Submit
  const handleGrantEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrantStudent || !grantCourseId) {
      setError('Please select a registered student and course before confirming enrollment.');
      return;
    }

    setIsGranting(true);
    setError('');
    setSuccess('');
    try {
      await adminEnrollmentsApi.grantEnrollment({
        user_id: selectedGrantStudent.id,
        course_id: Number(grantCourseId),
        batch_id: grantBatchId ? Number(grantBatchId) : null,
        access_expires_at: grantExpiresAt ? new Date(grantExpiresAt).toISOString() : null,
        notes: grantNotes.trim() || null,
      });

      setSuccess(
        `Course enrollment granted successfully for ${selectedGrantStudent.name?.trim() || `User ID: ${selectedGrantStudent.id}`}.`
      );
      setIsGrantModalOpen(false);
      setSelectedGrantStudent(null);
      setGrantCourseId('');
      setGrantBatchId('');
      setGrantExpiresAt('');
      setGrantNotes('');
      fetchEnrollments(1);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to grant enrollment'));
    } finally {
      setIsGranting(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (item: AdminEnrollmentItem) => {
    setEditingEnrollment(item);
    setEditStatus(item.status);
    setEditExpiresAt(item.expires_at ? item.expires_at.slice(0, 16) : '');
    setEditNotes(item.notes || '');
  };

  // Handle Edit Submit
  const handleUpdateEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnrollment) return;

    setIsUpdating(true);
    setError('');
    setSuccess('');
    try {
      await adminEnrollmentsApi.updateEnrollment(editingEnrollment.id, {
        enrollment_status: editStatus,
        access_expires_at: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
        notes: editNotes.trim() || null,
      });

      setSuccess(`Enrollment #${editingEnrollment.id} updated successfully.`);
      setEditingEnrollment(null);
      fetchEnrollments(page);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update enrollment'));
    } finally {
      setIsUpdating(false);
    }
  };

  const getSourceBadge = (source: EnrollmentSource) => {
    switch (source) {
      case 'free':
        return <Badge variant="default">FREE TIER</Badge>;
      case 'admin_manual':
        return <Badge variant="accent">ADMIN GRANT</Badge>;
      case 'demo_convert':
        return <Badge variant="success">DEMO CONVERT</Badge>;
      default:
        return <Badge variant="default">{source}</Badge>;
    }
  };

  const getStatusBadge = (st: EnrollmentStatus) => {
    switch (st) {
      case 'active':
        return <Badge variant="success">ACTIVE</Badge>;
      case 'completed':
        return <Badge variant="accent">COMPLETED</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">CANCELLED</Badge>;
      case 'expired':
        return <Badge variant="warning">EXPIRED</Badge>;
      default:
        return <Badge variant="default">{st}</Badge>;
    }
  };

  const columns: DataTableColumn<AdminEnrollmentItem>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Enrollment ID',
        render: (item) => <span className="font-mono text-xs text-slate-500">#{item.id}</span>,
        className: 'w-20 text-center',
      },
      {
        key: 'student',
        header: 'Student Details',
        render: (item) => {
          const displayName = item.student_name?.trim() || 'Unnamed Student';
          return (
            <div className="flex flex-col min-w-0">
              <button
                type="button"
                onClick={() => openStudentProfile(item.user_id)}
                className="text-left font-semibold text-sm text-teal-700 dark:text-teal-400 hover:underline truncate"
                title="View student profile & enrollment history"
              >
                {displayName}
              </button>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{item.student_email || 'No email on file'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{item.student_phone || 'No mobile on file'}</span>
                </span>
                <span className="font-mono text-slate-400">User ID: {item.user_id}</span>
              </div>
            </div>
          );
        },
      },
      {
        key: 'course',
        header: 'Course Enrolled',
        render: (item) => (
          <div className="flex flex-col text-xs">
            <span className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
              {item.course_name || `Course #${item.course_id}`}
            </span>
            <span className="text-slate-500 font-mono mt-0.5">
              Batch: {item.batch_name || 'Direct / Self-Paced'}
            </span>
          </div>
        ),
      },
      {
        key: 'source',
        header: 'Enrollment Source',
        render: (item) => getSourceBadge(item.source),
      },
      {
        key: 'status',
        header: 'Access Status',
        render: (item) => getStatusBadge(item.status),
      },
      {
        key: 'dates',
        header: 'Enrolled / Expiry',
        render: (item) => (
          <div className="flex flex-col text-xs text-slate-600 dark:text-slate-400">
            <span>Enrolled: {formatDateKolkata(item.enrolled_at)}</span>
            {item.expires_at ? (
              <span className="text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                Expires: {formatDateKolkata(item.expires_at)}
              </span>
            ) : (
              <span className="text-slate-400 italic">Lifetime access</span>
            )}
          </div>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (item) => (
          <Button
            size="sm"
            variant="outline"
            onClick={() => openEditModal(item)}
            className="text-xs flex items-center gap-1"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Manage
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Admin Center', href: '/admin/dashboard' },
          { label: 'Enrollments Ledger' },
        ]}
      />

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <DashboardHeading
          title="Student Enrollments Ledger"
          subtitle="Governs student course permissions, manual access grants, and cohort allocations."
        />
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            onClick={() => setIsGrantModalOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-2 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Grant Manual Enrollment
          </Button>
          <Button
            variant="outline"
            onClick={() => fetchEnrollments(page)}
            disabled={isLoading}
            className="flex items-center gap-2 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="space-y-3">
        <SearchFilterToolbar
          searchPlaceholder="Search by student name, email, mobile, user ID, or course..."
          onSearch={(q) => {
            setSearchQuery(q);
            setPage(1);
          }}
          filterOptions={[
            { label: 'All Statuses', value: 'all' },
            { label: 'Active', value: 'active' },
            { label: 'Completed', value: 'completed' },
            { label: 'Expired', value: 'expired' },
            { label: 'Cancelled', value: 'cancelled' },
          ]}
          activeFilter={statusFilter}
          onFilterChange={(s) => {
            setStatusFilter(s);
            setPage(1);
          }}
        />

        <div className="flex flex-wrap items-center gap-3">
          {/* Source Filter */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Source:</span>
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5"
            >
              <option value="all">All Sources</option>
              <option value="free">Free Tier</option>
              <option value="admin_manual">Admin Manual</option>
              <option value="demo_convert">Demo Convert</option>
            </select>
          </div>

          {/* Course Filter */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Course:</span>
            <select
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 max-w-xs truncate"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Enrollments Table */}
      <DashboardSection
        title={`All Active & Historical Enrollments (${totalCount})`}
        subtitle="Real-time ledger of students with platform learning entitlements."
      >
        <DataTable
          columns={columns}
          data={enrollments}
          isLoading={isLoading}
          emptyMessage="No enrollments found matching the criteria."
        />

        {!isLoading && totalPages > 1 && (
          <div className="mt-6 flex justify-end">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        )}
      </DashboardSection>

      {/* Grant Manual Enrollment Dialog */}
      <Dialog
        isOpen={isGrantModalOpen}
        onClose={() => setIsGrantModalOpen(false)}
        title="Grant Manual Student Enrollment"
        description="Search for a registered student and grant authorized course access."
      >
        <form onSubmit={handleGrantEnrollment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Select Student <span className="text-rose-500">*</span>
            </label>
            <StudentSelector
              selectedStudent={selectedGrantStudent}
              onSelect={setSelectedGrantStudent}
              courseId={grantCourseId}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Course <span className="text-rose-500">*</span>
            </label>
            <select
              value={grantCourseId}
              onChange={(e) => setGrantCourseId(Number(e.target.value))}
              required
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
            >
              <option value="">-- Choose Course --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_name} ({c.course_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assign to Batch (Optional)
            </label>
            <select
              value={grantBatchId}
              onChange={(e) => setGrantBatchId(e.target.value ? Number(e.target.value) : '')}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
            >
              <option value="">-- Direct Self-Paced (No Batch) --</option>
              {courseBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batch_name} ({b.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Access Expiry Date (Optional)
            </label>
            <Input
              type="datetime-local"
              value={grantExpiresAt}
              onChange={(e) => setGrantExpiresAt(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Administrative Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Offline scholarship grant / partner referral..."
              value={grantNotes}
              onChange={(e) => setGrantNotes(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsGrantModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isGranting ||
                !selectedGrantStudent ||
                !grantCourseId ||
                selectedGrantStudent.status !== 'active' ||
                Boolean(selectedGrantStudent.is_enrolled_in_course)
              }
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              {isGranting ? 'Granting Access...' : 'Confirm Enrollment'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Enrollment Modal */}
      <Dialog
        isOpen={Boolean(editingEnrollment)}
        onClose={() => setEditingEnrollment(null)}
        title={`Manage Enrollment #${editingEnrollment?.id}`}
        description={
          editingEnrollment
            ? `${editingEnrollment.student_name?.trim() || 'Unnamed Student'} (User ID: ${editingEnrollment.user_id}) • ${editingEnrollment.course_name || `Course #${editingEnrollment.course_id}`}`
            : ''
        }
      >
        {editingEnrollment && (
          <form onSubmit={handleUpdateEnrollment} className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const uid = editingEnrollment.user_id;
                    setEditingEnrollment(null);
                    openStudentProfile(uid);
                  }}
                  className="font-semibold text-sm text-teal-700 dark:text-teal-400 hover:underline flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{editingEnrollment.student_name?.trim() || 'Unnamed Student'}</span>
                </button>
                <span className="font-mono text-[11px] text-slate-500">
                  User ID: {editingEnrollment.user_id} • Enrollment #{editingEnrollment.id}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
                <span>Email: {editingEnrollment.student_email || 'No email on file'}</span>
                <span>Mobile: {editingEnrollment.student_phone || 'No mobile on file'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500">
                <span>Batch: {editingEnrollment.batch_name || 'Direct / Self-Paced'}</span>
                <span>Enrolled: {formatDateKolkata(editingEnrollment.enrolled_at)}</span>
              </div>
            </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Access Status
            </label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as EnrollmentStatus)}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2"
            >
              <option value="active">Active (Access Allowed)</option>
              <option value="completed">Completed (Graduated)</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled (Revoked)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Access Expiry
            </label>
            <Input
              type="datetime-local"
              value={editExpiresAt}
              onChange={(e) => setEditExpiresAt(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2"
            />
          </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingEnrollment(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isUpdating}
                className="bg-teal-600 hover:bg-teal-700 text-white"
              >
                {isUpdating ? 'Saving...' : 'Update Status'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Student Profile & Enrollment History Modal */}
      <Dialog
        isOpen={Boolean(studentProfileUserId)}
        onClose={() => {
          setStudentProfileUserId(null);
          setStudentProfile(null);
        }}
        title={
          studentProfile?.student
            ? studentProfile.student.name?.trim() || 'Unnamed Student'
            : `Student Profile (User ID: ${studentProfileUserId || ''})`
        }
        description="Student contact details and complete platform enrollment history."
      >
        {isLoadingProfile ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
            <span>Loading student profile...</span>
          </div>
        ) : profileError ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{profileError}</span>
          </div>
        ) : studentProfile ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                    {studentProfile.student.name?.trim() || 'Unnamed Student'}
                  </h4>
                  <p className="font-mono text-[11px] text-slate-500">
                    User ID: {studentProfile.student.id}
                  </p>
                </div>
                <Badge variant={studentProfile.student.status === 'active' ? 'success' : 'destructive'}>
                  {studentProfile.student.status.toUpperCase()}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-400 pt-1">
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{studentProfile.student.email || 'No email on file'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{studentProfile.student.phone || 'No mobile on file'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Joined: {formatDateKolkata(studentProfile.student.created_at)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Last Login:{' '}
                    {studentProfile.student.last_login_at
                      ? formatDateKolkata(studentProfile.student.last_login_at)
                      : 'Never recorded'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
                <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {studentProfile.summary.total_enrollments}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase">Total Courses</div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-sm font-bold text-emerald-600">
                    {studentProfile.summary.active_enrollments}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase">Active</div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <div className="text-sm font-bold text-blue-600">
                    {studentProfile.summary.completed_enrollments}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase">Completed</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Enrollment History
              </h5>
              {studentProfile.enrollments.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 border border-dashed rounded-xl">
                  No course enrollments recorded for this student yet.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                  {studentProfile.enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="p-3 flex items-start justify-between gap-3 text-xs bg-white dark:bg-slate-950"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {enr.course_name || `Course #${enr.course_id}`}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Enrollment #{enr.id} • Batch: {enr.batch_name || 'Direct / Self-Paced'}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {getSourceBadge(enr.source)}
                          {getStatusBadge(enr.status)}
                          <span className="text-[11px] text-slate-500">
                            Enrolled: {formatDateKolkata(enr.enrolled_at)}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-xs h-7 px-2.5 shrink-0"
                        onClick={() => {
                          setStudentProfileUserId(null);
                          setStudentProfile(null);
                          openEditModal(enr);
                        }}
                      >
                        Manage
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
