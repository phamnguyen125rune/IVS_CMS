import { notFound } from 'next/navigation';
import ProjectEditorPage from '@/features/admin/projects/ProjectEditorPage';

interface AdminProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminProjectDetailPage({ params }: AdminProjectDetailPageProps) {
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    notFound();
  }
  return <ProjectEditorPage projectId={projectId} />;
}
