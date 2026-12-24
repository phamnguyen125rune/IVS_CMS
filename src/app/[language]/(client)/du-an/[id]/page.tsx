import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectDetail from '@/features/client/projects/ProjectDetail';
import { projectService } from '@/services/project.service';
import { parseProjectContent } from '@/features/projects/project.constants';
import { getSiteUrl } from '@/features/posts/shared/utils/post-seo';
import type { ProjectRecord } from '@/types/project.type';

interface ProjectDetailPageProps {
  params: Promise<{ language: string; id: string }>;
}

async function fetchProjectSafely(identifier: string): Promise<ProjectRecord | null> {
  try {
    const res = await projectService.getPublicProjectDetail(identifier);
    return res?.projectId ? res : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { language, id } = await params;
  const project = await fetchProjectSafely(id);
  if (!project) {
    return {
      title: 'Không tìm thấy dự án',
    };
  }

  const content = parseProjectContent(project.contentJson);
  const title = content.settings.seoTitle?.trim() || project.title;
  const description = content.settings.seoDescription?.trim() || project.summary || undefined;
  const ogImage = content.settings.seoOgImageUrl?.trim() || project.heroImageUrl?.trim() || undefined;
  const canonicalUrl = `${getSiteUrl()}/${language || 'vi'}/du-an/${project.slug || project.projectId}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'article',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { id } = await params;
  const project = await fetchProjectSafely(id);
  if (!project) {
    notFound();
  }
  let related: ProjectRecord[] = [];
  try {
    const relRes = await projectService.getRelatedProjects(project.slug || id, 3);
    related = Array.isArray(relRes) ? relRes : [];
  } catch {
    related = [];
  }
  return <ProjectDetail initialProject={project} initialRelated={related} />;
}
