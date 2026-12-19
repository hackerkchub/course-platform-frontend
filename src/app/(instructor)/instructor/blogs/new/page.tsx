import { Metadata } from 'next';
import { BlogEditor } from '@/components/instructor/blog/blog-editor';

export const metadata: Metadata = {
  title: 'Write New Article | Instructor Portal — Vidyarthiwala',
  description: 'Draft and submit a new blog article for editorial review on Vidyarthiwala.',
};

export default function NewInstructorBlogPage() {
  return <BlogEditor isEditMode={false} />;
}
