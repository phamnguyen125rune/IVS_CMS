import { type FormEvent, useId } from 'react';
import { Save } from 'lucide-react';
import { Button, Input, Modal, Select } from '@/components/ui';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import type { UserFormValues, UserResponse, UserRoleOption } from '@/types/user.type';

interface UserFormModalProps {
  form: UserFormValues;
  editingUser: UserResponse | null;
  defaultRole: UserRoleOption | null;
  saving: boolean;
  onChange: (patch: Partial<UserFormValues>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHERS', label: 'Khác' },
];

export default function UserFormModal({
  form,
  editingUser,
  defaultRole,
  saving,
  onChange,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const isEditing = Boolean(editingUser);
  const formId = useId();

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isEditing ? 'Chỉnh sửa người dùng' : 'Thêm người dùng'}
      description={
        isEditing
          ? `Mã nhân viên: ${editingUser?.employeeCode || '-'}`
          : 'Tài khoản mới dùng mật khẩu mặc định 123456'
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
      <form id={formId} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
        <Input
          label="Họ và tên"
          value={form.fullName}
          onChange={(event) => onChange({ fullName: event.target.value })}
          placeholder="Nhập họ và tên"
          required
        />

        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(event) => onChange({ email: event.target.value })}
          placeholder="name@company.com"
          required
        />

        <Input
          label="Số điện thoại"
          value={form.phoneNumber}
          onChange={(event) => onChange({ phoneNumber: event.target.value })}
          placeholder="0900000000"
        />

        <Select
          label="Giới tính"
          value={form.gender}
          options={GENDER_OPTIONS}
          onChange={(event) => onChange({ gender: event.target.value as UserFormValues['gender'] })}
        />

        <Input
          label="Ngày sinh"
          type="date"
          value={form.dateOfBirth}
          onChange={(event) => onChange({ dateOfBirth: event.target.value })}
        />

        <Input label="Vai trò" value={defaultRole?.roleName || 'Đang tải...'} disabled readOnly />

        <div className="md:col-span-2">
          <Input
            label="Địa chỉ"
            value={form.address}
            onChange={(event) => onChange({ address: event.target.value })}
            placeholder="Nhập địa chỉ"
          />
        </div>
      </form>
    </Modal>
  );
}
