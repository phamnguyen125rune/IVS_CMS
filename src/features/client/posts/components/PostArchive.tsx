import Link from 'next/link';
import { Search } from 'lucide-react';

import type { PostSectionConfig } from '@/config/post-sections';
import type { PostCategory } from '@/types/category.type';
import type { PaginatedResponse, ResPostListDTO } from '@/types/post.type';
import { postListPath } from '@/features/posts/shared/utils/post-seo';

import PostCard from './PostCard';
import PostFeaturedCard from './PostFeaturedCard';
import PostPagination from './PostPagination';

interface PostArchiveProps {
  data: PaginatedResponse<ResPostListDTO>;
  section: PostSectionConfig;
  keyword: string;
  page: number;
  categories?: PostCategory[];
  categoryId?: number;
}

export default function PostArchive({
  data,
  section,
  keyword,
  page,
  categories = [],
  categoryId,
}: PostArchiveProps) {
  const posts = data.result || [];
  const showFeatured = page === 1 && !keyword;
  const featured = showFeatured ? posts[0] : undefined;
  const rest = showFeatured ? posts.slice(1) : posts;
  const listPath = postListPath(section.basePath);

  const listHref = (nextPage: number, nextCategory = categoryId) => {
    const query = new URLSearchParams();
    if (keyword) query.set('q', keyword);
    if (section.showCategoryFilter && nextCategory) query.set('category', String(nextCategory));
    if (nextPage > 1) query.set('page', String(nextPage));
    const suffix = query.toString();
    return `${listPath}${suffix ? `?${suffix}` : ''}`;
  };

  return (
    <div lang="vi">
      <section
        className="py-16 lg:py-20"
        style={{
          background: 'linear-gradient(135deg, var(--hero-start) 0%, var(--hero-middle) 100%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
            {section.eyebrow}
          </div>
          <h1 className="mb-4 font-display text-4xl font-bold text-[var(--dark-text)] lg:text-5xl">
            {section.title}
          </h1>
          <p className="mb-8 max-w-2xl text-lg text-[var(--dark-text-secondary)]">
            {section.description}
          </p>

          <form
            action={listPath}
            method="get"
            className="flex max-w-lg items-center gap-3 rounded-xl border border-[var(--dark-border)] bg-[var(--dark-surface)] px-4 py-3 backdrop-blur-sm"
          >
            <Search size={16} className="text-[var(--dark-text-muted)]" />
            <input
              name="q"
              defaultValue={keyword}
              placeholder={section.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-[var(--dark-text)] outline-none placeholder:text-[var(--dark-text-muted)]"
            />
            {section.showCategoryFilter && categoryId ? (
              <input type="hidden" name="category" value={categoryId} />
            ) : null}
            <button className="text-xs font-semibold text-[var(--dark-text)]">Tìm</button>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {section.showCategoryFilter && categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-10">
            <Link
              href={listHref(1, 0)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                !categoryId
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-text-secondary hover:bg-hover'
              }`}
            >
              Tất cả
            </Link>
            {categories.map((category) => {
              const active = category.categoryId === categoryId;
              return (
                <Link
                  key={category.categoryId}
                  href={listHref(1, category.categoryId)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-surface text-text-secondary hover:bg-hover'
                  }`}
                >
                  {category.categoryName}
                </Link>
              );
            })}
          </div>
        )}

        {featured && (
          <PostFeaturedCard
            post={featured}
            basePath={section.basePath}
            badge={section.featuredBadge}
            detailLabel={section.detailLabel}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rest.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              basePath={section.basePath}
              detailLabel={section.detailLabel}
            />
          ))}
        </div>

        {!posts.length && (
          <div className="py-20 text-center text-text-muted">
            <p className="text-lg font-medium text-text-secondary">{section.emptyTitle}</p>
            <p className="text-sm mt-1">{section.emptyDescription}</p>
          </div>
        )}

        <PostPagination
          page={page}
          totalPages={data.meta.pages}
          hrefForPage={(nextPage) => listHref(nextPage)}
          ariaLabel={`Phân trang ${section.eyebrow.toLowerCase()}`}
        />
      </div>
    </div>
  );
}
