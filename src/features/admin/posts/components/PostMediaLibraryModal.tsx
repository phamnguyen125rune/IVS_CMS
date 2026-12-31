import { ListMediaLibrary } from '@/components/admin/list-management';
import type { Media } from '@/types/media.type';

interface PostMediaLibraryModalProps {
  open: boolean;
  loading: boolean;
  items: Media[];

  search: string;
  onSearchChange: (value: string) => void;
  onSearch: (keyword: string) => void;

  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;

  onClose: () => void;
  onSelect: (media: Media) => void;
}

export default function PostMediaLibraryModal(props: PostMediaLibraryModalProps) {
  return <ListMediaLibrary {...props} />;
}
