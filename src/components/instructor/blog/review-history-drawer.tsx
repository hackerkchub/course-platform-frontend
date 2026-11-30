import React from 'react';
import { BlogReviewHistoryItem } from '@/types/blog';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  History,
  CheckCircle2,
  XCircle,
  Send,
  Sparkles,
  Archive,
  Clock,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ReviewHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  history: BlogReviewHistoryItem[];
  currentRejectionReason?: string | null;
}

export function ReviewHistoryModal({
  isOpen,
  onClose,
  title,
  history,
  currentRejectionReason,
}: ReviewHistoryModalProps) {
  const getActionBadge = (action: string) => {
    switch (action) {
      case 'submit':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
            <Send className="w-3 h-3" />
            Submitted for Review
          </span>
        );
      case 'approve':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            Approved
          </span>
        );
      case 'reject':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
            <XCircle className="w-3 h-3" />
            Revisions Requested
          </span>
        );
      case 'publish':
      case 'auto_publish':
      case 'system_publish':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-600 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800">
            <Sparkles className="w-3 h-3" />
            Published
          </span>
        );
      default:
        return (
          <Badge variant="outline" className="text-[11px]">
            {action}
          </Badge>
        );
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Editorial Review History"
      description={`Review timeline and feedback for "${title}"`}
      className="max-w-xl"
    >
      <div className="space-y-4 pt-2 max-h-[70vh] overflow-y-auto pr-1">
        {currentRejectionReason && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1.5">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-semibold text-xs">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>Current Rejection Feedback:</span>
            </div>
            <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed pl-6">
              {currentRejectionReason}
            </p>
          </div>
        )}

        {history && history.length > 0 ? (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {history.map((item) => (
              <div key={item.id} className="relative space-y-1.5">
                {/* Dot */}
                <div className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-primary border-2 border-white dark:border-slate-900" />

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {getActionBadge(item.action)}
                  <time className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(item.created_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>

                {item.actor_name && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <User className="w-3 h-3" />
                    By <span className="font-medium text-slate-700 dark:text-slate-300">{item.actor_name}</span> ({item.actor_role || 'Editor'})
                  </p>
                )}

                {item.notes && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed mt-1">
                    {item.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            No editorial review actions recorded yet.
          </div>
        )}
      </div>

      <DialogFooter className="pt-4">
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
