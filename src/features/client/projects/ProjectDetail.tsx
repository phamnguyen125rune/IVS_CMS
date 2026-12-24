'use client';

import { useEffect, useState } from 'react';
import {
  LocalizedLink as Link,
  useLocalizedParams as useParams,
} from '@/components/navigation/LocalizedLink';
import { Loader2 } from 'lucide-react';
import { projectService } from '@/services/project.service';
import { recordToProjectDraft } from '@/features/projects/project.constants';
import type { ProjectDraft, ProjectRecord } from '@/types/project.type';
import ProjectDetailView from './ProjectDetailView';

interface ProjectDetailProps {
  initialProject?: ProjectRecord | null;
  initialRelated?: ProjectRecord[];
}

export default function ProjectDetail({
  initialProject,
  initialRelated = [],
}: ProjectDetailProps) {
  const params = useParams();
  const identifier = typeof params?.id === 'string' ? params.id : '';

  const [draft, setDraft] = useState<ProjectDraft | null>(() =>
    initialProject ? recordToProjectDraft(initialProject) : null
  );
  const [related, setRelated] = useState<ProjectRecord[]>(initialRelated);
  const [loading, setLoading] = useState(initialProject === undefined);
  const [notFound, setNotFound] = useState(initialProject === null);

  useEffect(() => {
    if (initialProject !== undefined || !identifier) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    Promise.all([
      projectService.getPublicProjectDetail(identifier),
      projectService.getRelatedProjects(identifier, 3).catch(() => null),
    ])
      .then(([detailRes, relRes]) => {
        if (cancelled) return;
        if (detailRes?.projectId) {
          setDraft(recordToProjectDraft(detailRes));
        } else {
          setNotFound(true);
        }
        if (Array.isArray(relRes)) {
          setRelated(relRes);
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [identifier, initialProject]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-text-muted">
        <Loader2 size={18} className="animate-spin" /> Đang tải chi tiết dự án...
      </div>
    );
  }

  if (notFound || !draft) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-display mb-3 text-2xl font-bold text-text">Không tìm thấy dự án</h1>
        <p className="mb-6 text-sm text-text-muted">
          Dự án này không tồn tại hoặc hiện đang tạm ẩn.
        </p>
        <Link
          to="/du-an"
          className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Quay lại danh sách dự án
        </Link>
      </div>
    );
  }

  return <ProjectDetailView data={draft} relatedProjects={related} />;
}
