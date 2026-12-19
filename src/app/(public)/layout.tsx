import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { getServerHomepage } from '@/lib/api/homepage.server';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const homepage = await getServerHomepage();

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-slate-50 dark:bg-slate-950">
      <Header initialCategories={homepage.categories} />
      <main className="flex-1 w-full min-w-0 overflow-x-clip">{children}</main>
      <Footer
        categories={homepage.categories}
        footerConfig={homepage.settings.footer}
      />
    </div>
  );
}
