import { Metadata } from 'next';
import { BlogEditor } from '@/components/instructor/blog/blog-editor';

export const metadata: Metadata = {
  title: 'Write New Article | Instructor Portal — Guidexa',
  description: 'Draft and submit a new blog article for editorial review on Guidexa.',
};

export default function NewInstructorBlogPage() {
  return <BlogEditor isEditMode={false} />;
}
