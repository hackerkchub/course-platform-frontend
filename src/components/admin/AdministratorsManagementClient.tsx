'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Search,
  RefreshCw,
  Eye,
  Edit3,
  KeyRound,
  Lock,
  Unlock,
  Mail,
  Phone,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import { formatDateKolkata, getErrorMessage } from '@/lib/utils';
import {
  ADMIN_PERMISSION_DESCRIPTORS,
  DEFAULT_STANDARD_ADMIN_PERMISSIONS,
  type AdminPermissionKey,
} from '@/lib/admin/permissions';
import {
  getAdministrators,
  createAdministrator,
  updateAdministrator,
  updateAdministratorStatus,
  updateAdministratorPermissions,
  sendAdministratorInvitation,
  type AdministratorItem,
  type AdministratorSummary,
  type AdminRole,
  type AdminAccountStatus,
} from '@/lib/api/admin-administrators';

interface AdministratorsManagementClientProps {
  currentUserId: number;
}

const PAGE_LIMIT = 10;

export default function AdministratorsManagementClient({
  currentUserId,
}: AdministratorsManagementClientProps) {
  const [administrators, setAdministrators] = useState<AdministratorItem[]>([]);
  const [summary, setSummary] = useState<AdministratorSummary>({
    total: 0,
    super_admins: 0,
    admins: 0,
    active: 0,
    blocked: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminAccountStatus>('all');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  // Add Admin Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addRole, setAddRole] = useState<AdminRole>('admin');
  const [addStatus, setAddStatus] = useState<AdminAccountStatus>('active');
  const [addPermissions, setAddPermissions] = useState<string[]>(DEFAULT_STANDARD_ADMIN_PERMISSIONS);
  const [addError, setAddError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // View Modal State
  const [viewAdmin, setViewAdmin] = useState<AdministratorItem | null>(null);

  // Edit Profile Modal State
  const [editAdmin, setEditAdmin] = useState<AdministratorItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('admin');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Manage Permissions Modal State
  const [permAdmin, setPermAdmin] = useState<AdministratorItem | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [permError, setPermError] = useState<string | null>(null);
  const [isSavingPerms, setIsSavingPerms] = useState(false);

  // Status Confirm Dialog State
  const [statusTarget, setStatusTarget] = useState<AdministratorItem | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Invitation Confirm Dialog State
  const [inviteTarget, setInviteTarget] = useState<{
    admin: AdministratorItem;
    purpose: 'invitation' | 'password_reset';
  } | null>(null);
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadAdministrators = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAdministrators({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      });
      setAdministrators(data.administrators || []);
      setSummary(data.summary || { total: 0, super_admins: 0, admins: 0, active: 0, blocked: 0 });
      setTotal(data.pagination?.total || 0);
      setTotalPages(Math.max(1, data.pagination?.totalPages || 1));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    loadAdministrators();
  }, [loadAdministrators]);

  const openAddModal = () => {
    setAddName('');
    setAddEmail('');
    setAddPhone('');
    setAddRole('admin');
    setAddStatus('active');
    setAddPermissions([...DEFAULT_STANDARD_ADMIN_PERMISSIONS]);
    setAddError(null);
    setAddOpen(true);
  };

  const handleAddRoleChange = (nextRole: AdminRole) => {
    setAddRole(nextRole);
    if (nextRole === 'super_admin') {
      setAddPermissions(ADMIN_PERMISSION_DESCRIPTORS.map((d) => d.key));
    } else {
      setAddPermissions((prev) => prev.filter((p) => p !== 'admin_management'));
    }
  };

  const togglePermissionInList = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    perm: AdminPermissionKey,
    role: AdminRole
  ) => {
    if (perm === 'admin_management' && role !== 'super_admin') return;
    setList((prev) =>
      prev.includes(perm) ? prev.filter((item) => item !== perm) : [...prev, perm]
    );
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    const trimmedName = addName.trim();
    const trimmedEmail = addEmail.trim().toLowerCase();
    const trimmedPhone = addPhone.trim();

    if (trimmedName.length < 2) {
      setAddError('Full name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setAddError('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setAddError('Please enter a valid mobile number (at least 7 digits).');
      return;
    }

    setIsCreating(true);
    try {
      const result = await createAdministrator({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        role: addRole,
        status: addStatus,
        permissions: addPermissions,
      });

      setAddOpen(false);
      setBannerMessage({
        tone: result.invitation_delivery_status === 'queued' ? 'success' : 'warning',
        text: `Administrator "${result.administrator.name}" created. ${result.invitation_delivery_message}`,
      });
      await loadAdministrators();
    } catch (err) {
      setAddError(getErrorMessage(err));
    } finally {
      setIsCreating(false);
    }
  };

  const openEditModal = (admin: AdministratorItem) => {
    setEditAdmin(admin);
    setEditName(admin.name);
    setEditEmail(admin.email);
    setEditPhone(admin.phone || '');
    setEditRole(admin.role);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAdmin) return;
    setEditError(null);

    if (editName.trim().length < 2) {
      setEditError('Full name must be at least 2 characters.');
      return;
    }
    if (!editEmail.trim() || !editEmail.includes('@')) {
      setEditError('Please enter a valid email address.');
      return;
    }
    if (editPhone.trim().length < 7) {
      setEditError('Please enter a valid mobile number.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await updateAdministrator(editAdmin.id, {
        name: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        phone: editPhone.trim(),
        role: editRole,
      });
      setEditAdmin(null);
      setBannerMessage({
        tone: 'success',
        text: `Administrator "${updated.name}" profile updated.`,
      });
      await loadAdministrators();
    } catch (err) {
      setEditError(getErrorMessage(err));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const openPermissionsModal = (admin: AdministratorItem) => {
    setPermAdmin(admin);
    setSelectedPerms(
      admin.effective_permissions?.length
        ? [...admin.effective_permissions]
        : [...DEFAULT_STANDARD_ADMIN_PERMISSIONS]
    );
    setPermError(null);
  };

  const handleSavePermissions = async () => {
    if (!permAdmin) return;
    setPermError(null);
    setIsSavingPerms(true);
    try {
      const updated = await updateAdministratorPermissions(permAdmin.id, selectedPerms);
      setPermAdmin(null);
      setBannerMessage({
        tone: 'success',
        text: `Permissions updated for "${updated.name}".`,
      });
      await loadAdministrators();
    } catch (err) {
      setPermError(getErrorMessage(err));
    } finally {
      setIsSavingPerms(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    const nextStatus: AdminAccountStatus =
      statusTarget.status === 'active' ? 'blocked' : 'active';
    setIsUpdatingStatus(true);
    try {
      const updated = await updateAdministratorStatus(statusTarget.id, nextStatus);
      setStatusTarget(null);
      setBannerMessage({
        tone: 'success',
        text:
          updated.status === 'blocked'
            ? `Administrator "${updated.name}" has been deactivated and active sessions were revoked.`
            : `Administrator "${updated.name}" has been reactivated.`,
      });
      await loadAdministrators();
    } catch (err) {
      setStatusTarget(null);
      setError(getErrorMessage(err));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleConfirmInvite = async () => {
    if (!inviteTarget) return;
    setIsSendingInvite(true);
    try {
      const result = await sendAdministratorInvitation(
        inviteTarget.admin.id,
        inviteTarget.purpose
      );
      setInviteTarget(null);
      setBannerMessage({
        tone: result.delivery_status === 'queued' ? 'success' : 'warning',
        text: `${result.administrator.name}: ${result.delivery_message}`,
      });
    } catch (err) {
      setInviteTarget(null);
      setError(getErrorMessage(err));
    } finally {
      setIsSendingInvite(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const renderRoleBadge = (role: AdminRole) => {
    if (role === 'super_admin') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800">
          <ShieldAlert className="w-3 h-3" />
          Super Admin
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
        <ShieldCheck className="w-3 h-3" />
        Admin
      </span>
    );
  };

  const renderStatusBadge = (status: AdminAccountStatus) => {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800">
        Blocked
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-[#173D70]" />
            Admin Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create administrators, assign module permissions, manage account access, and audit invitations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={loadAdministrators}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={openAddModal}
            className="gap-2 bg-[#173D70] hover:bg-[#112e55] text-white"
          >
            <UserPlus className="w-4 h-4" />
            Add Admin
          </Button>
        </div>
      </div>

      {/* Feedback Banners */}
      {bannerMessage && (
        <div
          className={`flex items-start justify-between gap-3 p-4 rounded-xl border text-sm font-medium ${
            bannerMessage.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-300'
              : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-900 dark:text-amber-300'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {bannerMessage.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{bannerMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs font-bold opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl text-sm font-medium text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Admins
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.total}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-purple-200 dark:border-purple-900/50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
            Super Admins
          </div>
          <div className="text-2xl font-bold text-purple-700 dark:text-purple-400 mt-1">
            {summary.super_admins}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-blue-200 dark:border-blue-900/50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
            Standard Admins
          </div>
          <div className="text-2xl font-bold text-blue-700 dark:text-blue-400 mt-1">
            {summary.admins}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-900/50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
            Active
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
            {summary.active}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-red-200 dark:border-red-900/50 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-red-600">
            Blocked
          </div>
          <div className="text-2xl font-bold text-red-700 dark:text-red-400 mt-1">
            {summary.blocked}
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by full name, email, or mobile..."
              className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#173D70]/25"
            />
          </div>

          <select
            aria-label="Filter by Admin Role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'all' | AdminRole);
              setPage(1);
            }}
            className="h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none"
          >
            <option value="all">All Admin Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by Account Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | AdminAccountStatus);
                setPage(1);
              }}
              className="flex-1 h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>

            {(search || roleFilter !== 'all' || statusFilter !== 'all') && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                title="Reset Filters"
                className="h-10 px-3 shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Registry Table & Mobile Cards */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#173D70]" />
            <span>Loading administrators...</span>
          </div>
        ) : administrators.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 mx-auto text-slate-300" />
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              No administrators matched
            </h3>
            <p className="text-xs text-slate-500">
              Adjust filters or click Add Admin to provision a new administrator.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Administrator</th>
                    <th className="py-3.5 px-4">Email &amp; Mobile</th>
                    <th className="py-3.5 px-4">Admin Role</th>
                    <th className="py-3.5 px-4">Account Status</th>
                    <th className="py-3.5 px-4">Last Login</th>
                    <th className="py-3.5 px-4">Created Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {administrators.map((admin) => {
                    const isSelf = Number(admin.id) === Number(currentUserId);
                    return (
                      <tr
                        key={admin.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{admin.name}</span>
                            {isSelf && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {admin.effective_permissions.length} modules enabled
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <div className="text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="break-all">{admin.email}</span>
                          </div>
                          <div className="text-slate-500 text-xs flex items-center gap-1.5 mt-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{admin.phone || 'Not provided'}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top">{renderRoleBadge(admin.role)}</td>
                        <td className="py-3.5 px-4 align-top">{renderStatusBadge(admin.status)}</td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-500 whitespace-nowrap">
                          {admin.last_login_at ? formatDateKolkata(admin.last_login_at) : 'Never signed in'}
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-500 whitespace-nowrap">
                          {formatDateKolkata(admin.created_at)}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="inline-flex items-center gap-1 flex-wrap justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewAdmin(admin)}
                              title="View Details"
                              className="h-7 px-2 text-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(admin)}
                              title="Edit Profile"
                              className="h-7 px-2 text-xs"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openPermissionsModal(admin)}
                              title="Manage Permissions"
                              className="h-7 px-2 text-xs gap-1"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Permissions
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setInviteTarget({ admin, purpose: 'invitation' })}
                              disabled={admin.status !== 'active'}
                              title="Send Invitation / Onboarding Link"
                              className="h-7 px-2 text-xs"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant={admin.status === 'active' ? 'outline' : 'success'}
                              onClick={() => setStatusTarget(admin)}
                              disabled={isSelf && admin.status === 'active'}
                              title={
                                isSelf && admin.status === 'active'
                                  ? 'Cannot deactivate your own account'
                                  : admin.status === 'active'
                                    ? 'Deactivate Administrator'
                                    : 'Activate Administrator'
                              }
                              className={`h-7 px-2.5 text-xs gap-1 ${
                                admin.status === 'active'
                                  ? 'text-red-600 border-red-200 hover:bg-red-50'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {admin.status === 'active' ? (
                                <>
                                  <Lock className="w-3 h-3" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  Activate
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {administrators.map((admin) => {
                const isSelf = Number(admin.id) === Number(currentUserId);
                return (
                  <div key={admin.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {admin.name} {isSelf ? '(You)' : ''}
                        </div>
                        <div className="text-xs text-slate-500 break-all">{admin.email}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {admin.phone || 'No mobile'}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {renderRoleBadge(admin.role)}
                        {renderStatusBadge(admin.status)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setViewAdmin(admin)}>
                        View
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openEditModal(admin)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openPermissionsModal(admin)}>
                        Permissions
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={admin.status !== 'active'}
                        onClick={() => setInviteTarget({ admin, purpose: 'invitation' })}
                      >
                        Invite
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSelf && admin.status === 'active'}
                        onClick={() => setStatusTarget(admin)}
                      >
                        {admin.status === 'active' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing page {page} of {totalPages} ({total} total administrators)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="gap-1"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Add Admin Modal */}
      <Dialog
        isOpen={addOpen}
        onClose={() => {
          if (!isCreating) setAddOpen(false);
        }}
        title="Add New Administrator"
        description="Provision an Admin or Super Admin account with granular module permissions."
        className="max-w-2xl"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          {addError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{addError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="priya@institute.com"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={addPhone}
                onChange={(e) => setAddPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Admin Role
                </label>
                <select
                  value={addRole}
                  onChange={(e) => handleAddRoleChange(e.target.value as AdminRole)}
                  className="w-full h-10 px-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Account Status
                </label>
                <select
                  value={addStatus}
                  onChange={(e) => setAddStatus(e.target.value as AdminAccountStatus)}
                  className="w-full h-10 px-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            </div>
          </div>

          {/* Permissions Checklist */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Module Permissions
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAddPermissions([...DEFAULT_STANDARD_ADMIN_PERMISSIONS])}
                  className="text-xs font-semibold text-[#173D70] hover:underline"
                >
                  Select Standard
                </button>
                <button
                  type="button"
                  onClick={() => setAddPermissions([])}
                  className="text-xs font-semibold text-slate-500 hover:underline"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {ADMIN_PERMISSION_DESCRIPTORS.map((perm) => {
                const lockedSuperOnly = perm.superAdminOnly && addRole !== 'super_admin';
                const checked =
                  addRole === 'super_admin' || addPermissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer ${
                      lockedSuperOnly
                        ? 'opacity-50 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={lockedSuperOnly || addRole === 'super_admin'}
                      onChange={() =>
                        togglePermissionInList(
                          addPermissions,
                          setAddPermissions,
                          perm.key,
                          addRole
                        )
                      }
                      className="mt-0.5"
                    />
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {perm.label}
                        {perm.superAdminOnly && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-bold">
                            Super Admin
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">{perm.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              disabled={isCreating}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isCreating}
              className="gap-2 bg-[#173D70] hover:bg-[#112e55] text-white"
            >
              {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Administrator
            </Button>
          </div>
        </form>
      </Dialog>

      {/* View Details Modal */}
      <Dialog
        isOpen={!!viewAdmin}
        onClose={() => setViewAdmin(null)}
        title={viewAdmin ? viewAdmin.name : 'Administrator Details'}
        description="Account metadata, authentication readiness, and effective module permissions."
        className="max-w-xl"
      >
        {viewAdmin && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Email</div>
                <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5 break-all">
                  {viewAdmin.email}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Mobile</div>
                <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                  {viewAdmin.phone || 'Not provided'}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Role</div>
                <div className="mt-1">{renderRoleBadge(viewAdmin.role)}</div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Status</div>
                <div className="mt-1">{renderStatusBadge(viewAdmin.status)}</div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Google Sign-In</div>
                <div className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {viewAdmin.google_id_linked ? 'Linked & Verified' : 'Pending first Google sign-in'}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Last Login</div>
                <div className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {viewAdmin.last_login_at ? formatDateKolkata(viewAdmin.last_login_at) : 'Never'}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Effective Permissions ({viewAdmin.effective_permissions.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {viewAdmin.effective_permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {ADMIN_PERMISSION_DESCRIPTORS.find((d) => d.key === perm)?.label || perm}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" onClick={() => setViewAdmin(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Edit Profile Modal */}
      <Dialog
        isOpen={!!editAdmin}
        onClose={() => {
          if (!isSavingEdit) setEditAdmin(null);
        }}
        title="Edit Administrator Profile"
        description="Update administrator identity fields or role."
      >
        {editAdmin && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            {editError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {editError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Email Address
              </label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Admin Role
              </label>
              <select
                value={editRole}
                disabled={Number(editAdmin.id) === Number(currentUserId)}
                onChange={(e) => setEditRole(e.target.value as AdminRole)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
              >
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
              {Number(editAdmin.id) === Number(currentUserId) && (
                <p className="text-[11px] text-slate-500">
                  Your own Super Admin role cannot be demoted here.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                disabled={isSavingEdit}
                onClick={() => setEditAdmin(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingEdit}
                className="gap-2 bg-[#173D70] hover:bg-[#112e55] text-white"
              >
                {isSavingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Profile
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Manage Permissions Modal */}
      <Dialog
        isOpen={!!permAdmin}
        onClose={() => {
          if (!isSavingPerms) setPermAdmin(null);
        }}
        title={permAdmin ? `Manage Permissions: ${permAdmin.name}` : 'Manage Permissions'}
        description="Configure which Admin Center modules this administrator can access."
        className="max-w-2xl"
      >
        {permAdmin && (
          <div className="space-y-4">
            {permError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {permError}
              </div>
            )}

            {permAdmin.role === 'super_admin' && (
              <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-xs text-purple-800">
                Super Admins always retain full access across all administrative modules, including Admin Management.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {ADMIN_PERMISSION_DESCRIPTORS.map((perm) => {
                const locked =
                  permAdmin.role === 'super_admin' || Boolean(perm.superAdminOnly);
                const checked =
                  permAdmin.role === 'super_admin' || selectedPerms.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs ${
                      locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    } border-slate-200 dark:border-slate-800`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={locked}
                      onChange={() =>
                        togglePermissionInList(
                          selectedPerms,
                          setSelectedPerms,
                          perm.key,
                          permAdmin.role
                        )
                      }
                      className="mt-0.5"
                    />
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {perm.label}
                      </div>
                      <div className="text-[11px] text-slate-500">{perm.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                disabled={isSavingPerms}
                onClick={() => setPermAdmin(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSavingPerms || permAdmin.role === 'super_admin'}
                onClick={handleSavePermissions}
                className="gap-2 bg-[#173D70] hover:bg-[#112e55] text-white"
              >
                {isSavingPerms && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Permissions
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={
          statusTarget?.status === 'active'
            ? `Deactivate ${statusTarget.name}?`
            : `Activate ${statusTarget?.name}?`
        }
        description={
          statusTarget?.status === 'active'
            ? 'Deactivating this administrator immediately blocks login access and revokes all active refresh tokens.'
            : 'Activating this administrator restores Admin Center login and assigned permissions.'
        }
        confirmLabel={statusTarget?.status === 'active' ? 'Deactivate Admin' : 'Activate Admin'}
        variant={statusTarget?.status === 'active' ? 'danger' : 'default'}
        isLoading={isUpdatingStatus}
        onConfirm={handleConfirmStatusChange}
      />

      {/* Send Invitation / Reset Confirmation */}
      <ConfirmDialog
        isOpen={!!inviteTarget}
        onClose={() => setInviteTarget(null)}
        title={
          inviteTarget?.purpose === 'password_reset'
            ? 'Send Password / Access Reset Link?'
            : 'Send Onboarding Invitation Email?'
        }
        description={
          inviteTarget
            ? `Generate a single-use 24-hour secure token for ${inviteTarget.admin.email} and queue onboarding instructions.`
            : ''
        }
        confirmLabel="Send Invitation"
        variant="default"
        isLoading={isSendingInvite}
        onConfirm={handleConfirmInvite}
      />
    </div>
  );
}
