'use client';

import React, { useState } from 'react';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Send, AlertCircle, Loader2 } from 'lucide-react';

interface SubmitReviewModalProps {
  isOpen: boolean;
  articleTitle: string;
  onClose: () => void;
  onSubmit: (notes: string) => Promise<void>;
}

export function SubmitReviewModal({
  isOpen,
  articleTitle,
  onClose,
  onSubmit,
}: SubmitReviewModalProps) {
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(notes);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit article for review.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title="Submit Article for Editorial Review"
      description="Send your article to the Vidyarthiwala editorial team for quality check and publication approval."
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-semibold mb-0.5">Article Lock Notice</p>
            Once submitted, &quot;<span className="font-medium text-slate-900 dark:text-white">{articleTitle}</span>&quot; will be locked for editing while our editors review it. If revisions are requested, you will receive editorial feedback to adjust and resubmit.
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes for Editorial Team (Optional)
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. This article targets intermediate cloud developers and covers our new Docker cohort curriculum..."
            className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus-ring"
            disabled={isSubmitting}
          />
        </div>

        {error && (
          <p className="text-xs text-red-500 font-medium">{error}</p>
        )}

        <DialogFooter className="pt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="bg-primary text-primary-foreground font-medium"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 mr-1.5" />
                Submit for Review
              </>
            )}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
