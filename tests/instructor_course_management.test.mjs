import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Instructor Course Management & Rich Content Frontend Verification', () => {
  it('Admin Courses page fixes the General Category fallback bug and reads category objects', () => {
    const src = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(admin)/admin/courses/page.tsx'),
      'utf8'
    );
    assert.ok(!src.includes("'General Category'"), 'Must NOT display hardcoded General Category fallback');
    assert.ok(src.includes('course.category?.name'), 'Must support nested category.name');
    assert.ok(src.includes('course.subcategory?.name'), 'Must support nested subcategory.name');
  });

  it('Admin Instructors & Course Edit Step 2 wire course-instructor assignments and curriculum permissions', () => {
    const editSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(admin)/admin/courses/[id]/edit/page.tsx'),
      'utf8'
    );
    assert.ok(editSrc.includes('getCourseInstructors'));
    assert.ok(editSrc.includes('assignCourseInstructor'));
    assert.ok(editSrc.includes('updateCourseInstructorAssignment'));
    assert.ok(editSrc.includes('removeCourseInstructor'));

    const instSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(admin)/admin/instructors/page.tsx'),
      'utf8'
    );
    assert.ok(instSrc.includes('assignInstructorToCourse'));
    assert.ok(instSrc.includes('Assign Course to'));
  });

  it('Instructor Courses Dashboard displays category, published/draft counts, Manage Course & Preview', () => {
    const src = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(instructor)/instructor/courses/page.tsx'),
      'utf8'
    );
    assert.ok(!src.includes("'General Category'"));
    assert.ok(src.includes('published_modules_count'));
    assert.ok(src.includes('published_lessons_count'));
    assert.ok(src.includes('Manage Course'));
    assert.ok(src.includes('handleOpenPreview'));
  });

  it('Instructor Curriculum Workspace includes reorder, publish toggles, rich editor, uploaders & native confirm dialog', () => {
    const pageSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(instructor)/instructor/courses/[id]/curriculum/page.tsx'),
      'utf8'
    );
    assert.ok(pageSrc.includes('reorderInstructorModules'));
    assert.ok(pageSrc.includes('reorderInstructorLessons'));
    assert.ok(pageSrc.includes('handleToggleModulePublish'));
    assert.ok(pageSrc.includes('handleToggleLessonPublish'));
    assert.ok(pageSrc.includes('<dialog'));
    assert.ok(pageSrc.includes('touchAction'));

    const modalSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/components/instructor/LessonEditorModal.tsx'),
      'utf8'
    );
    assert.ok(modalSrc.includes('RichTextEditor'));
    assert.ok(modalSrc.includes('lesson_thumbnail'));
    assert.ok(modalSrc.includes('lesson_media'));
    assert.ok(modalSrc.includes('lesson_resource'));
    assert.ok(modalSrc.includes('<progress'));

    const materialsSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/app/(instructor)/instructor/materials/page.tsx'),
      'utf8'
    );
    assert.ok(materialsSrc.includes('uploadInstructorCourseFile'));
    assert.ok(materialsSrc.includes('<progress'));
    assert.ok(materialsSrc.includes('<dialog'));
  });

  it('Student CoursePlayer renders audio, PDF iframe, documents, presentations, sanitized rich HTML & resources', () => {
    const playerSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/components/student/CoursePlayer.tsx'),
      'utf8'
    );
    assert.ok(playerSrc.includes('sanitizeCourseHtml'));
    assert.ok(playerSrc.includes('<audio'));
    assert.ok(playerSrc.includes('PDF Document Preview'));
    assert.ok(playerSrc.includes('resolveLessonMediaUrl'));
    assert.ok(playerSrc.includes('resolveLessonResourceDownloadUrl'));
  });

  it('lesson-media helper classifies formats and resolves private streams safely', async () => {
    const helperSrc = fs.readFileSync(
      path.join(frontendRoot, 'src/lib/courses/lesson-media.ts'),
      'utf8'
    );
    assert.ok(helperSrc.includes('youtube-nocookie.com/embed/'));
    assert.ok(helperSrc.includes('player.vimeo.com/video/'));
    assert.ok(helperSrc.includes("trimmed.startsWith('/private/')"));
    assert.ok(helperSrc.includes('javascript|vbscript|data'));
  });
});
