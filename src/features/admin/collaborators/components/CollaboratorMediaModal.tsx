'use client';

import { ListMediaLibrary } from '@/components/admin/list-management';
import type { Media } from '@/types/collaborator.type';

interface Props {
  mediaList: Media[];
  loading: boolean;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  totalPages?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onClose: () => void;
  onSelect: (media: Media) => void;
  onSearch?: (keyword: string) => void;
}

export default function CollaboratorMediaModal({
  mediaList,
  loading,
  page = 1,
  pageSize = 10,
  totalItems = 0,
  totalPages = 1,
  onPageChange,
  onPageSizeChange,
  onClose,
  onSelect,
  onSearch,
}: Props) {
  return (
    <ListMediaLibrary
      open
      loading={loading}
      items={mediaList}
      page={page}
      pageSize={pageSize}
      totalItems={totalItems}
      totalPages={totalPages}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onSearch={onSearch ?? (() => {})}
      onClose={onClose}
      onSelect={onSelect}
    />
  );
}
