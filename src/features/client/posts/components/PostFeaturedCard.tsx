/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import type { ResPostListDTO } from '@/types/post.type';
import { postSectionPath } from '@/features/posts/shared/utils/post-seo';
import { formatPostDate } from '@/features/posts/shared/utils/post-view';

interface PostFeaturedCardProps {
  post: ResPostListDTO;
  basePath: string;
  badge: string;
  detailLabel: string;
}

export default function PostFeaturedCard({
  post,
  basePath,
  badge,
  detailLabel,
}: PostFeaturedCardProps) {
  return (
    <Link href={postSectionPath(post.slug, basePath)} className="group block mb-10">
      <article className="grid grid-cols-1 gap-6 overflow-hidden rounded-2xl border border-border bg-surface transition-all hover:shadow-xl lg:grid-cols-2">
        <div className="aspect-video overflow-hidden bg-surface-tertiary">
          {post.featuredMedia ? (
            <img
              src={post.featuredMedia}
              alt={post.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="h-full w-full bg-surface-tertiary" />
          )}
        </div>

        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
              {badge}
            </span>
            <span className="rounded-full bg-surface-tertiary px-2.5 py-1 text-xs text-text-secondary">
              {post.category?.name || 'Bài viết'}
            </span>
          </div>

          <h2 className="mb-3 text-2xl font-display font-bold leading-tight text-text transition-colors group-hover:text-primary">
            {post.title}
          </h2>

          {post.summary && (
            <p className="mb-5 line-clamp-3 leading-relaxed text-text-secondary">{post.summary}</p>
          )}

          <div className="flex items-center gap-3 text-xs text-text-muted">
            <span>{post.author?.name || 'System'}</span>
            {post.publishedAt && (
              <>
                <span>·</span>
                <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
              </>
            )}
          </div>

          <div className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-primary transition-all group-hover:gap-3">
            {detailLabel} <ArrowRight size={15} />
          </div>
        </div>
      </article>
    </Link>
  );
}
