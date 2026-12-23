'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  ImageMinus,
  ImagePlus,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { ConfirmDialog, useToast } from '@/components/ui';
import ProfileMfaSection from '@/features/admin/profile/ProfileMfaSection';
import ProfileSessionsSection from '@/features/admin/profile/ProfileSessionsSection';
import { UserGender, UserResponse } from '@/types/user.type';
import { calculateAge } from '@/features/admin/profile/utils/age';
import { resolveAssetUrl } from '@/utils/asset-url';

const DEFAULT_PASSWORD = '123456';

type ProfileForm = {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  gender: UserGender;
  dateOfBirth: string;
  avatarUrl: string;
};

type PasswordForm = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const emptyProfileForm: ProfileForm = {
  fullName: '',
  email: '',
  phoneNumber: '',
  address: '',
  gender: 'OTHERS',
  dateOfBirth: '',
  avatarUrl: '',
};

const emptyPasswordForm: PasswordForm = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function Profile() {
  const toast = useToast();
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm);
  const [passwordForm, setPasswordForm] = useState<PasswordForm>(emptyPasswordForm);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [confirmingAvatarRemoval, setConfirmingAvatarRemoval] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/auth/profile')
      .then(readJson)
      .then((data: UserResponse) => {
        if (!active) return;
        setProfile(data);
        setForm({
          fullName: data.fullName || '',
          email: data.email,
          phoneNumber: data.phoneNumber || '',
          address: data.address || '',
          gender: data.gender || 'OTHERS',
          dateOfBirth: data.dateOfBirth || '',
          avatarUrl: data.avatarUrl || '',
        });
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không tải được hồ sơ');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    clearFeedback();

    try {
      const data = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullname: form.fullName.trim(),
          phone: form.phoneNumber.trim(),
          age: calculateAge(form.dateOfBirth),
          address: form.address?.trim(),
          gender: form.gender,
          dateOfBirth: form.dateOfBirth || undefined,
        }),
      }).then(readJson);

      setProfile(data);
      toast.success('Đã lưu thông tin hồ sơ cá nhân');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingAvatar(true);
    clearFeedback();

    try {
      const formData = new FormData();
      formData.append('file', file);

      const data = await fetch('/api/users/avatar', {
        method: 'POST',
        body: formData,
      }).then(readJson);

      setForm((value) => ({ ...value, avatarUrl: data.avatarUrl }));
      setProfile((value) => (value ? { ...value, avatarUrl: data.avatarUrl } : value));
      toast.success('Đã cập nhật ảnh đại diện');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không upload được ảnh đại diện');
    } finally {
      setUploadingAvatar(false);
      event.target.value = '';
    }
  }

  async function removeAvatar() {
    if (!form.avatarUrl || removingAvatar) {
      return;
    }

    setRemovingAvatar(true);
    clearFeedback();

    try {
      await fetch('/api/users/avatar', { method: 'DELETE' }).then(readJson);
      setForm((value) => ({ ...value, avatarUrl: '' }));
      setProfile((value) => (value ? { ...value, avatarUrl: '' } : value));
      toast.success('Đã bỏ ảnh đại diện');
      setConfirmingAvatarRemoval(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không bỏ được ảnh đại diện');
    } finally {
      setRemovingAvatar(false);
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    clearFeedback();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    setSavingPassword(true);
    try {
      await fetch('/api/auth/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        }),
      }).then(readJson);

      setPasswordForm(emptyPasswordForm);
      toast.success('Đã đổi mật khẩu. Bây giờ bạn có thể sử dụng đầy đủ các chức năng CMS.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được mật khẩu');
    } finally {
      setSavingPassword(false);
    }
  }

  function clearFeedback() {
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Hồ sơ cá nhân</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Nhân sự tự cập nhật thông tin cá nhân và đổi mật khẩu tại đây.
          </p>
        </div>
        {profile && (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
            {profile.avatarUrl ? (
              <img
                src={resolveAssetUrl(profile.avatarUrl)}
                className="h-10 w-10 rounded-lg object-cover"
                alt={profile.fullName}
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light font-bold text-primary-text">
                {getInitial(profile.fullName)}
              </div>
            )}
            <div>
              <div className="text-sm font-semibold text-text">{profile.email}</div>
              <div className="text-xs text-text-muted">
                {profile.employeeCode || 'Chưa có mã'} ·{' '}
                {profile.role?.roleName || 'Chưa có vai trò'}
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-error bg-error-light px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-muted">
          <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
          Đang tải hồ sơ...
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <form
            onSubmit={saveProfile}
            className="rounded-lg border border-border bg-surface p-5 shadow-sm"
          >
            <SectionTitle icon={<UserRound size={18} />} title="Thông tin cá nhân" />
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface-secondary p-4">
              {form.avatarUrl ? (
                <img
                  src={resolveAssetUrl(form.avatarUrl)}
                  className="h-20 w-20 rounded-lg object-cover"
                  alt={form.fullName || 'Ảnh đại diện'}
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-primary-light text-xl font-bold text-primary-text">
                  {getInitial(form.fullName || profile?.fullName || '')}
                </div>
              )}
              <div className="min-w-56 flex-1">
                <div className="text-sm font-semibold text-text">Ảnh đại diện</div>
                <p className="mt-1 text-xs text-text-muted">
                  Chọn ảnh từ thư mục máy tính để đặt làm ảnh đại diện.
                </p>
              </div>
              <div className="mt-5 grid gap-4 md:grid-rows-2">
                <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover">
                  {uploadingAvatar ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ImagePlus size={16} />
                  )}
                  Chọn ảnh
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={uploadAvatar}
                    className="hidden"
                    disabled={uploadingAvatar || removingAvatar}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setConfirmingAvatarRemoval(true)}
                  disabled={removingAvatar || uploadingAvatar || !form.avatarUrl}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-error px-4 text-sm font-semibold text-primary-foreground transition hover:bg-error-hover disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {removingAvatar ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ImageMinus size={16} />
                  )}
                  Bỏ ảnh
                </button>
              </div>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <Field label="Họ và tên">
                <input
                  value={form.fullName || ''}
                  onChange={(event) =>
                    setForm((value) => ({ ...value, fullName: event.target.value }))
                  }
                  className={inputClass}
                  required
                />
              </Field>
              <Field label="Email đăng nhập">
                <input value={form.email} className={inputClass} disabled />
              </Field>
              <Field label="Số điện thoại">
                <input
                  value={form.phoneNumber || ''}
                  onChange={(event) =>
                    setForm((value) => ({ ...value, phoneNumber: event.target.value }))
                  }
                  className={inputClass}
                  placeholder="0900 000 000"
                />
              </Field>
              <Field label="Giới tính">
                <select
                  value={form.gender}
                  onChange={(event) =>
                    setForm((value) => ({ ...value, gender: event.target.value as UserGender }))
                  }
                  className={inputClass}
                >
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHERS">Khác</option>
                </select>
              </Field>
              <Field label="Ngày sinh">
                <input
                  type="date"
                  value={form.dateOfBirth || ''}
                  onChange={(event) =>
                    setForm((value) => ({ ...value, dateOfBirth: event.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Địa chỉ">
                  <input
                    value={form.address || ''}
                    onChange={(event) =>
                      setForm((value) => ({ ...value, address: event.target.value }))
                    }
                    className={inputClass}
                    placeholder="Nhập địa chỉ"
                  />
                </Field>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
            >
              {savingProfile ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Lưu hồ sơ
            </button>
          </form>

          <form
            onSubmit={changePassword}
            className="rounded-lg border border-border bg-surface p-5 shadow-sm"
          >
            <SectionTitle icon={<KeyRound size={18} />} title="Đổi mật khẩu" />
            <div className="mt-5 space-y-4">
              <Field label="Mật khẩu hiện tại">
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={passwordForm.oldPassword}
                    onChange={(event) =>
                      setPasswordForm((value) => ({ ...value, oldPassword: event.target.value }))
                    }
                    className={`${inputClass} pr-11`}
                    placeholder={DEFAULT_PASSWORD}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((value) => !value)}
                    aria-label={
                      showCurrentPassword ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'
                    }
                    aria-pressed={showCurrentPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-text-muted"
                  >
                    {showCurrentPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
              <Field label="Mật khẩu mới">
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      setPasswordForm((value) => ({ ...value, newPassword: event.target.value }))
                    }
                    className={`${inputClass} pr-11`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((value) => !value)}
                    aria-label={showNewPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                    aria-pressed={showNewPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-text-muted"
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
              <Field label="Nhập lại mật khẩu mới">
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={passwordForm.confirmPassword}
                    onChange={(event) =>
                      setPasswordForm((value) => ({
                        ...value,
                        confirmPassword: event.target.value,
                      }))
                    }
                    className={`${inputClass} pr-11`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={
                      showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'
                    }
                    aria-pressed={showConfirmPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-text-muted"
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--dark-background)] px-4 text-sm font-semibold text-[var(--dark-text)] transition hover:bg-[var(--dark-surface)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {savingPassword ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <ShieldCheck size={16} />
              )}
              Đổi mật khẩu
            </button>
          </form>
        </div>
      )}
      {!loading && (
        <div className="space-y-6">
          <ProfileMfaSection />
          <ProfileSessionsSection />
        </div>
      )}
      <ConfirmDialog
        open={confirmingAvatarRemoval}
        onClose={() => setConfirmingAvatarRemoval(false)}
        onConfirm={removeAvatar}
        title="Xác nhận bỏ ảnh đại diện"
        message="Bạn có chắc muốn bỏ ảnh đại diện hiện tại không?"
        confirmText="Đồng ý"
        cancelText="Hủy bỏ"
        danger
        loading={removingAvatar}
      />
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-text-secondary">
      {icon}
      {title}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-text-secondary">{label}</span>
      {children}
    </label>
  );
}

async function readJson(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
  }
  return data;
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || 'U';
}

const inputClass =
  'h-11 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary focus:ring-4 focus:ring-primary-light disabled:bg-surface-tertiary disabled:text-text-muted';
