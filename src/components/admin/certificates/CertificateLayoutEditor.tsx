'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  CopyPlus,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Plus,
  QrCode,
  Save,
  Send,
  Square,
  Trash2,
  Type,
  UploadCloud,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import {
  createTemplateDraftVersion,
  extractSafeAdminError,
  fetchDirectorSignatureStatus,
  previewTemplateVersionPdf,
  publishTemplateVersion,
  updateTemplateDraftVersion,
  uploadCertificateAsset,
} from '@/lib/api/admin-certificates';
import { DirectorSignatureCard } from '@/components/admin/certificates/DirectorSignatureCard';
import {
  CANVAS_BG_FILL_ELEMENT_ID,
  createNewElement,
  getCanvasBackgroundColor,
  PAGE_DIMENSIONS_BY_ORIENTATION,
  PLACEHOLDER_OPTIONS,
  resolveSampleTextForCanvas,
  setCanvasBackgroundColor,
  SUPPORTED_FONT_FAMILIES,
  switchLayoutOrientation,
  validateCertificateAssetFile,
  validateLayoutConfig,
} from '@/lib/certificates/layout-editor';
import { formatDateKolkata } from '@/lib/utils';
import type {
  CertificateImageElement,
  CertificateLayoutConfig,
  CertificateLayoutElement,
  CertificateOrientation,
  DirectorSignatureAssetStatus,
  CertificatePlaceholderKey,
  CertificateShapeElement,
  CertificateTemplateDetails,
  CertificateTemplateVersionItem,
  CertificateTextOrPlaceholderElement,
} from '@/types/admin-certificate';

export interface CertificateLayoutEditorProps {
  template: CertificateTemplateDetails;
  version: CertificateTemplateVersionItem;
  onBack: () => void;
  onVersionSaved: (updated: CertificateTemplateVersionItem) => void;
  onVersionCloned: (newDraft: CertificateTemplateVersionItem) => void;
  onVersionPublished: () => void;
}

function getDefaultSelectedIndex(elements: CertificateLayoutElement[]): number | 'qr' {
  const firstTextIdx = elements.findIndex((el) => el.type === 'text' || el.type === 'placeholder');
  if (firstTextIdx >= 0) return firstTextIdx;
  return elements.length > 0 ? 0 : 'qr';
}

