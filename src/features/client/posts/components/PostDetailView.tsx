/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { ArrowLeft, Clock, Hash } from 'lucide-react';

import type { PostSectionConfig } from '@/config/post-sections';
import type { ResPostDTO, ResPostListDTO } from '@/types/post.type';
import { getPostDisplayTags } from '@/features/posts/shared/utils/post-display-tags';
import { postDate, postListPath, postSectionPath } from '@/features/posts/shared/utils/post-seo';
import { formatPostDate } from '@/features/posts/shared/utils/post-view';
import { sanitizeHtmlContent } from '@/utils/sanitize';

import PostComments from './PostComments';
import PostTableOfContents from './PostTableOfContents';

interface PostDetailViewProps {
  post: ResPostDTO;
  section: PostSectionConfig;
  recentPosts?: ResPostListDTO[];
}

export default function PostDetailView({ post, section, recentPosts = [] }: PostDetailViewProps) {
  const displayTags = getPostDisplayTags(post);
  const heroImage = post.metadata?.openGraph?.imageUrl || post.mediaList?.[0]?.filePath;
  const authorInitial = (post.author?.name || 'S').trim().charAt(0).toUpperCase();
  const otherPosts = recentPosts.filter((item) => item.id !== post.id);
  const sameCategoryPosts = post.category?.id
    ? otherPosts.filter((item) => item.category?.id === post.category?.id)
    : [];
  const sameCategoryIds = new Set(sameCategoryPosts.map((item) => item.id));
  const fallbackPosts = otherPosts.filter((item) => !sameCategoryIds.has(item.id));
  const visibleRecentPosts = [...sameCategoryPosts, ...fallbackPosts].slice(0, 5);

  return (
    <div lang="vi" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <article className="lg:col-span-8 min-w-0">
          <Link
            href={postListPath(section.basePath)}
            className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-blue-600 mb-6 transition-colors"
          >
            <ArrowLeft size={15} /> {section.backLabel}
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            {post.category?.name && (
              <span className="text-xs font-medium text-white px-3 py-1 rounded-full bg-blue-600">
                {post.category.name}
              </span>
            )}
            {post.publishedAt && (
              <time
                dateTime={postDate(post.publishedAt)}
                className="text-xs bg-surface-tertiary text-text-secondary px-2.5 py-1 rounded-full flex items-center gap-1"
              >
                <Clock size={12} /> {formatPostDate(post.publishedAt)}
              </time>
            )}
          </div>

          <h1 className="font-display font-bold text-3xl lg:text-4xl text-text leading-tight mb-5">
            {post.title}
          </h1>

          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg">
              {authorInitial}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-text text-sm">{post.author?.name || 'System'}</p>
            </div>
          </div>

          {heroImage && (
            <div className="rounded-2xl overflow-hidden aspect-video bg-surface-tertiary mb-8 border border-border shadow-sm flex items-center justify-center">
              <img src={heroImage} alt={post.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div className="prose max-w-none">
            {post.summary && (
              <p className="mb-6 text-base sm:text-lg font-medium leading-relaxed text-text">
                {post.summary}
              </p>
            )}
            <PostTableOfContents />
            <div
              className="text-text-secondary text-base leading-relaxed space-y-5 content-html [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_video]:max-w-full [&_video]:h-auto [&_video]:rounded-xl [&_iframe]:w-full [&_iframe]:max-w-full [&_iframe]:aspect-video [&_iframe]:rounded-xl [&_figure.media]:max-w-full [&_figure.media]:my-6 [&_figure.image]:max-w-full [&_figure.image]:my-6"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(post.content) }}
            />
          </div>

          {displayTags.length > 0 && (
            <section
              className="mt-10 pt-6 border-t border-slate-200"
              aria-labelledby="post-tags-title"
            >
              <div className="flex items-center gap-2 mb-4">
                <Hash size={16} className="text-blue-600" />
                <h2
                  id="post-tags-title"
                  className="font-display font-semibold text-slate-900 text-lg"
                >
                  Thẻ bài viết
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {displayTags.map((tagName) => (
                  <Link
                    key={tagName}
                    href={`${postListPath(section.basePath)}?q=${encodeURIComponent(tagName)}`}
                    className="text-sm px-3.5 py-1.5 rounded-full border border-border text-text-secondary bg-surface-secondary font-medium hover:border-blue-500 hover:text-blue-600 hover:bg-blue-500/5 transition-colors"
                  >
                    #{tagName}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {visibleRecentPosts.length > 0 && (
            <section
              className="mt-10 pt-8 border-t border-border lg:hidden"
              aria-labelledby="mobile-related-posts-title"
            >
              <h2
                id="mobile-related-posts-title"
                className="font-display font-bold text-text text-xl mb-4"
              >
                Đọc tiếp cùng chủ đề
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {visibleRecentPosts.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={postSectionPath(item.slug, section.basePath)}
                    className="group block rounded-xl border border-border bg-surface overflow-hidden"
                  >
                    <div className="aspect-video bg-surface-tertiary overflow-hidden">
                      {item.featuredMedia ? (
                        <img
                          src={item.featuredMedia}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-surface-tertiary" />
                      )}
                    </div>
                    <div className="p-3">
                      <h3 className="text-sm font-semibold text-text leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h3>
                      {item.publishedAt && (
                        <time
                          dateTime={postDate(item.publishedAt)}
                          className="mt-1.5 block text-[11px] text-text-muted"
                        >
                          {formatPostDate(item.publishedAt)}
                        </time>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <PostComments postId={post.id} allowComments={post.allowComments} />
        </article>

        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 self-start">
          {visibleRecentPosts.length > 0 && (
            <section
              className="bg-surface rounded-2xl border border-border p-4 shadow-sm"
              aria-labelledby="recent-posts-title"
            >
              <h2
                id="recent-posts-title"
                className="font-display font-bold text-text text-base mb-3"
              >
                {section.relatedTitle}
              </h2>

              {visibleRecentPosts[0] && (
                <Link
                  href={postSectionPath(visibleRecentPosts[0].slug, section.basePath)}
                  className="group block pb-3 mb-3 border-b border-border"
                >
                  <div className="aspect-video rounded-xl overflow-hidden bg-surface-tertiary border border-border mb-2">
                    {visibleRecentPosts[0].featuredMedia ? (
                      <img
                        src={visibleRecentPosts[0].featuredMedia}
                        alt={visibleRecentPosts[0].title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-surface-tertiary" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-text leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {visibleRecentPosts[0].title}
                  </h3>
                  {visibleRecentPosts[0].publishedAt && (
                    <time
                      dateTime={postDate(visibleRecentPosts[0].publishedAt)}
                      className="mt-1 block text-[11px] text-text-muted"
                    >
                      {formatPostDate(visibleRecentPosts[0].publishedAt)}
                    </time>
                  )}
                </Link>
              )}

              <div className="divide-y divide-border">
                {visibleRecentPosts.slice(1).map((item) => (
                  <Link
                    key={item.id}
                    href={postSectionPath(item.slug, section.basePath)}
                    className="group flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-text leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h3>
                      {item.publishedAt && (
                        <time
                          dateTime={postDate(item.publishedAt)}
                          className="mt-0.5 block text-[11px] text-text-muted"
                        >
                          {formatPostDate(item.publishedAt)}
                        </time>
                      )}
                    </div>
                    <div className="w-14 h-10 rounded-lg overflow-hidden bg-surface-tertiary shrink-0 border border-border">
                      {item.featuredMedia ? (
                        <img
                          src={item.featuredMedia}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-surface-tertiary" />
                      )}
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
