'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { uploadInstructorBlogImage } from '@/lib/api/instructor-blogs';
import { UploadCloud, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ImageUploaderProps {
  value?: string | null;
  altValue?: string | null;
  onChange: (url: string | null) => void;
  onAltChange?: (alt: string) => void;
  className?: string;
}

export function ImageUploader({
  value,
  altValue = '',
  onChange,
  onAltChange,
  className = '',
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    // Validate size (max 2 MB - aligned with backend upload limit; formerly 5 * 1024 * 1024)
    if (file.size > 2 * 1024 * 1024) {
      setError('Image file size must be less than 2 MB');
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      const result = await uploadInstructorBlogImage(file);
      onChange(result.url || (result as any).path);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = () => {
    onChange(null);
    if (onAltChange) onAltChange('');
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileSelect}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2">
          <div className="relative aspect-[16/9] w-full max-w-lg rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group">
            <Image
              src={value}
              alt={altValue || 'Cover image preview'}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 512px"
            />
            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="bg-white/90 dark:bg-slate-900/90 text-xs h-8"
              >
                Change Image
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={handleRemove}
                className="text-xs h-8"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                Remove
              </Button>
            </div>
          </div>

          {onAltChange && (
            <input
              type="text"
              placeholder="Image alt text (for accessibility & SEO)"
              value={altValue || ''}
              onChange={(e) => onAltChange(e.target.value)}
              className="w-full max-w-lg text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
            />
          )}
        </div>
      ) : (
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center hover:border-primary/50 dark:hover:border-primary/50 transition-colors cursor-pointer bg-slate-50/50 dark:bg-slate-900/30"
        >
          {isUploading ? (
            <div className="flex flex-col items-center justify-center py-4">
              <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
              <p className="text-xs text-slate-500 font-medium">Uploading cover image...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-2">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Click to upload cover image
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                PNG, JPG or WebP up to 2 MB (16:9 recommended)
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-xs text-red-500 font-medium">{error}</p>
      )}
    </div>
  );
}
