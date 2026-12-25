/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import type { ResPostListDTO } from '@/types/post.type';
import { postSectionPath } from '@/features/posts/shared/utils/post-seo';
import { formatPostDate } from '@/features/posts/shared/utils/post-view';

interface PostCardProps {
  post: ResPostListDTO;
  basePath: string;
  detailLabel: string;
}

export default function PostCard({ post, basePath, detailLabel }: PostCardProps) {
  return (
    <Link href={postSectionPath(post.slug, basePath)} className="group block h-full">
      <article className="h-full overflow-hidden rounded-2xl border border-border bg-surface transition-all hover:shadow-lg">
        <div className="aspect-video overflow-hidden bg-surface-tertiary">
          {post.featuredMedia ? (
            <img
              src={post.featuredMedia}
              alt={post.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="h-full w-full bg-surface-tertiary" />
          )}
        </div>

        <div className="p-5 flex flex-col min-h-[220px]">
          <div className="flex items-center gap-2 mb-3">
            <span className="rounded-full bg-surface-tertiary px-2.5 py-1 text-xs text-text-secondary">
              {post.category?.name || 'Bài viết'}
            </span>
          </div>

          <h3 className="mb-2 line-clamp-2 font-display font-semibold leading-snug text-text transition-colors group-hover:text-primary">
            {post.title}
          </h3>

          {post.summary ? (
            <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-text-secondary">
              {post.summary}
            </p>
          ) : (
            <div className="flex-1" />
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="truncate text-xs text-text-muted">
              {post.author?.name || 'System'}
              {post.publishedAt ? ` · ${formatPostDate(post.publishedAt)}` : ''}
            </div>
            <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary transition-all group-hover:gap-2">
              {detailLabel} <ArrowRight size={11} />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
