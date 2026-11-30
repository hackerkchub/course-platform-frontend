import { Metadata } from 'next';
import { BlogEditor } from '@/components/instructor/blog/blog-editor';

export const metadata: Metadata = {
  title: 'Create New Article | Admin Center — Guidexa',
  description: 'Create, author, and directly publish new blog articles on Guidexa.',
};

export default function AdminNewBlogPage() {
  return <BlogEditor isEditMode={false} isAdmin={true} />;
}
