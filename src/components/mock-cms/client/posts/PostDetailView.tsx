/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { ArrowLeft, Clock, Hash } from 'lucide-react';

import type { PostSectionConfig } from '@/config/post-sections';
import type { ResPostDTO, ResPostListDTO } from '@/types/post.type';
import { getPostDisplayTags } from '@/utils/post-display-tags';
import { postDate, postListPath, postSectionPath } from '@/utils/post-seo';
import { formatPostDate } from '@/utils/post-view';
import { sanitizeHtmlContent } from '@/utils/sanitize';

interface PostDetailViewProps {
  post: ResPostDTO;
  section: PostSectionConfig;
  recentPosts?: ResPostListDTO[];
}

export default function PostDetailView({ post, section, recentPosts = [] }: PostDetailViewProps) {
  const displayTags = getPostDisplayTags(post);
  const heroImage = post.metadata?.openGraph?.imageUrl || post.mediaList?.[0]?.filePath;
  const authorInitial = (post.author?.name || 'S').trim().charAt(0).toUpperCase();
  const visibleRecentPosts = recentPosts.filter((item) => item.id !== post.id).slice(0, 5);

  return (
    <div lang="vi" className="max-w-7xl mx-auto px-6 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <article className="lg:col-span-2 min-w-0">
          <Link
            href={postListPath(section.basePath)}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft size={15} /> {section.backLabel}
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            {post.category?.name && (
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                {post.category.name}
              </span>
            )}
            {post.publishedAt && (
              <time
                dateTime={postDate(post.publishedAt)}
                className="flex items-center gap-1 rounded-full bg-surface-tertiary px-2.5 py-1 text-xs text-text-secondary"
              >
                <Clock size={12} /> {formatPostDate(post.publishedAt)}
              </time>
            )}
          </div>

          <h1 className="mb-5 font-display text-3xl font-bold leading-tight text-text lg:text-4xl">
            {post.title}
          </h1>

          <div className="mb-6 flex items-center gap-4 border-b border-border pb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-lg font-bold text-primary-text">
              {authorInitial}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-text">{post.author?.name || 'System'}</p>
              {post.createdAt && (
                <p className="mt-0.5 text-xs text-text-muted">
                  Tạo ngày {formatPostDate(post.createdAt)}
                </p>
              )}
            </div>
          </div>

          {heroImage && (
            <div className="mb-8 flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-border-light bg-surface-tertiary shadow-sm">
              <img src={heroImage} alt={post.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div className="prose max-w-none">
            {post.summary && (
              <p className="mb-6 rounded-r-lg border-l-4 border-primary bg-primary-light py-3 pl-4 text-lg font-medium italic leading-relaxed text-text-secondary">
                {post.summary}
              </p>
            )}
            <div
              className="content-html space-y-5 text-base leading-relaxed text-text-secondary"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(post.content) }}
            />
          </div>

          {displayTags.length > 0 && (
            <section
              className="mt-10 border-t border-border pt-6"
              aria-labelledby="post-tags-title"
            >
              <div className="flex items-center gap-2 mb-4">
                <Hash size={16} className="text-primary" />
                <h2 id="post-tags-title" className="text-lg font-display font-semibold text-text">
                  Thẻ bài viết
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {displayTags.map((tagName) => (
                  <span
                    key={tagName}
                    className="rounded-full border border-border bg-surface-secondary px-3.5 py-1.5 text-sm font-medium text-text-secondary"
                  >
                    #{tagName}
                  </span>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="space-y-6 lg:sticky lg:top-24 self-start">
          <div className="rounded-2xl border border-border bg-surface p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-4 border-surface bg-primary-light text-3xl font-bold text-primary-text shadow-sm">
              {authorInitial}
            </div>
            <h2 className="text-lg font-display font-semibold text-text">
              {post.author?.name || 'System'}
            </h2>
            <p className="mt-1 inline-block rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary-text">
              Tác giả bài viết
            </p>
          </div>

          {visibleRecentPosts.length > 0 && (
            <section
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
              aria-labelledby="recent-posts-title"
            >
              <h2 id="recent-posts-title" className="mb-4 text-lg font-display font-bold text-text">
                {section.relatedTitle}
              </h2>
              <div className="divide-y divide-border">
                {visibleRecentPosts.map((item) => (
                  <Link
                    key={item.id}
                    href={postSectionPath(item.slug, section.basePath)}
                    className="group flex gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border-light bg-surface-tertiary">
                      {item.featuredMedia ? (
                        <img
                          src={item.featuredMedia}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-surface-tertiary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-text transition-colors group-hover:text-primary">
                        {item.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-text-muted">
                        {item.publishedAt ? (
                          <time dateTime={postDate(item.publishedAt)}>
                            {formatPostDate(item.publishedAt)}
                          </time>
                        ) : null}
                        {item.category?.name ? (
                          <>
                            <span>•</span>
                            <span className="truncate">{item.category.name}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
