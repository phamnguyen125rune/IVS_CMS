import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Save, X, ChevronDown, Check } from 'lucide-react';
import { UserFormValues, UserResponse, UserRoleOption } from '@/types/user.type';
import { resolveAssetUrl } from '@/utils/asset-url';
import { getUserInitial } from '../utils/user.utils';

interface UserFormModalProps {
  form: UserFormValues;
  editingUser: UserResponse | null;
  defaultRole: UserRoleOption | null;
  saving: boolean;
  uploadingAvatar: boolean;
  onChange: (patch: Partial<UserFormValues>) => void;
  onAvatarChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function UserFormModal({
  form,
  editingUser,
  defaultRole,
  saving,
  uploadingAvatar,
  onChange,
  onAvatarChange,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const isEditing = Boolean(editingUser);

  const [genderDropdownOpen, setGenderDropdownOpen] = useState(false);
  const genderDropdownRef = useRef<HTMLDivElement>(null);

  const genderOptions = [
    { value: 'MALE', label: 'Nam' },
    { value: 'FEMALE', label: 'Nữ' },
    { value: 'OTHERS', label: 'Khác' },
  ];

  const selectedGender =
    genderOptions.find((option) => option.value === form.gender)?.label || 'Chọn giới tính';

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        genderDropdownRef.current &&
        !genderDropdownRef.current.contains(event.target as Node)
      ) {
        setGenderDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl shadow-2xl"
        style={{ background: 'var(--surface)' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              {isEditing ? 'Chỉnh sửa người dùng' : 'Thêm người dùng'}
            </h2>

            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {isEditing
                ? `Mã nhân viên: ${editingUser?.employeeCode || '-'}`
                : 'Tài khoản mới dùng mật khẩu mặc định 123456'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {isEditing && (
            <div
              className="mb-5 flex flex-wrap items-center gap-4 rounded-lg border p-4"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface-secondary)',
              }}
            >
              {form.avatarUrl ? (
                <img
                  src={resolveAssetUrl(form.avatarUrl)}
                  alt={form.fullName}
                  className="h-20 w-20 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-blue-100 text-xl font-bold text-blue-700">
                  {getUserInitial(form.fullName)}
                </div>
              )}

              <div className="min-w-52 flex-1">
                <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                  Ảnh đại diện
                </div>

                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  JPEG, PNG, GIF hoặc WebP; tối đa 5MB.
                </p>
              </div>

              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">
                {uploadingAvatar ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <ImagePlus size={16} />
                )}
                Chọn ảnh
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={onAvatarChange}
                  className="hidden"
                  disabled={uploadingAvatar}
                />
              </label>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Họ và tên" required>
              <input
                value={form.fullName}
                onChange={(event) => onChange({ fullName: event.target.value })}
                className={inputClass}
                placeholder="Nhập họ và tên"
                required
              />
            </Field>

            <Field label="Email" required>
              <input
                type="email"
                value={form.email}
                onChange={(event) => onChange({ email: event.target.value })}
                className={inputClass}
                placeholder="name@company.com"
                required
              />
            </Field>

            <Field label="Số điện thoại">
              <input
                value={form.phoneNumber}
                onChange={(event) => onChange({ phoneNumber: event.target.value })}
                className={inputClass}
                placeholder="0900000000"
              />
            </Field>

            <Field label="Giới tính">
              <div ref={genderDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setGenderDropdownOpen((prev) => !prev)}
                  aria-label="Chọn giới tính"
                  aria-expanded={genderDropdownOpen}
                  className="flex h-11 w-full items-center justify-between rounded-lg border bg-transparent px-3 text-sm outline-none transition-colors"
                  style={{
                    borderColor: genderDropdownOpen ? 'var(--primary)' : 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                >
                  <span>{selectedGender}</span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${genderDropdownOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-secondary)' }}
                  />
                </button>

                {genderDropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 top-full z-50 mt-1 w-full overflow-y-auto rounded-lg border p-1 shadow-xl"
                    style={{
                      borderColor: 'var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  >
                    {genderOptions.map((option) => {
                      const selected = form.gender === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            onChange({
                              gender: option.value as UserFormValues['gender'],
                            });
                            setGenderDropdownOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))]"
                          style={{
                            background: selected
                              ? 'color-mix(in srgb, var(--primary) 12%, var(--surface))'
                              : undefined,
                            color: selected ? 'var(--primary)' : 'var(--text)',
                            fontWeight: selected ? 600 : 400,
                          }}
                        >
                          {option.label}
                          {selected && (
                            <Check size={15} style={{ color: 'var(--primary)' }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Field>

            <Field label="Ngày sinh">
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => onChange({ dateOfBirth: event.target.value })}
                className={inputClass}
              />
            </Field>

            <Field label="Vai trò">
              <div
                aria-disabled="true"
                className={`${inputClass} pointer-events-none flex items-center opacity-60`}
                style={{
                  borderColor: 'var(--border-strong)',
                  background: 'var(--surface-tertiary)',
                  color: 'var(--text-muted)',
                }}
              >
                {defaultRole?.roleName || 'Đang tải...'}
              </div>
            </Field>

            <div className="md:col-span-2">
              <Field label="Địa chỉ">
                <input
                  value={form.address}
                  onChange={(event) => onChange({ address: event.target.value })}
                  className={inputClass}
                  placeholder="Nhập địa chỉ"
                />
              </Field>
            </div>
          </div>
        </div>

        <div
          className="flex shrink-0 justify-end gap-3 border-t px-6 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            Hủy
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex min-w-32 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}

            {isEditing ? 'Lưu thay đổi' : 'Thêm mới'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
        {label}

        {required && (
          <span className="ml-1" style={{ color: 'var(--error)' }}>
            *
          </span>
        )}
      </span>

      {children}
    </label>
  );
}

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--border-strong)] bg-transparent px-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-placeholder)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--primary)_15%,transparent)] disabled:border-[var(--border)] disabled:bg-[var(--surface-tertiary)] disabled:text-[var(--text-muted)]';
