'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  RefreshCw,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ban,
} from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  fetchNotificationSettings,
  updateNotificationSetting,
  fetchNotificationLogs,
  retryNotificationLog,
  type NotificationSettingItem,
  type NotificationLogItem,
  type NotificationSummaryCounts,
} from '@/lib/api/notifications';
import { formatDateKolkata, getErrorMessage } from '@/lib/utils';

const LOGS_PAGE_SIZE = 20;

export default function AdminNotificationsPage() {
  const [activeTab, setActiveTab] = useState<'settings' | 'logs'>('logs');

  // Settings state
  const [settings, setSettings] = useState<NotificationSettingItem[]>([]);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [updatingEventType, setUpdatingEventType] = useState<string | null>(null);

  // Logs state
  const [logs, setLogs] = useState<NotificationLogItem[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [summary, setSummary] = useState<NotificationSummaryCounts>({
    total: 0,
    delivered: 0,
    pending: 0,
    failed: 0,
    skipped: 0,
  });
  const [eventTypes, setEventTypes] = useState<string[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // Filters
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [recipientRoleFilter, setRecipientRoleFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [detailLog, setDetailLog] = useState<NotificationLogItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  async function loadSettings() {
    try {
      setIsLoadingSettings(true);
      setError(null);
      const data = await fetchNotificationSettings();
      setSettings(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notification settings'));
    } finally {
      setIsLoadingSettings(false);
    }
  }

  const loadLogs = useCallback(async () => {
    try {
      setIsLoadingLogs(true);
      setError(null);
      const res = await fetchNotificationLogs({
        channel: channelFilter,
        status: statusFilter,
        eventType: eventTypeFilter,
        recipientRole: recipientRoleFilter,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        search: debouncedSearch || undefined,
        limit: LOGS_PAGE_SIZE,
        offset: (page - 1) * LOGS_PAGE_SIZE,
      });
      setLogs(res.logs || []);
      setLogsTotal(res.total || 0);
      if (res.summary) setSummary(res.summary);
      if (Array.isArray(res.eventTypes)) setEventTypes(res.eventTypes);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load delivery logs'));
    } finally {
      setIsLoadingLogs(false);
    }
  }, [
    channelFilter,
    statusFilter,
    eventTypeFilter,
    recipientRoleFilter,
    fromDate,
    toDate,
    debouncedSearch,
    page,
  ]);

  useEffect(() => {
    if (activeTab === 'settings') {
      loadSettings();
    } else {
      loadLogs();
    }
  }, [activeTab, loadLogs]);

  async function handleToggle(setting: NotificationSettingItem, key: keyof NotificationSettingItem) {
    try {
      setUpdatingEventType(setting.event_type);
      const updatedVal = !setting[key];
      const res = await updateNotificationSetting(setting.event_type, {
        [key]: updatedVal,
      });

      setSettings((prev) => prev.map((s) => (s.event_type === setting.event_type ? res : s)));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update notification setting'));
    } finally {
      setUpdatingEventType(null);
    }
  }

  async function handleRetry(logId: number) {
    try {
      setRetryingId(logId);
      setError(null);
      setSuccessBanner(null);
      await retryNotificationLog(logId);
      setSuccessBanner(`Notification #${logId} re-queued for delivery.`);
      await loadLogs();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to retry notification'));
    } finally {
      setRetryingId(null);
    }
  }

  function resetAllFilters() {
    setChannelFilter('all');
    setStatusFilter('all');
    setEventTypeFilter('all');
    setRecipientRoleFilter('all');
    setFromDate('');
    setToDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  }

  function formatEventName(type?: string | null) {
    if (!type) return 'System Event';
    return type
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  function formatRoleLabel(role?: string | null) {
    if (!role) return null;
    return role
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  function getChannelBadgeClasses(channel: NotificationLogItem['channel']) {
    switch (channel) {
      case 'email':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
      case 'sms':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
      case 'whatsapp':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
      default:
        return 'bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300';
    }
  }

  function getStatusLabel(status: NotificationLogItem['status']) {
    switch (status) {
      case 'sent':
        return 'DELIVERED';
      case 'queued':
        return 'PENDING';
      case 'processing':
        return 'PROCESSING';
      case 'skipped':
        return 'SKIPPED';
      case 'failed':
        return 'FAILED';
      default:
        return String(status).toUpperCase();
    }
  }

  function getStatusBadgeClasses(status: NotificationLogItem['status']) {
    switch (status) {
      case 'sent':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
      case 'failed':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300';
      case 'processing':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
      case 'skipped':
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      default:
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
    }
  }

  const totalPages = Math.max(1, Math.ceil(logsTotal / LOGS_PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Centralized Notifications Hub</h1>
          <p className="text-sm text-muted-foreground">
            Monitor multi-channel delivery logs, inspect actionable error states, and manage event routing policies.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex rounded-lg border bg-muted p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'logs'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Delivery Logs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'settings'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Settings Matrix
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {successBanner && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 p-3.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>{successBanner}</span>
          <button type="button" onClick={() => setSuccessBanner(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: SETTINGS MATRIX */}
      {activeTab === 'settings' && (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          {isLoadingSettings ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th className="px-6 py-4">Business Event</th>
                    <th className="px-4 py-4 text-center">Email</th>
                    <th className="px-4 py-4 text-center">SMS</th>
                    <th className="px-4 py-4 text-center">WhatsApp</th>
                    <th className="px-4 py-4 text-center">In-App</th>
                    <th className="px-4 py-4 text-center">Super Admin</th>
                    <th className="px-4 py-4 text-center">Counsellor</th>
                    <th className="px-4 py-4 text-center">Instructor</th>
                    <th className="px-4 py-4 text-center">Student</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {settings.map((s) => {
                    const isBusy = updatingEventType === s.event_type;
                    return (
                      <tr key={s.id} className="hover:bg-muted/30">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-foreground">{formatEventName(s.event_type)}</div>
                          <div className="text-xs text-muted-foreground font-mono">{s.event_type}</div>
                        </td>

                        {(
                          [
                            'email_enabled',
                            'sms_enabled',
                            'whatsapp_enabled',
                            'inapp_enabled',
                            'notify_super_admin',
                            'notify_counsellor',
                            'notify_instructor',
                            'notify_student',
                          ] as const
                        ).map((key) => (
                          <td key={key} className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              disabled={isBusy}
                              checked={Boolean(s[key])}
                              onChange={() => handleToggle(s, key)}
                              className="h-4 w-4 rounded border text-primary focus:ring-primary"
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DELIVERY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          {/* Summary Cards backed by real DB counts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total Notifications</span>
                <Bell className="w-4 h-4 text-slate-400" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-foreground">{summary.total}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Delivered</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-emerald-600">{summary.delivered}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Pending</span>
                <Clock className="w-4 h-4 text-blue-600" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-blue-600">{summary.pending}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Failed</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-rose-600">{summary.failed}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Skipped</span>
                <Ban className="w-4 h-4 text-slate-500" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-slate-600 dark:text-slate-300">
                {summary.skipped}
              </div>
            </div>
          </div>

          {/* Comprehensive Responsive Filter Bar */}
          <div className="w-full flex flex-col gap-3 p-4 rounded-xl border bg-card shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[220px] sm:max-w-xs">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search recipient, name, or reason..."
                  className="h-9 w-full rounded-md border bg-background pl-9 pr-8 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear log search"
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter by channel"
                value={channelFilter}
                onChange={(e) => {
                  setChannelFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Channels</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="inapp">In-App</option>
              </select>

              <select
                aria-label="Filter by delivery status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Statuses</option>
                <option value="delivered">Delivered</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="skipped">Skipped</option>
              </select>

              <select
                aria-label="Filter by event type"
                value={eventTypeFilter}
                onChange={(e) => {
                  setEventTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-xs max-w-[200px] focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Event Types</option>
                {eventTypes.map((et) => (
                  <option key={et} value={et}>
                    {formatEventName(et)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by recipient role"
                value={recipientRoleFilter}
                onChange={(e) => {
                  setRecipientRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="counsellor">Counsellor</option>
                <option value="instructor">Instructor</option>
                <option value="student">Student</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground font-medium">Date Range:</span>
                <input
                  type="date"
                  aria-label="From date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border bg-background px-2 text-xs"
                />
                <span className="text-muted-foreground">to</span>
                <input
                  type="date"
                  aria-label="To date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border bg-background px-2 text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={loadLogs}
                  disabled={isLoadingLogs}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            {isLoadingLogs ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center">
                <Bell className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
                <h3 className="mt-4 text-lg font-semibold text-foreground">No Delivery Logs Found</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Adjust filters or wait for new platform events to trigger notifications.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3.5">Notification</th>
                      <th className="px-5 py-3.5">Recipient</th>
                      <th className="px-5 py-3.5">Event</th>
                      <th className="px-5 py-3.5">Channel</th>
                      <th className="px-5 py-3.5">Delivery Status</th>
                      <th className="px-5 py-3.5">Created / Sent</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-muted/30 align-top">
                        {/* 1. Notification */}
                        <td className="px-5 py-4 max-w-xs">
                          <div className="font-mono text-xs font-semibold text-muted-foreground">
                            #{log.id}
                          </div>
                          <div className="mt-0.5 text-xs sm:text-sm font-medium text-foreground line-clamp-2">
                            {log.title || formatEventName(log.event_type || log.type)}
                          </div>
                        </td>

                        {/* 2. Recipient */}
                        <td className="px-5 py-4 max-w-xs">
                          {log.recipient_name && (
                            <div className="font-semibold text-xs sm:text-sm text-foreground">
                              {log.recipient_name}
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground break-all">
                            {log.recipient}
                          </div>
                          {log.recipient_role && (
                            <span className="mt-1 inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                              {formatRoleLabel(log.recipient_role)}
                            </span>
                          )}
                        </td>

                        {/* 3. Event */}
                        <td className="px-5 py-4 text-xs">
                          <div className="font-medium text-foreground">
                            {formatEventName(log.event_type || log.type)}
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                            {log.event_type || log.type}
                          </div>
                        </td>

                        {/* 4. Channel */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold uppercase ${getChannelBadgeClasses(
                              log.channel
                            )}`}
                          >
                            {log.channel}
                          </span>
                        </td>

                        {/* 5. Delivery Status */}
                        <td className="px-5 py-4 max-w-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClasses(
                                log.status
                              )}`}
                            >
                              {getStatusLabel(log.status)}
                            </span>
                            <span className="text-[11px] font-mono text-muted-foreground">
                              {log.retry_count}/{log.max_retries}
                            </span>
                            {log.status === 'failed' && log.failure_type && (
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  log.failure_type === 'permanent'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                }`}
                              >
                                {log.failure_type === 'permanent' ? 'Permanent' : 'Temporary'}
                              </span>
                            )}
                          </div>
                          {log.error_message && (
                            <div className="text-xs text-rose-700 dark:text-rose-300 mt-1.5 leading-snug">
                              {log.error_message}
                            </div>
                          )}
                        </td>

                        {/* 6. Created / Sent */}
                        <td className="px-5 py-4 text-xs text-muted-foreground whitespace-nowrap">
                          <div>Created: {formatDateKolkata(log.created_at)}</div>
                          <div className="mt-0.5">
                            Sent:{' '}
                            {log.sent_at ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                {formatDateKolkata(log.sent_at)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </div>
                        </td>

                        {/* 7. Actions */}
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setDetailLog(log)}
                              className="h-7 px-2 text-xs"
                              title="View notification details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            {(log.status === 'failed' || log.status === 'skipped') && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={retryingId === log.id}
                                onClick={() => handleRetry(log.id)}
                                className="h-7 px-2.5 text-xs font-semibold text-primary"
                              >
                                {retryingId === log.id ? 'Retrying...' : 'Retry'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {logsTotal > LOGS_PAGE_SIZE && (
              <div className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
                <span>
                  Page {page} of {totalPages} ({logsTotal} matching notifications)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoadingLogs}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || isLoadingLogs}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium hover:bg-muted disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sanitized Notification Details Dialog */}
      <Dialog
        isOpen={Boolean(detailLog)}
        onClose={() => setDetailLog(null)}
        title={detailLog ? `Notification #${detailLog.id}` : 'Notification Details'}
        description={detailLog ? formatEventName(detailLog.event_type || detailLog.type) : ''}
      >
        {detailLog && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 space-y-2">
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Title:</strong>{' '}
                <span>{detailLog.title || '—'}</span>
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Recipient:</strong>{' '}
                <span>
                  {detailLog.recipient_name ? `${detailLog.recipient_name} — ` : ''}
                  {detailLog.recipient}
                </span>
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Recipient Role:</strong>{' '}
                <span>{formatRoleLabel(detailLog.recipient_role) || 'Not specified'}</span>
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Channel / Status:</strong>{' '}
                <span className="uppercase">
                  {detailLog.channel} • {getStatusLabel(detailLog.status)} (Attempts:{' '}
                  {detailLog.retry_count}/{detailLog.max_retries})
                </span>
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Created:</strong>{' '}
                <span>{formatDateKolkata(detailLog.created_at)}</span>
              </div>
              <div>
                <strong className="text-slate-700 dark:text-slate-200">Delivered At:</strong>{' '}
                <span>{detailLog.sent_at ? formatDateKolkata(detailLog.sent_at) : '—'}</span>
              </div>
            </div>

            {detailLog.error_message && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 space-y-1.5">
                <div className="font-semibold text-rose-800 dark:text-rose-300">
                  Delivery Issue ({detailLog.failure_type || 'status'})
                </div>
                <p className="text-rose-700 dark:text-rose-300">{detailLog.error_message}</p>
                {detailLog.diagnostic_detail && (
                  <p className="font-mono text-[11px] text-rose-600/90 dark:text-rose-400 break-words pt-1 border-t border-rose-200/70 dark:border-rose-900">
                    Sanitized diagnostic: {detailLog.diagnostic_detail}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setDetailLog(null)}>
                Close
              </Button>
              {(detailLog.status === 'failed' || detailLog.status === 'skipped') && (
                <Button
                  type="button"
                  size="sm"
                  disabled={retryingId === detailLog.id}
                  onClick={async () => {
                    const id = detailLog.id;
                    setDetailLog(null);
                    await handleRetry(id);
                  }}
                  className="bg-teal-600 hover:bg-teal-700 text-white"
                >
                  Retry Delivery
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
