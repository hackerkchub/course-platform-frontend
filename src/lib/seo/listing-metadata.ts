export interface CoursesQuerySeoInput {
  siteUrl: string;
  search?: string;
  category?: string;
  subcategory?: string;
  level?: string;
  price?: string;
  sort?: string;
  page?: string | number;
  coursesCount: number;
  totalPages: number;
  validCategorySlugs?: string[];
}

export interface BlogQuerySeoInput {
  siteUrl: string;
  search?: string;
  category?: string;
  tag?: string;
  sort?: string;
  page?: string | number;
  blogsCount: number;
  totalPages: number;
}

export interface ResolvedListingSeo {
  title: string;
  description: string;
  canonical: string;
  index: boolean;
  follow: boolean;
}

function normalizePositiveIntPage(raw: string | number | undefined): { valid: boolean; page: number } {
  if (raw === undefined || raw === '') return { valid: true, page: 1 };
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return { valid: false, page: 1 };
  }
  return { valid: true, page: parsed };
}

export function resolveCoursesQuerySeo(input: CoursesQuerySeoInput): ResolvedListingSeo {
  const baseUrl = `${input.siteUrl}/courses`;
  const search = input.search?.trim() || '';
  const category = input.category?.trim() || '';
  const subcategory = input.subcategory?.trim() || '';
  const level = input.level && input.level !== 'all' ? input.level.trim() : '';
  const price = input.price && input.price !== 'all' ? input.price.trim() : '';
  const sort = input.sort?.trim() || '';
  const { valid: isPageValid, page } = normalizePositiveIntPage(input.page);

  const defaultTitle = 'Courses — Find the Skills That Move You Forward';
  const defaultDesc =
    'Explore learning programs designed to help you strengthen your technical skills, build practical experience and move towards your goals.';

  const hasSearchOrFacet = Boolean(search || level || price || sort);

  // Clean single-category (and optional subcategory) filter without search/sort/level:
  // canonicalize to the dedicated indexable category landing route when results exist
  if (category && !hasSearchOrFacet && isPageValid && page === 1 && input.coursesCount > 0) {
    const isKnownCategory =
      !input.validCategorySlugs || input.validCategorySlugs.includes(category);
    if (isKnownCategory) {
      const targetPath = subcategory
        ? `/categories/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}`
        : `/categories/${encodeURIComponent(category)}`;
      return {
        title: `${category.replace(/-/g, ' ')} Courses`,
        description: defaultDesc,
        canonical: `${input.siteUrl}${targetPath}`,
        index: false,
        follow: true,
      };
    }
  }

  // Any search, sort, level, price, invalid filter, or multi-facet permutation: noindex, follow
  if (hasSearchOrFacet || category || subcategory) {
    return {
      title: search ? `Search Courses for "${search}"` : defaultTitle,
      description: defaultDesc,
      canonical: baseUrl,
      index: false,
      follow: true,
    };
  }

  // Clean base catalog pagination (?page=2+)
  if (!isPageValid || (page > 1 && (page > input.totalPages || input.coursesCount === 0))) {
    return {
      title: defaultTitle,
      description: defaultDesc,
      canonical: baseUrl,
      index: false,
      follow: true,
    };
  }

  if (page >= 2) {
    return {
      title: `Courses (Page ${page})`,
      description: defaultDesc,
      canonical: `${baseUrl}?page=${page}`,
      index: true,
      follow: true,
    };
  }

  return {
    title: defaultTitle,
    description: defaultDesc,
    canonical: baseUrl,
    index: true,
    follow: true,
  };
}

export function resolveBlogQuerySeo(input: BlogQuerySeoInput): ResolvedListingSeo {
  const baseUrl = `${input.siteUrl}/blog`;
  const search = input.search?.trim() || '';
  const category = input.category?.trim() || '';
  const tag = input.tag?.trim() || '';
  const sort = input.sort?.trim() || '';
  const { valid: isPageValid, page } = normalizePositiveIntPage(input.page);

  const defaultTitle = 'Blog & Engineering Insights';
  const defaultDesc =
    'Explore in-depth tutorials, system architecture guides, cloud strategies, and career roadmaps published by industry experts and the Vidyarthiwala editorial team.';

  // Filtered / searched / sorted blog query combinations lack dedicated landing pages -> noindex, follow
  if (search || category || tag || sort) {
    return {
      title: search ? `Blog Search: "${search}"` : defaultTitle,
      description: defaultDesc,
      canonical: baseUrl,
      index: false,
      follow: true,
    };
  }

  if (!isPageValid || (page > 1 && (page > input.totalPages || input.blogsCount === 0))) {
    return {
      title: defaultTitle,
      description: defaultDesc,
      canonical: baseUrl,
      index: false,
      follow: true,
    };
  }

  if (page >= 2) {
    return {
      title: `${defaultTitle} (Page ${page})`,
      description: defaultDesc,
      canonical: `${baseUrl}?page=${page}`,
      index: true,
      follow: true,
    };
  }

  return {
    title: defaultTitle,
    description: defaultDesc,
    canonical: baseUrl,
    index: true,
    follow: true,
  };
}
