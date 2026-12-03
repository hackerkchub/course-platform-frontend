'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Mail,
  Phone,
  Search,
  UserCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import { formatDateKolkata, getErrorMessage } from '@/lib/utils';
import {
  fetchAdminContacts,
  fetchAdminContactById,
  fetchAdminContactStaff,
  updateAdminContactStatus,
  assignAdminContact,
  type ContactMessageItem,
  type ContactStaffOption,
} from '@/lib/api/contact';

const PAGE_LIMIT = 20;

export default function AdminContactsPage() {
  const [contacts, setContacts] = useState<ContactMessageItem[]>([]);
  const [staffOptions, setStaffOptions] = useState<ContactStaffOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Manage modal state
  const [activeContact, setActiveContact] = useState<ContactMessageItem | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [newStatus, setNewStatus] = useState<string>('new');
  const [adminNotes, setAdminNotes] = useState('');
  const [assignedTo, setAssignedTo] = useState<number | ''>('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const saveLockRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [contactRes, staffRes] = await Promise.all([
        fetchAdminContacts({
          status: statusFilter,
          search: debouncedSearch || undefined,
          limit: PAGE_LIMIT,
          offset: (page - 1) * PAGE_LIMIT,
        }),
        fetchAdminContactStaff().catch(() => []),
      ]);

      setContacts(contactRes.contacts || []);
      setTotal(contactRes.total || 0);
      setStaffOptions(staffRes);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load contact inquiries'));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDebouncedSearch(search.trim());
    setPage(1);
  }

  async function handleOpenManageModal(item: ContactMessageItem) {
    setActiveContact(item);
    setNewStatus(item.status);
    setAdminNotes(item.admin_notes || '');
    setAssignedTo(item.assigned_to ?? '');
    setModalError(null);
    setIsLoadingDetail(true);

    try {
      const fresh = await fetchAdminContactById(item.id);
      if (fresh) {
        setActiveContact(fresh);
        setNewStatus(fresh.status);
        setAdminNotes(fresh.admin_notes || '');
        setAssignedTo(fresh.assigned_to ?? '');
      }
    } catch {
      // Keep row snapshot if background refresh fails
    } finally {
      setIsLoadingDetail(false);
    }
  }

  const normalizedAssignee = assignedTo === '' ? null : Number(assignedTo);
  const hasUnsavedChanges = Boolean(
    activeContact &&
      (newStatus !== activeContact.status ||
        adminNotes.trim() !== (activeContact.admin_notes || '').trim() ||
        normalizedAssignee !== (activeContact.assigned_to ?? null))
  );

  function closeModalImmediately() {
    setConfirmDiscardOpen(false);
    setActiveContact(null);
    setModalError(null);
  }

  function handleRequestCloseModal() {
    if (isUpdating) return;
    if (hasUnsavedChanges) {
      setConfirmDiscardOpen(true);
      return;
    }
    closeModalImmediately();
  }

  async function handleSaveContact(e: React.FormEvent) {
    e.preventDefault();
    if (!activeContact || saveLockRef.current || isUpdating) return;

    saveLockRef.current = true;
    setIsUpdating(true);
    setModalError(null);
    setSuccessBanner(null);

    try {
      const statusOrNotesChanged =
        newStatus !== activeContact.status ||
        adminNotes.trim() !== (activeContact.admin_notes || '').trim();
      const assignmentChanged = normalizedAssignee !== (activeContact.assigned_to ?? null);

      if (statusOrNotesChanged) {
        await updateAdminContactStatus(activeContact.id, {
          status: newStatus,
          admin_notes: adminNotes.trim() || null,
        });
      }

      if (assignmentChanged) {
        await assignAdminContact(activeContact.id, normalizedAssignee);
      }

      const inquiryId = activeContact.id;
      closeModalImmediately();
      setSuccessBanner(`Contact inquiry #${inquiryId} updated successfully.`);
      await loadData();
    } catch (err) {
      setModalError(getErrorMessage(err, 'Failed to save contact inquiry updates'));
    } finally {
      setIsUpdating(false);
      saveLockRef.current = false;
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'new':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400 border-blue-200 dark:border-blue-800';
      case 'in_progress':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case 'responded':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  }

  function formatStatusLabel(status: string) {
    return status.replace(/_/g, ' ').toUpperCase();
  }

  function formatRoleLabel(role?: string | null) {
    if (!role) return '';
    return role.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Contact Inquiries Desk</h1>
          <p className="text-sm text-muted-foreground">
            Manage prospective student contact submissions and assign admissions staff.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search name, email, mobile, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full sm:w-64 rounded-md border bg-background pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </form>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full sm:w-auto rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="responded">Responded</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successBanner && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 p-3.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Table & Responsive Mobile Cards */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-12 text-center">
            <Mail className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">No Contact Inquiries</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {search ? 'No inquiries matching your search query.' : 'No contact messages have been received yet.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3.5">Contact</th>
                    <th className="px-6 py-3.5">Subject / Inquiry</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Assigned Staff</th>
                    <th className="px-6 py-3.5">Received</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {contacts.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/30 align-top">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{c.email}</div>
                        <div className="text-xs text-muted-foreground">{c.phone}</div>
                      </td>

                      <td className="px-6 py-4 max-w-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">#{c.id}</span>
                          <span className="font-medium text-foreground truncate">{c.subject}</span>
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{c.message}</div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${getStatusBadge(
                            c.status
                          )}`}
                        >
                          {formatStatusLabel(c.status)}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-xs">
                        {c.assigned_to_name ? (
                          <div className="font-medium text-foreground flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>
                              {c.assigned_to_name}
                              {c.assigned_to_role ? ` (${formatRoleLabel(c.assigned_to_role)})` : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">Unassigned</span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateKolkata(c.created_at)}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenManageModal(c)}
                          className="text-xs"
                        >
                          Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-border">
              {contacts.map((c) => (
                <div key={c.id} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-foreground">{c.name}</div>
                      <div className="text-muted-foreground">{c.email} • {c.phone}</div>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${getStatusBadge(
                        c.status
                      )}`}
                    >
                      {formatStatusLabel(c.status)}
                    </span>
                  </div>

                  <div>
                    <div className="font-medium text-foreground">#{c.id} — {c.subject}</div>
                    <p className="text-muted-foreground line-clamp-2 mt-0.5">{c.message}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-muted-foreground">
                      {c.assigned_to_name
                        ? `Assigned: ${c.assigned_to_name}`
                        : 'Unassigned'} • {formatDateKolkata(c.created_at)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenManageModal(c)}
                      className="text-xs h-7 px-2.5"
                    >
                      Manage
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            {total > PAGE_LIMIT && (
              <div className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
                <span>
                  Page {page} of {totalPages} ({total} inquiries)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Centered, Scrollable, Backdrop-Blurred Modal: Manage Contact Inquiry */}
      <Dialog
        isOpen={Boolean(activeContact)}
        onClose={handleRequestCloseModal}
        title="Manage Contact Inquiry"
        description={
          activeContact
            ? `Inquiry #${activeContact.id} • Received ${formatDateKolkata(activeContact.created_at)}`
            : ''
        }
        className="max-w-2xl"
      >
        {activeContact && (
          <form onSubmit={handleSaveContact} className="space-y-4">
            {isLoadingDetail && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Refreshing latest inquiry details...</span>
              </div>
            )}

            {modalError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Structured Read-Only Inquiry Details */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    {activeContact.name}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Inquiry ID: #{activeContact.id}
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                    activeContact.status
                  )}`}
                >
                  {formatStatusLabel(activeContact.status)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{activeContact.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{activeContact.phone || 'Not provided'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Received: {formatDateKolkata(activeContact.created_at)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Assigned:{' '}
                    {activeContact.assigned_to_name
                      ? `${activeContact.assigned_to_name}${
                          activeContact.assigned_to_role
                            ? ` (${formatRoleLabel(activeContact.assigned_to_role)})`
                            : ''
                        }`
                      : 'Unassigned'}
                  </span>
                </div>
                {(activeContact.course_name || activeContact.course_id) && (
                  <div className="flex items-center gap-1.5 sm:col-span-2">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Course Interest: {activeContact.course_name || `Course #${activeContact.course_id}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Subject: {activeContact.subject}
                </div>
                <blockquote className="border-l-2 border-teal-600 pl-3 py-1 text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                  {activeContact.message}
                </blockquote>
              </div>

              {activeContact.admin_notes && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                    Previous Internal Notes:
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    {activeContact.admin_notes}
                  </p>
                </div>
              )}
            </div>

            {/* Editable Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="contact-status"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Status
                </label>
                <select
                  id="contact-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  disabled={isUpdating}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="responded">Responded</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-assignee"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Assign Staff / Counsellor
                </label>
                <select
                  id="contact-assignee"
                  value={assignedTo}
                  onChange={(e) =>
                    setAssignedTo(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  disabled={isUpdating}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Unassigned</option>
                  {staffOptions.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name} — {formatRoleLabel(staff.role)} ({staff.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-notes"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Internal Notes
              </label>
              <textarea
                id="contact-notes"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                disabled={isUpdating}
                placeholder="Record call summary, follow-up actions, or resolution notes..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={handleRequestCloseModal}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating}
                className="bg-teal-600 hover:bg-teal-700 text-white"
              >
                {isUpdating ? 'Saving Updates...' : 'Save Updates'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Unsaved Changes Confirmation */}
      <ConfirmDialog
        isOpen={confirmDiscardOpen}
        onClose={() => setConfirmDiscardOpen(false)}
        onConfirm={closeModalImmediately}
        variant="warning"
        title="Discard Unsaved Changes?"
        description="You have unsaved edits to this contact inquiry. Closing now will discard your changes."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
      />
    </div>
  );
}
