'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  FileText,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  DashboardHeading,
  DashboardSection,
  StatCard,
  StatsGrid,
} from '@/components/dashboard';
import { Badge } from '@/components/ui/badge';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CertificateLedgerTab } from '@/components/admin/certificates/CertificateLedgerTab';
import { CourseMappingsTab } from '@/components/admin/certificates/CourseMappingsTab';
import { CreateManualCertificateModal } from '@/components/admin/certificates/CreateManualCertificateModal';
import { TemplatesTab } from '@/components/admin/certificates/TemplatesTab';
import { canUserAccessAdminModule } from '@/lib/admin/permissions';
import {
  fetchAdminCertificateStats,
  fetchAdminCertificatesLedger,
} from '@/lib/api/admin-certificates';
import { formatDateKolkata } from '@/lib/utils';
import type {
  AdminCertificateItem,
  AdminCertificateStatsSummary,
} from '@/types/admin-certificate';
import type { UserProfile } from '@/types/auth';

export interface AdminCertificatesDashboardClientProps {
  user: Pick<UserProfile, 'id' | 'role' | 'permissions'>;
}

export function AdminCertificatesDashboardClient({
  user,
}: AdminCertificatesDashboardClientProps) {
  const hasPermission = canUserAccessAdminModule(user, 'certificates');

  const [activeTab, setActiveTab] = useState<'overview' | 'templates' | 'mappings' | 'ledger'>('overview');
  const [stats, setStats] = useState<AdminCertificateStatsSummary | null>(null);
  const [recentItems, setRecentItems] = useState<AdminCertificateItem[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [ledgerRefreshKey, setLedgerRefreshKey] = useState<number>(0);

  const loadDashboardOverview = useCallback(async () => {
    if (!hasPermission) {
      setIsLoadingStats(false);
      return;
    }

    setIsLoadingStats(true);
    try {
      const [summaryRes, recentRes] = await Promise.allSettled([
        fetchAdminCertificateStats(),
        fetchAdminCertificatesLedger({ page: 1, limit: 6 }),
      ]);
      if (summaryRes.status === 'fulfilled') {
        setStats(summaryRes.value);
      } else {
        setStats(null);
      }
      if (recentRes.status === 'fulfilled') {
        setRecentItems(recentRes.value.items || []);
      }
    } finally {
      setIsLoadingStats(false);
    }
  }, [hasPermission]);

  useEffect(() => {
    loadDashboardOverview();
  }, [loadDashboardOverview]);

  if (!hasPermission) {
    return (
      <div className="space-y-6">
        <DashboardHeading
          title="Certificates & Templates"
          description="Manage dynamic PDFKit certificate templates, course mappings, and issued records."
        />
        <ErrorState
          title="Access Restricted"
          description="Your administrator account does not include the 'certificates' module permission. Contact a Super Admin if you need access."
        >
          <Link href="/admin/dashboard">
            <Button size="sm" variant="outline">
              Return to Admin Dashboard
            </Button>
          </Link>
        </ErrorState>
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <Breadcrumbs
        items={[
          { label: 'Admin Center', href: '/admin/dashboard' },
          { label: 'Certificates Management' },
        ]}
        showHome
        homeHref="/admin/dashboard"
      />

      <DashboardHeading
        eyebrow="Credential Management"
        title="Dynamic Certificate Operations"
        description="Design PDFKit certificate templates, manage version publishing, map templates to courses, and oversee issued certificates."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="h-9 gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>+ Create Certificate</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadDashboardOverview}
              disabled={isLoadingStats}
              className="h-9 gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStats ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh Summary</span>
            </Button>
          </div>
        }
      />

      {/* Verified Backend Metrics */}
      <StatsGrid columns={3} isLoading={isLoadingStats} loadingCount={6}>
        <StatCard
          title="Total Issued"
          value={stats?.totalIssued !== null && stats?.totalIssued !== undefined ? stats.totalIssued : 'Unavailable'}
          icon={Award}
          description="All certificates in ledger"
        />
        <StatCard
          title="Active Certificates"
          value={stats?.activeCount !== null && stats?.activeCount !== undefined ? stats.activeCount : 'Unavailable'}
          icon={CheckCircle2}
          description="Currently valid credentials"
        />
        <StatCard
          title="Revoked"
          value={stats?.revokedCount !== null && stats?.revokedCount !== undefined ? stats.revokedCount : 'Unavailable'}
          icon={ShieldAlert}
          description="Invalidated certificates"
        />
        <StatCard
          title="Reissued"
          value={stats?.reissuedCount !== null && stats?.reissuedCount !== undefined ? stats.reissuedCount : 'Unavailable'}
          icon={RotateCcw}
          description="Records with rotated tokens"
        />
        <StatCard
          title="Templates"
          value={stats?.templatesCount !== null && stats?.templatesCount !== undefined ? stats.templatesCount : 'Unavailable'}
          icon={FileText}
          description="Configured certificate templates"
        />
        <StatCard
          title="Active Course Mappings"
          value={
            stats?.activeMappingsCount !== null && stats?.activeMappingsCount !== undefined
              ? stats.activeMappingsCount
              : 'Unavailable'
          }
          icon={Link2}
          description="Courses with explicit rules"
        />
      </StatsGrid>

      <Tabs
        value={activeTab}
        defaultValue="overview"
        onValueChange={(v) => setActiveTab(v as typeof activeTab)}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="overview">Overview &amp; Recent Activity</TabsTrigger>
          <TabsTrigger value="templates">Certificate Templates</TabsTrigger>
          <TabsTrigger value="mappings">Course Mappings</TabsTrigger>
          <TabsTrigger value="ledger">Certificate Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <DashboardSection
            title="Recent Certificate Activity"
            description="Latest issued, reissued, and revoked certificates retrieved directly from the backend ledger."
            variant="card"
            action={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab('ledger')}
                className="gap-1.5"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Full Ledger</span>
              </Button>
            }
          >
            {recentItems.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-4">
                No recent certificate activity found yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentItems.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={item.status === 'revoked' ? 'destructive' : 'success'}
                          className="capitalize"
                        >
                          {item.status}
                        </Badge>
                        {item.issuance_mode && (
                          <Badge variant="outline" className="capitalize">
                            {item.issuance_mode}
                          </Badge>
                        )}
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {item.certificate_number}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-slate-900 dark:text-white truncate">
                        {item.student_name_snapshot} — {item.course_name_snapshot}
                      </p>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {formatDateKolkata(item.last_reissued_at || item.revoked_at || item.issued_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DashboardSection>
        </TabsContent>

        <TabsContent value="templates">
          <TemplatesTab onMutated={loadDashboardOverview} />
        </TabsContent>

        <TabsContent value="mappings">
          <CourseMappingsTab onMutated={loadDashboardOverview} />
        </TabsContent>

        <TabsContent value="ledger">
          <CertificateLedgerTab
            isReadOnly={false}
            refreshTrigger={ledgerRefreshKey}
            onRequestCreate={() => setIsCreateModalOpen(true)}
            onMutated={loadDashboardOverview}
          />
        </TabsContent>
      </Tabs>

      <CreateManualCertificateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={async () => {
          setLedgerRefreshKey((prev) => prev + 1);
          await loadDashboardOverview();
          setActiveTab('ledger');
        }}
      />
    </div>
  );
}

export default AdminCertificatesDashboardClient;
