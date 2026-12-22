import Link from 'next/link';

import { paginationItems } from '@/features/posts/shared/utils/post-view';

interface PostPaginationProps {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  ariaLabel?: string;
}

export default function PostPagination({
  page,
  totalPages,
  hrefForPage,
  ariaLabel = 'Phân trang bài viết',
}: PostPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      className="mt-10 flex flex-wrap items-center justify-center gap-2 text-sm"
      aria-label={ariaLabel}
    >
      <Link
        rel={page > 1 ? 'prev' : undefined}
        href={hrefForPage(page > 1 ? page - 1 : 1)}
        aria-disabled={page === 1}
        className={`rounded-xl border border-border bg-surface px-3.5 py-2 transition-colors ${
          page === 1
            ? 'pointer-events-none opacity-40 text-text-muted'
            : 'text-text-secondary hover:border-primary-soft hover:text-primary'
        }`}
      >
        Trước
      </Link>

      {paginationItems(page, totalPages).map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1.5 text-text-muted">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefForPage(item)}
            aria-current={item === page ? 'page' : undefined}
            className={`min-w-10 rounded-xl border px-3 py-2 text-center font-medium transition-colors ${
              item === page
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border bg-surface text-text-secondary hover:border-primary-soft hover:text-primary'
            }`}
          >
            {item}
          </Link>
        )
      )}

      <Link
        rel={page < totalPages ? 'next' : undefined}
        href={hrefForPage(page < totalPages ? page + 1 : totalPages)}
        aria-disabled={page >= totalPages}
        className={`rounded-xl border border-border bg-surface px-3.5 py-2 transition-colors ${
          page >= totalPages
            ? 'pointer-events-none opacity-40 text-text-muted'
            : 'text-text-secondary hover:border-primary-soft hover:text-primary'
        }`}
      >
        Sau
      </Link>
    </nav>
  );
}
