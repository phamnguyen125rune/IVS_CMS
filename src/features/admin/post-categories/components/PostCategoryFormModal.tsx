import { type FormEvent, useId } from 'react';
import { Save } from 'lucide-react';

import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { Button, Input, Modal } from '@/components/ui';

import type {
  PostCategoryFormValues,
  PostCategoryRow,
  PostCategoryTab,
} from '../hooks/usePostCategories';

interface PostCategoryFormModalProps {
  activeTab: PostCategoryTab;
  form: PostCategoryFormValues;
  editingItem: PostCategoryRow | null;
  saving: boolean;
  onChange: (patch: Partial<PostCategoryFormValues>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function PostCategoryFormModal({
  activeTab,
  form,
  editingItem,
  saving,
  onChange,
  onClose,
  onSubmit,
}: PostCategoryFormModalProps) {
  const isEditing = Boolean(editingItem);
  const isCategoryTab = activeTab === 'categories';
  const formId = useId();

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={
        isCategoryTab
          ? isEditing
            ? 'Đổi tên danh mục bài viết'
            : 'Thêm danh mục bài viết'
          : 'Thêm thẻ từ khóa'
      }
      description={
        isEditing
          ? 'Backend hiện chỉ hỗ trợ đổi tên, giữ nguyên đường dẫn (slug).'
          : 'Đường dẫn (slug) sẽ tự tạo theo tên nếu bạn để trống.'
      }
      footer={
        <>
          <Button type="button" variant="outline" size="compact" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={formId}
            size="compact"
            loading={saving}
            style={LIST_BUTTON_STYLES.primary}
            className="hover:brightness-90"
          >
            {!saving && <Save className="h-3.5 w-3.5" />}
            {isEditing ? 'Lưu thay đổi' : 'Thêm mới'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
        <Input
          label={isCategoryTab ? 'Tên danh mục bài viết' : 'Tên thẻ từ khóa'}
          value={form.name}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="Nhập tên..."
          required
        />

        <Input
          label="Đường dẫn (slug)"
          value={form.slug}
          disabled={isEditing}
          onChange={(event) => onChange({ slug: event.target.value })}
          placeholder={isCategoryTab ? 'ten-danh-muc-bai-viet' : 'ten-the-tu-khoa'}
          className="font-mono"
          hint={isEditing ? 'Backend hiện chỉ hỗ trợ đổi tên, không đổi slug.' : undefined}
        />
      </form>
    </Modal>
  );
}
