'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  Download,
  Loader2,
  Upload,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  fetchInstructorMaterials,
  fetchInstructorCourses,
  createInstructorMaterial,
  deleteInstructorMaterial,
  uploadInstructorCourseFile,
  type InstructorMaterialItem,
  type InstructorCourseItem,
} from '@/lib/api/instructor-portal';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { getClientApiBaseUrl, resolveAssetUrl } from '@/lib/api/config';
import { formatFileSize } from '@/lib/courses/lesson-media';

export default function InstructorMaterialsPage() {
  const [materials, setMaterials] = useState<InstructorMaterialItem[]>([]);
  const [courses, setCourses] = useState<InstructorCourseItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Material Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [materialType, setMaterialType] = useState('notes');
  const [filePath, setFilePath] = useState('');
  const [fileType, setFileType] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Native <dialog> delete confirmation
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);
  const [pendingDeleteMaterial, setPendingDeleteMaterial] = useState<InstructorMaterialItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadData() {
    try {
      setIsLoading(true);
      setError(null);
      const [mats, crs] = await Promise.all([
        fetchInstructorMaterials(),
        fetchInstructorCourses(),
      ]);
      setMaterials(Array.isArray(mats) ? mats : []);
      const safeCourses = Array.isArray(crs) ? crs : [];
      setCourses(safeCourses);
      if (safeCourses.length > 0 && !selectedCourseId) {
        setSelectedCourseId(safeCourses[0].id);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load materials');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedCourseId) return;
    setUploadError(null);
    setUploadProgress(0);
    try {
      const uploaded = await uploadInstructorCourseFile(
        Number(selectedCourseId),
        file,
        'material',
        (pct) => setUploadProgress(pct)
      );
      setFilePath(uploaded.path);
      setFileType(uploaded.file_type);
      setFileSizeBytes(uploaded.file_size_bytes);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || 'Upload failed. Supported: PDF, DOCX, PPTX, XLSX, ZIP, MP4, Audio, Images.');
    } finally {
      setUploadProgress(null);
    }
  }

  async function handleAddMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId || !title.trim() || !filePath.trim()) return;
    try {
      setIsSubmitting(true);
      await createInstructorMaterial({
        course_id: Number(selectedCourseId),
        title: title.trim(),
        material_type: materialType,
        file_path: filePath.trim(),
        file_type: fileType || undefined,
        file_size_bytes: fileSizeBytes || undefined,
      });
      setTitle('');
      setFilePath('');
      setFileType('');
      setFileSizeBytes(0);
      setUploadError(null);
      setIsAddOpen(false);
      await loadData();
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || 'Failed to add study material');
    } finally {
      setIsSubmitting(false);
    }
  }

  function requestDelete(mat: InstructorMaterialItem) {
    setPendingDeleteMaterial(mat);
    confirmDialogRef.current?.showModal();
  }

  async function confirmDelete() {
    if (!pendingDeleteMaterial) return;
    try {
      setIsDeleting(true);
      await deleteInstructorMaterial(pendingDeleteMaterial.id);
      confirmDialogRef.current?.close();
      setPendingDeleteMaterial(null);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to delete material');
    } finally {
      setIsDeleting(false);
    }
  }

  function getDownloadHref(mat: InstructorMaterialItem): string {
    const raw = (mat.file_path || mat.file_url || '').trim();
    if (raw.startsWith('/private/')) {
      return `${getClientApiBaseUrl()}${API_ENDPOINTS.materials.download(mat.course_id, mat.id)}`;
    }
    if (raw.startsWith('/files/')) {
      return resolveAssetUrl(raw);
    }
    return raw || '#';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Course Study Materials</h1>
          <p className="text-sm text-muted-foreground">
            Upload lecture notes, slides, assignment worksheets, and reference files for students.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Upload Material
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Materials Table */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : materials.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">No Materials Uploaded</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Provide slides, PDFs, worksheets, or sample files for students by clicking Upload Material.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                <tr>
                  <th className="px-6 py-3.5">Material</th>
                  <th className="px-6 py-3.5">Course</th>
                  <th className="px-6 py-3.5">Type &amp; Size</th>
                  <th className="px-6 py-3.5">Added Date</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {materials.map((mat) => (
                  <tr key={mat.id} className="hover:bg-muted/30">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <span>{mat.title}</span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-xs">{mat.file_path}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{mat.course_name}</div>
                      <div className="text-xs text-muted-foreground">{mat.course_code}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary capitalize">
                          {mat.material_type}
                        </span>
                        {mat.file_size_bytes > 0 && (
                          <span className="text-[11px] text-muted-foreground">
                            {formatFileSize(mat.file_size_bytes)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {new Date(mat.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={getDownloadHref(mat)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                          title="Download / Open"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Open
                        </a>
                        <button
                          type="button"
                          onClick={() => requestDelete(mat)}
                          className="rounded p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete Material"
                          aria-label={`Delete ${mat.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add Material */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-material-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="relative w-full max-w-lg rounded-2xl border bg-card p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 id="add-material-heading" className="text-lg font-bold text-foreground">
              Upload Study Material
            </h3>

            {uploadError && (
              <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleAddMaterial} className="mt-4 space-y-4">
              <div>
                <label htmlFor="mat-course" className="text-xs font-medium text-muted-foreground">
                  Target Course
                </label>
                <select
                  id="mat-course"
                  required
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.course_name} ({c.course_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mat-title" className="text-xs font-medium text-muted-foreground">
                    Material Title
                  </label>
                  <input
                    id="mat-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Week 1 Lecture Slides"
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div>
                  <label htmlFor="mat-type" className="text-xs font-medium text-muted-foreground">
                    Category
                  </label>
                  <select
                    id="mat-type"
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="notes">Lecture Notes</option>
                    <option value="worksheet">Worksheet / Assignment</option>
                    <option value="syllabus">Syllabus</option>
                    <option value="project">Project File</option>
                    <option value="recording">Session Recording</option>
                    <option value="other">Other Reference</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-dashed p-4 space-y-2.5 bg-muted/20">
                <label className="text-xs font-semibold text-foreground block">
                  Upload File (PDF, DOCX, PPTX, XLSX, ZIP, Video)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs font-medium hover:bg-muted">
                  <Upload className="h-3.5 w-3.5 text-primary" />
                  <span>Choose file from device</span>
                  <input
                    type="file"
                    onChange={handleFileSelect}
                    accept=".pdf,.zip,.doc,.docx,.ppt,.pptx,.xlsx,.mp4,.webm,.mp3,.wav,.m4a,.jpg,.png,.webp"
                    className="sr-only"
                  />
                </label>
                {uploadProgress !== null && (
                  <div role="status" aria-live="polite" className="space-y-1">
                    <progress value={uploadProgress} max={100} className="w-full h-2" />
                    <span className="text-[11px] text-muted-foreground">Uploading... {uploadProgress}%</span>
                  </div>
                )}
                {filePath && uploadProgress === null && (
                  <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{filePath}</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="mat-path" className="text-xs font-medium text-muted-foreground">
                  Uploaded File Path or External Resource URL
                </label>
                <input
                  id="mat-path"
                  type="text"
                  required
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  placeholder="/private/materials/... or https://..."
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-md border px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || uploadProgress !== null}
                  className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accessible Native Confirm Delete Dialog */}
      <dialog
        ref={confirmDialogRef}
        className="m-auto w-full max-w-md rounded-2xl border bg-card p-6 text-foreground shadow-2xl backdrop:bg-black/60"
      >
        <h3 className="text-base font-bold">Delete Study Material?</h3>
        <p className="mt-2 text-xs text-muted-foreground">
          Are you sure you want to delete <strong>{pendingDeleteMaterial?.title}</strong>? Students will no longer see or download this material.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={isDeleting}
            onClick={() => confirmDialogRef.current?.close()}
            className="rounded-lg border px-4 py-2 text-xs font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={confirmDelete}
            className="rounded-lg bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Material'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