export function CertificateLayoutEditor({
  template,
  version,
  onBack,
  onVersionSaved,
  onVersionCloned,
  onVersionPublished,
}: CertificateLayoutEditorProps) {
  const { toast } = useToast();
  const isEditable = version.publication_status === 'draft';

  const [layout, setLayout] = useState<CertificateLayoutConfig>(() =>
    structuredClone(version.layout_config_json)
  );
  const [selectedIndex, setSelectedIndex] = useState<number | 'qr' | null>(() =>
    getDefaultSelectedIndex(version.layout_config_json.elements)
  );
  const [viewMode, setViewMode] = useState<'canvas' | 'pdf'>('canvas');
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string>('');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState<boolean>(false);
  const [isCloningDraft, setIsCloningDraft] = useState<boolean>(false);
  const [isUploadingAsset, setIsUploadingAsset] = useState<boolean>(false);
  const [assetUploadError, setAssetUploadError] = useState<string>('');
  const [serverError, setServerError] = useState<string>('');

  const [sampleOverrides, setSampleOverrides] = useState({
    student_name: 'Aarav Sharma',
    course_name: 'Full Stack Web Engineering',
    instructor_name: 'Dr. Priya Verma',
    organization_name: 'Vidyarthiwala',
    certificate_type: 'Certificate of Completion',
  });

  const bgUploadInputRef = useRef<HTMLInputElement | null>(null);
  const elementUploadInputRef = useRef<HTMLInputElement | null>(null);
  const newImageUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [directorSigStatus, setDirectorSigStatus] = useState<DirectorSignatureAssetStatus | null>(null);
  const [sigImgFailed, setSigImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchDirectorSignatureStatus()
      .then((stat) => {
        if (active) {
          setDirectorSigStatus(stat);
          setSigImgFailed(false);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Synchronize layout when switching versions
  useEffect(() => {
    setLayout(structuredClone(version.layout_config_json));
    setSelectedIndex(getDefaultSelectedIndex(version.layout_config_json.elements));
    setIsDirty(false);
    setServerError('');
    setPreviewError('');
    setViewMode('canvas');
  }, [version]);

  // Revoke any temporary object URL on replace or unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current && typeof window !== 'undefined') {
        window.URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const updatePreviewUrlSafely = useCallback((nextUrl: string | null) => {
    if (previewUrlRef.current && typeof window !== 'undefined') {
      window.URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }, []);

  const pageSpec =
    PAGE_DIMENSIONS_BY_ORIENTATION[layout.orientation] || PAGE_DIMENSIONS_BY_ORIENTATION.landscape;
  const validation = useMemo(() => validateLayoutConfig(layout), [layout]);
  const canvasBgColor = useMemo(() => getCanvasBackgroundColor(layout), [layout]);

  const applyLayoutMutation = useCallback(
    (updater: (prev: CertificateLayoutConfig) => CertificateLayoutConfig) => {
      if (!isEditable) return;
      setLayout((prev) => updater(prev));
      setIsDirty(true);
      setServerError('');
    },
    [isEditable]
  );

  const selectedElement =
    typeof selectedIndex === 'number' ? layout.elements[selectedIndex] || null : null;

  const updateSelectedElement = (patch: Partial<CertificateLayoutElement>) => {
    if (typeof selectedIndex !== 'number' || !isEditable) return;
    applyLayoutMutation((prev) => {
      const next = [...prev.elements];
      const current = next[selectedIndex];
      if (!current) return prev;
      next[selectedIndex] = { ...current, ...patch } as CertificateLayoutElement;
      return { ...prev, elements: next };
    });
  };

  const removeSelectedElement = () => {
    if (typeof selectedIndex !== 'number' || !isEditable) return;
    applyLayoutMutation((prev) => ({
      ...prev,
      elements: prev.elements.filter((_, idx) => idx !== selectedIndex),
    }));
    setSelectedIndex(null);
  };

  const moveSelectedElement = (direction: -1 | 1) => {
    if (typeof selectedIndex !== 'number' || !isEditable) return;
    const targetIdx = selectedIndex + direction;
    if (targetIdx < 0 || targetIdx >= layout.elements.length) return;
    applyLayoutMutation((prev) => {
      const next = [...prev.elements];
      const [moved] = next.splice(selectedIndex, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, elements: next };
    });
    setSelectedIndex(targetIdx);
  };

  const handleUploadAsset = async (
    file: File | undefined,
    target: 'background' | 'replace-selected' | 'add-image'
  ) => {
    if (!file || !isEditable) return;
    setAssetUploadError('');

    const check = validateCertificateAssetFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.valid) {
      setAssetUploadError(check.error || 'Unsupported certificate image asset.');
      toast({
        type: 'error',
        title: 'Invalid Asset File',
        message: check.error || 'Only PNG and JPEG files up to 5 MB are supported.',
      });
      return;
    }

    setIsUploadingAsset(true);
    try {
      const uploaded = await uploadCertificateAsset(file);
      if (target === 'background') {
        applyLayoutMutation((prev) => ({
          ...prev,
          background: { asset_path: uploaded.path, opacity: prev.background?.opacity ?? 1 },
        }));
      } else if (target === 'replace-selected' && selectedElement?.type === 'image') {
        updateSelectedElement({ asset_path: uploaded.path });
      } else if (target === 'add-image') {
        const imgEl = createNewElement('image', layout.orientation, uploaded.path);
        applyLayoutMutation((prev) => ({
          ...prev,
          elements: [...prev.elements, imgEl],
        }));
        setSelectedIndex(layout.elements.length);
      }

      toast({
        type: 'success',
        title: 'Asset Uploaded',
        message: 'Image validated and linked to your draft layout.',
      });
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setAssetUploadError(msg);
      toast({
        type: 'error',
        title: 'Asset Upload Failed',
        message: msg,
      });
    } finally {
      setIsUploadingAsset(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (isPreviewLoading) return;
    setPreviewError('');

    if (!validation.valid) {
      setPreviewError(validation.errors[0]);
      return;
    }

    setIsPreviewLoading(true);
    try {
      const { objectUrl } = await previewTemplateVersionPdf(template.id, version.id, {
        ...sampleOverrides,
        ...(isEditable ? { layout_config_json: layout } : {}),
      });
      updatePreviewUrlSafely(objectUrl);
      setViewMode('pdf');
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setPreviewError(msg);
      toast({
        type: 'error',
        title: 'Preview Failed',
        message: msg,
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!isEditable || isSaving) return;
    setServerError('');

    if (!validation.valid) {
      setServerError(validation.errors[0]);
      return;
    }

    setIsSaving(true);
    try {
      const saved = await updateTemplateDraftVersion(template.id, version.id, {
        layout_config_json: layout,
      });
      setIsDirty(false);
      toast({
        type: 'success',
        title: 'Draft Saved',
        message: `Saved v${saved.version_number} without altering the active published version.`,
      });
      onVersionSaved(saved);
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setServerError(msg);
      toast({
        type: 'error',
        title: 'Could Not Save Draft',
        message: msg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishConfirm = async () => {
    if (!isEditable || isPublishing) return;
    setServerError('');

    if (!validation.valid) {
      setIsPublishDialogOpen(false);
      setServerError(validation.errors[0]);
      return;
    }

    setIsPublishing(true);
    try {
      // Save unsaved edits before publishing so published snapshot matches current editor canvas
      if (isDirty) {
        await updateTemplateDraftVersion(template.id, version.id, {
          layout_config_json: layout,
        });
        setIsDirty(false);
      }

      await publishTemplateVersion(template.id, version.id, true);
      setIsPublishDialogOpen(false);
      toast({
        type: 'success',
        title: 'Template Version Published',
        message: `${template.name} v${version.version_number} is now published and active.`,
      });
      onVersionPublished();
    } catch (err) {
      const msg = extractSafeAdminError(err);
      setServerError(msg);
      setIsPublishDialogOpen(false);
      toast({
        type: 'error',
        title: 'Publish Failed',
        message: msg,
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCloneAsDraft = async () => {
    if (isCloningDraft) return;
    setIsCloningDraft(true);
    try {
      const newDraft = await createTemplateDraftVersion(template.id, {
        base_version_id: version.id,
      });
      toast({
        type: 'success',
        title: 'Draft Created',
        message: `Created editable draft v${newDraft.version_number} from v${version.version_number}.`,
      });
      onVersionCloned(newDraft);
    } catch (err) {
      toast({
        type: 'error',
        title: 'Could Not Create Draft',
        message: extractSafeAdminError(err),
      });
    } finally {
      setIsCloningDraft(false);
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      <DirectorSignatureCard
        compact
        onStatusChange={(next) => {
          setDirectorSigStatus(next);
          setSigImgFailed(false);
        }}
      />

      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBack}
            className="gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {template.name}
              </h2>
              <Badge variant="outline">v{version.version_number}</Badge>
              <Badge
                variant={
                  version.publication_status === 'published'
                    ? 'success'
                    : version.publication_status === 'draft'
                    ? 'warning'
                    : 'secondary'
                }
                className="capitalize"
              >
                {version.publication_status}
              </Badge>
              {isDirty && isEditable && (
                <Badge variant="primary">Unsaved edits</Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Engine: <code className="font-mono">pdfkit-qr-v1</code> · {pageSpec.label}
              {version.published_at ? ` · Published ${formatDateKolkata(version.published_at)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={isPreviewLoading}
            disabled={isPreviewLoading}
            onClick={handlePreviewPdf}
            className="gap-1.5"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>{isPreviewLoading ? 'Rendering PDF…' : 'Preview PDF'}</span>
          </Button>

          {isEditable ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={isSaving}
                disabled={isSaving || !validation.valid}
                onClick={handleSaveDraft}
                className="gap-1.5"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{isSaving ? 'Saving…' : 'Save Draft'}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isPublishing || !validation.valid}
                onClick={() => setIsPublishDialogOpen(true)}
                className="gap-1.5"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Publish v{version.version_number}</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="primary"
              isLoading={isCloningDraft}
              disabled={isCloningDraft}
              onClick={handleCloneAsDraft}
              className="gap-1.5"
            >
              <CopyPlus className="w-4 h-4" aria-hidden="true" />
              <span>Clone to Editable Draft</span>
            </Button>
          )}
        </div>
      </div>

      {/* Immutability Notice */}
      {!isEditable && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs sm:text-sm text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Immutable Version Snapshot</p>
            <p className="mt-0.5 opacity-90">
              Published and superseded versions cannot be edited directly so existing student certificates remain verifiable. Use &ldquo;Clone to Editable Draft&rdquo; to create a new draft revision.
            </p>
          </div>
        </div>
      )}

      {/* Validation / Server Error Banner */}
      {(serverError || !validation.valid || previewError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs sm:text-sm text-red-900 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200 space-y-1"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Layout &amp; Renderer Checks</span>
          </div>
          {serverError && <p>{serverError}</p>}
          {previewError && <p>{previewError}</p>}
          {validation.errors.map((err, i) => (
            <p key={i}>• {err}</p>
          ))}
        </div>
      )}

      {/* Responsive Split Workbench: Desktop Side-by-Side / Mobile Stacked */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Controls & Inspector */}
        <div className="xl:col-span-5 space-y-4 min-w-0">
          {/* Canvas & Orientation Settings */}
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#1B366D] dark:text-blue-400" aria-hidden="true" />
                <span>Canvas &amp; Page Setup</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tpl-orientation" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Page Orientation (A4)
                  </label>
                  <select
                    id="tpl-orientation"
                    disabled={!isEditable}
                    value={layout.orientation}
                    onChange={(e) =>
                      applyLayoutMutation((prev) =>
                        switchLayoutOrientation(prev, e.target.value as CertificateOrientation)
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    <option value="landscape">Landscape (842 × 595 pt)</option>
                    <option value="portrait">Portrait (595 × 842 pt)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tpl-bg-color" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Background Fill Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="tpl-bg-color"
                      type="color"
                      disabled={!isEditable}
                      value={canvasBgColor}
                      onChange={(e) =>
                        applyLayoutMutation((prev) => setCanvasBackgroundColor(prev, e.target.value))
                      }
                      className="h-9 w-11 rounded border border-slate-300 bg-transparent p-0.5 disabled:opacity-60"
                    />
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                      {canvasBgColor.toUpperCase()}
                    </span>
                    {isEditable && canvasBgColor.toUpperCase() !== '#FFFFFF' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          applyLayoutMutation((prev) => setCanvasBackgroundColor(prev, '#FFFFFF'))
                        }
                        className="h-7 px-2 text-[11px]"
                      >
                        Reset
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Background Asset Upload (PNG / JPEG only) */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Background Image (PNG/JPEG, max 5 MB)
                  </span>
                  {isEditable && (
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={bgUploadInputRef}
                        type="file"
                        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadAsset(file, 'background');
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUploadingAsset}
                        onClick={() => bgUploadInputRef.current?.click()}
                        className="h-7 text-xs gap-1"
                      >
                        <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{layout.background?.asset_path ? 'Replace' : 'Upload'}</span>
                      </Button>
                      {layout.background?.asset_path && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            applyLayoutMutation((prev) => ({ ...prev, background: null }))
                          }
                          className="h-7 px-2 text-xs text-red-600 hover:text-red-700"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                {layout.background?.asset_path && (
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    Linked asset ({Math.round((layout.background.opacity ?? 1) * 100)}% opacity)
                  </p>
                )}
                {assetUploadError && (
                  <p className="text-[11px] text-red-600 dark:text-red-400" role="alert">
                    {assetUploadError}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Add Supported Elements Palette */}
          {isEditable && (
            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold flex items-center justify-between gap-2">
                  <span>Elements ({layout.elements.length}/50)</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex('qr')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold border transition-colors ${
                      selectedIndex === 'qr'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>QR Block</span>
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const el = createNewElement('placeholder', layout.orientation);
                      applyLayoutMutation((prev) => ({ ...prev, elements: [...prev.elements, el] }));
                      setSelectedIndex(layout.elements.length);
                    }}
                    className="h-8 text-xs gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Placeholder</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const el = createNewElement('text', layout.orientation);
                      applyLayoutMutation((prev) => ({ ...prev, elements: [...prev.elements, el] }));
                      setSelectedIndex(layout.elements.length);
                    }}
                    className="h-8 text-xs gap-1"
                  >
                    <Type className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Text</span>
                  </Button>
                  <input
                    ref={newImageUploadInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handleUploadAsset(file, 'add-image');
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isUploadingAsset}
                    onClick={() => newImageUploadInputRef.current?.click()}
                    className="h-8 text-xs gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Logo / Seal / Signature</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const el = createNewElement('rect', layout.orientation);
                      applyLayoutMutation((prev) => ({ ...prev, elements: [...prev.elements, el] }));
                      setSelectedIndex(layout.elements.length);
                    }}
                    className="h-8 text-xs gap-1"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Border</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const el = createNewElement('line', layout.orientation);
                      applyLayoutMutation((prev) => ({ ...prev, elements: [...prev.elements, el] }));
                      setSelectedIndex(layout.elements.length);
                    }}
                    className="h-8 text-xs gap-1"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Divider</span>
                  </Button>
                </div>

                {/* Element Layer List */}
                <ul className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                  {layout.elements.map((el, idx) => {
                    const isSelected = selectedIndex === idx;
                    const summary =
                      el.type === 'placeholder'
                        ? `Placeholder: {{${el.placeholder_key}}}`
                        : el.type === 'text'
                        ? `Text: ${(el.text || '').slice(0, 28)}`
                        : el.type === 'image'
                        ? 'Image Asset (PNG/JPEG)'
                        : el.id === CANVAS_BG_FILL_ELEMENT_ID
                        ? 'Canvas Background Fill'
                        : `${el.type.toUpperCase()} Shape`;
                    return (
                      <li key={el.id || idx}>
                        <button
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
                            isSelected
                              ? 'bg-blue-50 font-semibold text-[#1B366D] dark:bg-blue-950/50 dark:text-blue-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="truncate">{summary}</span>
                          <span className="font-mono text-[10px] opacity-70 shrink-0">
                            {Math.round(el.x)},{Math.round(el.y)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Selected Element or QR Inspector */}
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center justify-between gap-2">
                <span>
                  {selectedIndex === 'qr'
                    ? 'QR Verification Block'
                    : selectedElement
                    ? `Inspect Element (${selectedElement.type})`
                    : 'Select an Element'}
                </span>
                {isEditable && typeof selectedIndex === 'number' && selectedElement && (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Move layer backward"
                      disabled={selectedIndex === 0}
                      onClick={() => moveSelectedElement(-1)}
                      className="h-7 w-7 p-0"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Move layer forward"
                      disabled={selectedIndex === layout.elements.length - 1}
                      onClick={() => moveSelectedElement(1)}
                      className="h-7 w-7 p-0"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Delete selected element"
                      onClick={removeSelectedElement}
                      className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {selectedIndex === 'qr' && (
                <div className="space-y-3">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      disabled={!isEditable}
                      checked={Boolean(layout.qr?.enabled)}
                      onChange={(e) =>
                        applyLayoutMutation((prev) => ({
                          ...prev,
                          qr: {
                            enabled: e.target.checked,
                            x: prev.qr?.x ?? pageSpec.widthPt - 132,
                            y: prev.qr?.y ?? pageSpec.heightPt - 132,
                            size: prev.qr?.size ?? 84,
                            dark_color: prev.qr?.dark_color ?? '#0F172A',
                            light_color: prev.qr?.light_color ?? '#FFFFFF',
                            quiet_zone_modules: prev.qr?.quiet_zone_modules ?? 2,
                            error_correction: prev.qr?.error_correction ?? 'M',
                          },
                        }))
                      }
                    />
                    <span>Enable Verification QR Code Block</span>
                  </label>

                  {layout.qr?.enabled && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <Input
                        label="X (pt)"
                        type="number"
                        disabled={!isEditable}
                        value={layout.qr.x}
                        onChange={(e) =>
                          applyLayoutMutation((prev) =>
                            prev.qr ? { ...prev, qr: { ...prev.qr, x: Number(e.target.value) } } : prev
                          )
                        }
                      />
                      <Input
                        label="Y (pt)"
                        type="number"
                        disabled={!isEditable}
                        value={layout.qr.y}
                        onChange={(e) =>
                          applyLayoutMutation((prev) =>
                            prev.qr ? { ...prev, qr: { ...prev.qr, y: Number(e.target.value) } } : prev
                          )
                        }
                      />
                      <Input
                        label="Size (pt)"
                        type="number"
                        min={36}
                        max={240}
                        disabled={!isEditable}
                        value={layout.qr.size}
                        onChange={(e) =>
                          applyLayoutMutation((prev) =>
                            prev.qr ? { ...prev, qr: { ...prev.qr, size: Number(e.target.value) } } : prev
                          )
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              {typeof selectedIndex === 'number' && selectedElement && (
                <div className="space-y-3">
                  {/* Position & Size Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Input
                      label="X (pt)"
                      type="number"
                      disabled={!isEditable}
                      value={selectedElement.x}
                      onChange={(e) => updateSelectedElement({ x: Number(e.target.value) })}
                    />
                    <Input
                      label="Y (pt)"
                      type="number"
                      disabled={!isEditable}
                      value={selectedElement.y}
                      onChange={(e) => updateSelectedElement({ y: Number(e.target.value) })}
                    />
                    {selectedElement.type !== 'line' ? (
                      <Input
                        label="Width (pt)"
                        type="number"
                        disabled={!isEditable}
                        value={(selectedElement as CertificateTextOrPlaceholderElement).width ?? 200}
                        onChange={(e) => updateSelectedElement({ width: Number(e.target.value) })}
                      />
                    ) : (
                      <Input
                        label="X2 (pt)"
                        type="number"
                        disabled={!isEditable}
                        value={(selectedElement as CertificateShapeElement).x2 ?? 260}
                        onChange={(e) => updateSelectedElement({ x2: Number(e.target.value) })}
                      />
                    )}

                    {(selectedElement.type === 'image' || selectedElement.type === 'rect') && (
                      <Input
                        label="Height (pt)"
                        type="number"
                        disabled={!isEditable}
                        value={(selectedElement as CertificateImageElement).height ?? 48}
                        onChange={(e) => updateSelectedElement({ height: Number(e.target.value) })}
                      />
                    )}
                  </div>

                  {/* Text or Placeholder Specific Controls */}
                  {(selectedElement.type === 'text' || selectedElement.type === 'placeholder') && (
                    <div className="space-y-3">
                      {selectedElement.type === 'placeholder' ? (
                        <div>
                          <label htmlFor="el-placeholder" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Allowed Placeholder
                          </label>
                          <select
                            id="el-placeholder"
                            disabled={!isEditable}
                            value={selectedElement.placeholder_key || 'student_name'}
                            onChange={(e) =>
                              updateSelectedElement({
                                placeholder_key: e.target.value as CertificatePlaceholderKey,
                              })
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            {PLACEHOLDER_OPTIONS.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label} ({`{{${opt.key}}}`})
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label htmlFor="el-text-input" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Text Content (supports allowlisted {`{{tokens}}`})
                          </label>
                          <textarea
                            id="el-text-input"
                            rows={2}
                            disabled={!isEditable}
                            value={selectedElement.text || ''}
                            onChange={(e) => updateSelectedElement({ text: e.target.value })}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="col-span-2">
                          <label htmlFor="el-font-family" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Font Family
                          </label>
                          <select
                            id="el-font-family"
                            disabled={!isEditable}
                            value={selectedElement.font_family}
                            onChange={(e) =>
                              updateSelectedElement({
                                font_family: e.target.value as 'NotoSans' | 'NotoSansDevanagari',
                              })
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            {SUPPORTED_FONT_FAMILIES.map((f) => (
                              <option key={f.value} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <Input
                          label="Size (pt)"
                          type="number"
                          min={6}
                          max={120}
                          disabled={!isEditable}
                          value={selectedElement.font_size}
                          onChange={(e) =>
                            updateSelectedElement({ font_size: Number(e.target.value) })
                          }
                        />

                        <div>
                          <label htmlFor="el-color" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Text Color
                          </label>
                          <input
                            id="el-color"
                            type="color"
                            disabled={!isEditable}
                            value={selectedElement.color}
                            onChange={(e) => updateSelectedElement({ color: e.target.value })}
                            className="h-9 w-full rounded border border-slate-300 bg-transparent p-0.5"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="el-weight" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Weight
                          </label>
                          <select
                            id="el-weight"
                            disabled={!isEditable}
                            value={selectedElement.font_weight}
                            onChange={(e) =>
                              updateSelectedElement({
                                font_weight: e.target.value as 'normal' | 'bold',
                              })
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            <option value="normal">Regular</option>
                            <option value="bold">Bold</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="el-align" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Alignment
                          </label>
                          <select
                            id="el-align"
                            disabled={!isEditable}
                            value={selectedElement.align}
                            onChange={(e) =>
                              updateSelectedElement({
                                align: e.target.value as 'left' | 'center' | 'right',
                              })
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Image Element Replacement */}
                  {selectedElement.type === 'image' && isEditable && (
                    <div className="space-y-2 pt-1">
                      <input
                        ref={elementUploadInputRef}
                        type="file"
                        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadAsset(file, 'replace-selected');
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUploadingAsset}
                        onClick={() => elementUploadInputRef.current?.click()}
                        className="gap-1.5"
                      >
                        <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Replace Image (PNG/JPEG)</span>
                      </Button>
                    </div>
                  )}

                  {/* Shape Colors */}
                  {(selectedElement.type === 'rect' || selectedElement.type === 'line') && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="shape-stroke" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Stroke Color
                        </label>
                        <input
                          id="shape-stroke"
                          type="color"
                          disabled={!isEditable}
                          value={selectedElement.stroke_color || '#1B366D'}
                          onChange={(e) => updateSelectedElement({ stroke_color: e.target.value })}
                          className="h-9 w-full rounded border border-slate-300 p-0.5"
                        />
                      </div>
                      {selectedElement.type === 'rect' && (
                        <div>
                          <label htmlFor="shape-fill" className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Fill Color
                          </label>
                          <input
                            id="shape-fill"
                            type="color"
                            disabled={!isEditable}
                            value={selectedElement.fill_color || '#FFFFFF'}
                            onChange={(e) => updateSelectedElement({ fill_color: e.target.value })}
                            className="h-9 w-full rounded border border-slate-300 p-0.5"
                          />
                        </div>
                      )}
                      <Input
                        label="Line Width"
                        type="number"
                        step="0.5"
                        min={0.5}
                        max={24}
                        disabled={!isEditable}
                        value={selectedElement.line_width}
                        onChange={(e) => updateSelectedElement({ line_width: Number(e.target.value) })}
                      />
                    </div>
                  )}
                </div>
              )}

              {selectedIndex === null && (
                <p className="text-slate-500 dark:text-slate-400">
                  Click any element on the canvas or in the layer list to edit its coordinates, typography, or image asset.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Visual Canvas & Live PDFKit Preview Pane */}
        <div className="xl:col-span-7 space-y-4 min-w-0">
          <Card className="border-slate-200 dark:border-slate-800 overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === 'canvas' ? 'primary' : 'outline'}
                  onClick={() => setViewMode('canvas')}
                  className="h-8 text-xs"
                >
                  Interactive Layout Canvas
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === 'pdf' ? 'primary' : 'outline'}
                  onClick={() => {
                    if (previewUrl) setViewMode('pdf');
                    else handlePreviewPdf();
                  }}
                  className="h-8 text-xs gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDFKit Output Preview</span>
                </Button>
              </div>
              {previewUrl && viewMode === 'pdf' && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <span>Open PDF in New Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </CardHeader>

            <CardContent className="p-4 sm:p-5 bg-slate-100/70 dark:bg-slate-950/60">
              {viewMode === 'canvas' ? (
                <div className="w-full max-w-full overflow-hidden flex justify-center">
                  <div
                    className="relative w-full bg-white shadow-lg border border-slate-300 select-none overflow-hidden"
                    style={{
                      aspectRatio: `${pageSpec.widthPt} / ${pageSpec.heightPt}`,
                      maxWidth: layout.orientation === 'landscape' ? '760px' : '460px',
                    }}
                  >
                    {layout.background?.asset_path && (
                      <Image
                        src={layout.background.asset_path}
                        alt="Certificate background asset preview"
                        fill
                        unoptimized
                        className="object-cover pointer-events-none"
                        style={{ opacity: layout.background.opacity ?? 1 }}
                      />
                    )}

                    {layout.elements.map((el, idx) => {
                      const leftPct = (el.x / pageSpec.widthPt) * 100;
                      const topPct = (el.y / pageSpec.heightPt) * 100;
                      const isSelected = selectedIndex === idx;

                      if (el.type === 'rect') {
                        const wPct = ((el.width || pageSpec.widthPt - el.x) / pageSpec.widthPt) * 100;
                        const hPct = ((el.height || pageSpec.heightPt - el.y) / pageSpec.heightPt) * 100;
                        return (
                          <button
                            key={el.id || idx}
                            type="button"
                            aria-label={`Select rectangle element ${idx + 1}`}
                            onClick={() => setSelectedIndex(idx)}
                            className={`absolute text-left focus-ring ${
                              isSelected ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                            }`}
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              width: `${wPct}%`,
                              height: `${hPct}%`,
                              backgroundColor: el.fill_color || 'transparent',
                              border: el.stroke_color
                                ? `${Math.max(1, el.line_width)}px solid ${el.stroke_color}`
                                : undefined,
                            }}
                          />
                        );
                      }

                      if (el.type === 'line') {
                        const targetX2 = el.x2 ?? el.x + (el.width || 100);
                        const wPct = Math.max(1, ((targetX2 - el.x) / pageSpec.widthPt) * 100);
                        return (
                          <button
                            key={el.id || idx}
                            type="button"
                            aria-label={`Select divider line element ${idx + 1}`}
                            onClick={() => setSelectedIndex(idx)}
                            className={`absolute ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              width: `${wPct}%`,
                              height: `${Math.max(2, el.line_width)}px`,
                              backgroundColor: el.stroke_color || '#CBD5E1',
                            }}
                          />
                        );
                      }

                      if (el.type === 'image') {
                        const wPct = (el.width / pageSpec.widthPt) * 100;
                        const hPct = (el.height / pageSpec.heightPt) * 100;
                        const isDirectorSigEl =
                          el.id === 'director-signature' ||
                          el.asset_path === '/files/certificate-assets/system/director-signature';
                        const imgSrc =
                          isDirectorSigEl && directorSigStatus?.exists
                            ? `${el.asset_path}?v=${encodeURIComponent(directorSigStatus.updated_at || '1')}`
                            : el.asset_path;
                        const showSigPlaceholder =
                          isDirectorSigEl && (!directorSigStatus?.exists || sigImgFailed);

                        return (
                          <button
                            key={el.id || idx}
                            type="button"
                            aria-label={`Select image element ${idx + 1}`}
                            onClick={() => setSelectedIndex(idx)}
                            className={`absolute overflow-hidden ${
                              isSelected ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-blue-400'
                            }`}
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              width: `${wPct}%`,
                              height: `${hPct}%`,
                              opacity: el.opacity ?? 1,
                            }}
                          >
                            {showSigPlaceholder ? (
                              <div className="w-full h-full flex items-center justify-center rounded border border-dashed border-amber-500/80 bg-amber-50/75 text-[9px] font-medium text-amber-900 px-1 text-center leading-tight">
                                Director Signature (Upload above)
                              </div>
                            ) : isDirectorSigEl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={imgSrc}
                                alt="Director signature element"
                                onError={() => setSigImgFailed(true)}
                                className={`w-full h-full ${el.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
                              />
                            ) : (
                              <Image
                                src={imgSrc}
                                alt="Uploaded certificate element"
                                fill
                                unoptimized
                                className={el.fit === 'cover' ? 'object-cover' : 'object-contain'}
                              />
                            )}
                          </button>
                        );
                      }

                      if (el.type !== 'text' && el.type !== 'placeholder') {
                        return null;
                      }

                      const wPct = (el.width / pageSpec.widthPt) * 100;
                      const scaledFontSize = Math.max(8, el.font_size * 0.72);
                      return (
                        <button
                          key={el.id || idx}
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          className={`absolute px-1 leading-tight rounded transition-shadow ${
                            isSelected ? 'ring-2 ring-blue-500 bg-blue-500/5' : 'hover:ring-1 hover:ring-blue-400'
                          }`}
                          style={{
                            left: `${leftPct}%`,
                            top: `${topPct}%`,
                            width: `${wPct}%`,
                            textAlign: el.align,
                            color: el.color,
                            fontSize: `${scaledFontSize}px`,
                            fontWeight: el.font_weight === 'bold' ? 700 : 400,
                            wordBreak: 'break-word',
                          }}
                        >
                          {resolveSampleTextForCanvas(el)}
                        </button>
                      );
                    })}

                    {layout.qr?.enabled && (
                      <button
                        type="button"
                        aria-label="Select QR verification block"
                        onClick={() => setSelectedIndex('qr')}
                        className={`absolute flex flex-col items-center justify-center border border-slate-300 text-[9px] font-bold ${
                          selectedIndex === 'qr' ? 'ring-2 ring-blue-500' : ''
                        }`}
                        style={{
                          left: `${(layout.qr.x / pageSpec.widthPt) * 100}%`,
                          top: `${(layout.qr.y / pageSpec.heightPt) * 100}%`,
                          width: `${(layout.qr.size / pageSpec.widthPt) * 100}%`,
                          height: `${(layout.qr.size / pageSpec.heightPt) * 100}%`,
                          backgroundColor: layout.qr.light_color || '#FFFFFF',
                          color: layout.qr.dark_color || '#0F172A',
                        }}
                      >
                        <QrCode className="w-2/3 h-2/3" aria-hidden="true" />
                        <span>QR</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="space-y-3">
                  <iframe
                    title={`PDF Preview for ${template.name} v${version.version_number}`}
                    src={previewUrl}
                    className="w-full h-[480px] sm:h-[560px] rounded-xl border border-slate-300 bg-white dark:border-slate-700"
                  />
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Rendered live with backend <code className="font-mono">pdfkit-qr-v1</code> engine without issuing any database record or notification.
                    </span>
                  </p>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  Click &ldquo;Preview PDF&rdquo; above to render an exact PDFKit document sample.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sample Data Overrides for Preview */}
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold">Sample Preview Placeholders</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <Input
                label="Sample Student Name"
                value={sampleOverrides.student_name}
                onChange={(e) =>
                  setSampleOverrides((prev) => ({ ...prev, student_name: e.target.value }))
                }
              />
              <Input
                label="Sample Course Title"
                value={sampleOverrides.course_name}
                onChange={(e) =>
                  setSampleOverrides((prev) => ({ ...prev, course_name: e.target.value }))
                }
              />
              <Input
                label="Sample Instructor"
                value={sampleOverrides.instructor_name}
                onChange={(e) =>
                  setSampleOverrides((prev) => ({ ...prev, instructor_name: e.target.value }))
                }
              />
              <Input
                label="Sample Organization"
                value={sampleOverrides.organization_name}
                onChange={(e) =>
                  setSampleOverrides((prev) => ({ ...prev, organization_name: e.target.value }))
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Publish Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isPublishDialogOpen}
        onClose={() => {
          if (!isPublishing) setIsPublishDialogOpen(false);
        }}
        onConfirm={handlePublishConfirm}
        isLoading={isPublishing}
        variant="warning"
        title={`Publish ${template.name} — v${version.version_number}?`}
        description={`Publishing permanently locks draft v${version.version_number} as immutable and sets it as the active published version.${
          template.is_default
            ? ' Because this is the active default template, newly issued default certificates will use this version immediately.'
            : template.mapped_courses_count
            ? ` ${template.mapped_courses_count} actively mapped course(s) using the latest active version will adopt v${version.version_number}.`
            : ''
        }`}
        confirmLabel={isPublishing ? 'Publishing…' : `Publish Version v${version.version_number}`}
      />
    </div>
  );
}

export default CertificateLayoutEditor;
