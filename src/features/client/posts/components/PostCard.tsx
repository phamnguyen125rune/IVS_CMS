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

export default function PostCard({ post, basePath }: PostCardProps) {
  return (
    <Link href={postSectionPath(post.slug, basePath)} className="group block">
      <article className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-blue-500/40 hover:bg-surface-secondary/40">
        <div className="h-24 w-32 sm:h-28 sm:w-40 shrink-0 overflow-hidden rounded-lg bg-surface-tertiary">
          {post.featuredMedia ? (
            <img
              src={post.featuredMedia}
              alt={post.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-surface-tertiary" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2 text-xs text-text-muted">
            <span className="font-medium text-blue-600">{post.category?.name || 'Bài viết'}</span>
            {post.publishedAt && (
              <>
                <span>•</span>
                <time>{formatPostDate(post.publishedAt)}</time>
              </>
            )}
          </div>

          <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-text transition-colors group-hover:text-blue-600">
            {post.title}
          </h3>

          {post.summary && (
            <p className="mt-1.5 line-clamp-1 text-sm text-text-secondary">
              {post.summary}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}
