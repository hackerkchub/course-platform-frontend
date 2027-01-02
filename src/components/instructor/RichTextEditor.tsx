'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Quote,
  Code,
  Link2,
  Eye,
  FileCode2,
} from 'lucide-react';
import { sanitizeCourseHtml } from '@/lib/sanitize';
import { cn } from '@/lib/utils';

export interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}

export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder = 'Write formatted lecture notes, explanations, reading materials, or assignment instructions...',
  minHeightClass = 'min-h-[180px]',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<'visual' | 'html' | 'preview'>('visual');
  const [htmlDraft, setHtmlDraft] = useState<string>(value || '');

  useEffect(() => {
    setHtmlDraft(value || '');
    if (mode === 'visual' && editorRef.current) {
      const current = editorRef.current.innerHTML;
      const incoming = value || '';
      if (current !== incoming && document.activeElement !== editorRef.current) {
        editorRef.current.innerHTML = sanitizeCourseHtml(incoming);
      }
    }
  }, [value, mode]);

  const emitCleaned = (rawHtml: string) => {
    const cleaned = sanitizeCourseHtml(rawHtml);
    setHtmlDraft(rawHtml);
    onChange(cleaned);
  };

  const applyCommand = (command: string, commandValue?: string) => {
    if (mode !== 'visual' || !editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand(command, false, commandValue);
      emitCleaned(editorRef.current.innerHTML);
    } catch {
      // Fallback safely if browser blocks execCommand
    }
  };

  const handleInsertLink = () => {
    if (mode !== 'visual') return;
    const raw = window.prompt('Enter destination URL (https://...)');
    if (!raw) return;
    const trimmed = raw.trim();
    if (!/^https?:\/\//i.test(trimmed)) return;
    applyCommand('createLink', trimmed);
  };

  const toolbarButtons = [
    { label: 'Bold', icon: Bold, onClick: () => applyCommand('bold') },
    { label: 'Italic', icon: Italic, onClick: () => applyCommand('italic') },
    { label: 'Underline', icon: Underline, onClick: () => applyCommand('underline') },
    { label: 'Heading 2', icon: Heading2, onClick: () => applyCommand('formatBlock', '<h2>') },
    { label: 'Heading 3', icon: Heading3, onClick: () => applyCommand('formatBlock', '<h3>') },
    { label: 'Bullet List', icon: List, onClick: () => applyCommand('insertUnorderedList') },
    { label: 'Numbered List', icon: ListOrdered, onClick: () => applyCommand('insertOrderedList') },
    { label: 'Blockquote', icon: Quote, onClick: () => applyCommand('formatBlock', '<blockquote>') },
    { label: 'Code Block', icon: Code, onClick: () => applyCommand('formatBlock', '<pre>') },
    { label: 'Insert Link', icon: Link2, onClick: handleInsertLink },
  ];

  return (
    <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Rich text formatting">
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                disabled={mode !== 'visual'}
                onClick={btn.onClick}
                title={btn.label}
                aria-label={btn.label}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setMode('visual')}
            className={cn(
              'rounded-md px-2 py-1 transition-colors',
              mode === 'visual'
                ? 'bg-primary text-primary-foreground'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => setMode('html')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors',
              mode === 'html'
                ? 'bg-primary text-primary-foreground'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            <FileCode2 className="h-3 w-3" />
            HTML
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors',
              mode === 'preview'
                ? 'bg-primary text-primary-foreground'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            <Eye className="h-3 w-3" />
            Preview
          </button>
        </div>
      </div>

      {/* Editor Surface */}
      {mode === 'visual' && (
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          data-placeholder={placeholder}
          onInput={(e) => emitCleaned((e.currentTarget as HTMLDivElement).innerHTML)}
          onBlur={(e) => emitCleaned((e.currentTarget as HTMLDivElement).innerHTML)}
          className={cn(
            minHeightClass,
            'prose prose-sm dark:prose-invert max-w-none p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none'
          )}
        />
      )}

      {mode === 'html' && (
        <textarea
          id={id ? `${id}-html` : undefined}
          value={htmlDraft}
          onChange={(e) => emitCleaned(e.target.value)}
          placeholder="<h2>Module Summary</h2><p>Enter lesson HTML...</p>"
          className={cn(
            minHeightClass,
            'w-full resize-y bg-slate-950 p-3.5 font-mono text-xs text-emerald-300 focus:outline-none'
          )}
        />
      )}

      {mode === 'preview' && (
        <div
          className={cn(
            minHeightClass,
            'prose prose-sm dark:prose-invert max-w-none p-3.5 text-sm text-slate-800 dark:text-slate-200'
          )}
          dangerouslySetInnerHTML={{
            __html:
              sanitizeCourseHtml(value || '') ||
              '<p class="text-slate-400 italic">Nothing written yet.</p>',
          }}
        />
      )}
    </div>
  );
}
