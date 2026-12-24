import type { MetadataRoute } from 'next';

import { RECRUITMENT_POST_SECTION } from '@/config/post-sections';
import { postService } from '@/services/post.service';
import { projectService } from '@/services/project.service';
import { getSiteUrl, postPath, postSectionPath } from '@/features/posts/shared/utils/post-seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const fixedEntries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/vi` },
    { url: `${siteUrl}/vi/bai-viet` },
    { url: `${siteUrl}/vi/tuyen-dung` },
    { url: `${siteUrl}/vi/du-an` },
  ];

  const [postsResult, projectsResult] = await Promise.allSettled([
    postService.getPublicPosts({}, 1, 1000),
    projectService.getPublicProjects({ page: 1, size: 1000 }),
  ]);

  const postEntries: MetadataRoute.Sitemap =
    postsResult.status === 'fulfilled'
      ? (postsResult.value.result || []).map((post) => {
          const isRecruitment = post.category?.id === RECRUITMENT_POST_SECTION.categoryId;
          return {
            url: `${siteUrl}${
              isRecruitment
                ? postSectionPath(post.slug, RECRUITMENT_POST_SECTION.basePath)
                : postPath(post.slug)
            }`,
            lastModified: post.updatedAt || post.publishedAt || post.createdAt,
          };
        })
      : [];

  const projectEntries: MetadataRoute.Sitemap =
    projectsResult.status === 'fulfilled'
      ? (projectsResult.value.result || []).map((project) => ({
          url: `${siteUrl}/vi/du-an/${project.slug || project.projectId}`,
          lastModified: project.updatedAt || project.createdAt || undefined,
        }))
      : [];

  return [...fixedEntries, ...postEntries, ...projectEntries];
}
