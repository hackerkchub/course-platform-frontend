import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Instructor Attendance DOM Reconciliation & Lifecycle Fix', () => {
  const attendancePath = path.join(
    frontendRoot,
    'src/app/(instructor)/instructor/attendance/page.tsx'
  );
  const src = fs.readFileSync(attendancePath, 'utf8');

  it('wraps useSearchParams client component inside Suspense boundary', () => {
    assert.ok(src.includes('<Suspense'), 'Must wrap useSearchParams usage in <Suspense>');
    assert.ok(src.includes('InstructorAttendanceContent'), 'Must isolate client search params inside content component');
  });

  it('wraps conditional Save Attendance icon and label text in invariant span elements to prevent insertBefore NotFoundError', () => {
    assert.ok(!src.includes("Save Attendance\n"), 'Must NOT place raw bare text node adjacent to conditional icon in Save button');
    assert.ok(src.includes("key=\"saving-icon\""), 'Loader2 icon inside Save button must have explicit key');
    assert.ok(src.includes("key=\"save-icon\""), 'Save icon inside Save button must have explicit key');
    assert.ok(src.includes("<span>{isSaving ? 'Saving...' : 'Save Attendance'}</span>"), 'Button text must be wrapped inside dedicated span');
  });

  it('prevents duplicate submissions, clears save timers on unmount, and avoids stale async state updates', () => {
    assert.ok(src.includes('saveInFlightRef'), 'Must guard against duplicate concurrent save submissions');
    assert.ok(src.includes('saveSuccessTimerRef'), 'Must track and clean up setTimeout timer');
    assert.ok(src.includes('clearTimeout('), 'Must clear timer on re-save and unmount');
    assert.ok(src.includes('cancelled = true'), 'Must cancel async fetch state updates on unmount or session change');
  });

  it('uses explicit type="button" on non-submit action buttons and stable table keys', () => {
    assert.ok(src.includes('key={`student-${student.student_id}`}'));
    assert.ok(src.includes('key={`${student.student_id}-${status}`}'));
    assert.ok(src.includes('type="button"'));
  });
});
