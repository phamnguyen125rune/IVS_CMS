'use client';

import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Calendar,
  Eye,
  EyeOff,
  ImageMinus,
  ImagePlus,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Save,
  Send,
  UserRound,
} from 'lucide-react';
import OtpVerificationModal from '@/components/auth/OtpVerificationModal';
import { ConfirmDialog, Skeleton, SkeletonGroup, useToast } from '@/components/ui';
import { calculateAge } from '@/features/admin/profile/utils/age';
import type { UserGender, UserResponse } from '@/types/user.type';
import { resolveAssetUrl } from '@/utils/asset-url';

type ProfileTab = 'info' | 'password' | 'comments' | 'contacts';

interface ProfileForm {
  fullName: string;
  phoneNumber: string;
  address: string;
  gender: UserGender;
  dateOfBirth: string;
  avatarUrl: string;
}

const emptyProfileForm: ProfileForm = {
  fullName: '',
  phoneNumber: '',
  address: '',
  gender: 'OTHERS',
  dateOfBirth: '',
  avatarUrl: '',
};

export default function ProfilePage() {
  const router = useRouter();
  const params = useParams();
  const toast = useToast();
  const language = (params?.language as string) || 'vi';

  const [activeTab, setActiveTab] = useState<ProfileTab>('info');
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);

  // Email change flow
  const [newEmail, setNewEmail] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailOtpOpen, setEmailOtpOpen] = useState(false);
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);
  const [emailOtpNotice, setEmailOtpNotice] = useState<string | null>(null);

  // Password change flow
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.authenticated === false) {
          throw new Error(data?.message || 'Không thể tải hồ sơ cá nhân.');
        }
        return data as UserResponse;
      })
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setForm({
          fullName: data.fullName || '',
          phoneNumber: data.phoneNumber || '',
          address: data.address || '',
          gender: data.gender || 'OTHERS',
          dateOfBirth: data.dateOfBirth || '',
          avatarUrl: data.avatarUrl || '',
        });
        setNewEmail(data.email || '');
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải hồ sơ cá nhân.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push(`/${language}`);
    router.refresh();
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullname: form.fullName.trim(),
          phone: form.phoneNumber.trim() || null,
          age: calculateAge(form.dateOfBirth),
          address: form.address.trim() || null,
          gender: form.gender,
          dateOfBirth: form.dateOfBirth || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không lưu được thông tin hồ sơ.');
      }
      setProfile(data as UserResponse);
      setForm((prev) => ({
        ...prev,
        fullName: data.fullName || prev.fullName,
        phoneNumber: data.phoneNumber || '',
        address: data.address || '',
        dateOfBirth: data.dateOfBirth || '',
        gender: data.gender || prev.gender,
      }));
      window.dispatchEvent(new Event('profile-updated'));
      toast.success('Đã cập nhật thông tin hồ sơ.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được thông tin hồ sơ.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/users/avatar', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không thể tải ảnh đại diện lên.');
      }
      setForm((prev) => ({ ...prev, avatarUrl: data.avatarUrl }));
      setProfile((prev) => (prev ? { ...prev, avatarUrl: data.avatarUrl } : prev));
      window.dispatchEvent(new Event('profile-updated'));
      toast.success('Đã cập nhật ảnh đại diện.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ảnh đại diện lên.');
    } finally {
      setUploadingAvatar(false);
      event.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!form.avatarUrl || removingAvatar) return;
    setRemovingAvatar(true);
    setError(null);
    try {
      const res = await fetch('/api/users/avatar', { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || 'Không thể gỡ ảnh đại diện.');
      }
      setForm((prev) => ({ ...prev, avatarUrl: '' }));
      setProfile((prev) => (prev ? { ...prev, avatarUrl: '' } : prev));
      setConfirmRemoveAvatar(false);
      window.dispatchEvent(new Event('profile-updated'));
      toast.success('Đã gỡ ảnh đại diện.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gỡ ảnh đại diện.');
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleRequestEmailChangeOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    setEmailOtpError(null);
    setEmailOtpNotice(null);

    const normalized = newEmail.trim().toLowerCase();
    if (!normalized) {
      setError('Vui lòng nhập email mới.');
      return;
    }
    if (profile && normalized === profile.email.toLowerCase()) {
      setError('Email mới đang trùng với email hiện tại.');
      return;
    }

    setEmailLoading(true);
    try {
      const res = await fetch('/api/auth/change-email/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.message || 'Không gửi được mã xác thực đổi email.';
        if (emailOtpOpen) {
          setEmailOtpError(msg);
        } else {
          setError(msg);
        }
        return;
      }
      if (emailOtpOpen) {
        setEmailOtpNotice('Đã gửi lại mã xác thực tới email mới.');
      } else {
        setEmailOtpOpen(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không gửi được mã xác thực đổi email.';
      if (emailOtpOpen) {
        setEmailOtpError(msg);
      } else {
        setError(msg);
      }
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailChangeOtp = async (otp: string) => {
    setEmailOtpError(null);
    setEmailOtpNotice(null);
    setEmailLoading(true);
    const normalized = newEmail.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/change-email/verify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail: normalized, otp: otp.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmailOtpError(data?.message || 'Mã xác thực không hợp lệ.');
        return;
      }
      setProfile((prev) => (prev ? { ...prev, email: normalized } : prev));
      setEmailOtpOpen(false);
      window.dispatchEvent(new Event('profile-updated'));
      toast.success('Đã đổi email thành công.');
      router.refresh();
    } catch (err) {
      setEmailOtpError(err instanceof Error ? err.message : 'Không thể xác thực đổi email.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Không đổi được mật khẩu.');
      }
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Đã đổi mật khẩu thành công.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được mật khẩu.');
    } finally {
      setSavingPassword(false);
    }
  };

  const navItems: Array<{ id: ProfileTab; label: string; icon: React.ReactNode }> = [
    { id: 'info', label: 'Chỉnh sửa hồ sơ', icon: <UserRound size={16} /> },
    { id: 'password', label: 'Đổi mật khẩu', icon: <KeyRound size={16} /> },
    { id: 'comments', label: 'Bài viết đã bình luận', icon: <MessageSquare size={16} /> },
    { id: 'contacts', label: 'Đơn liên hệ đã gửi', icon: <Send size={16} /> },
  ];

  const getInitial = (name?: string) => (name?.trim() ? name.trim().charAt(0).toUpperCase() : 'U');

  return (
    <main className="min-h-[75vh] bg-surface-secondary px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {isLoading ? (
          <SkeletonGroup label="Đang tải hồ sơ cá nhân">
            <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
              <div className="rounded-2xl border border-border bg-surface p-6">
                <Skeleton variant="circle" className="mx-auto h-24 w-24" />
                <Skeleton className="mx-auto mt-4 h-5 w-40" />
                <Skeleton className="mx-auto mt-2 h-4 w-48" />
                <div className="mt-6 space-y-2.5">
                  <Skeleton variant="block" className="h-9 w-full" />
                  <Skeleton variant="block" className="h-9 w-full" />
                  <Skeleton variant="block" className="h-9 w-full" />
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6">
                <Skeleton className="h-6 w-48" />
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Skeleton variant="block" className="h-11 w-full" />
                  <Skeleton variant="block" className="h-11 w-full" />
                  <Skeleton variant="block" className="h-11 w-full" />
                  <Skeleton variant="block" className="h-11 w-full" />
                </div>
              </div>
            </div>
          </SkeletonGroup>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[310px_1fr]">
            {/* Cột trái: Thông tin tóm tắt + menu điều hướng */}
            <aside className="space-y-4 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div className="flex flex-col items-center text-center">
                  {form.avatarUrl ? (
                    <img
                      src={resolveAssetUrl(form.avatarUrl)}
                      alt={profile?.fullName || 'Avatar'}
                      className="h-24 w-24 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-light text-3xl font-bold text-primary-text">
                      {getInitial(profile?.fullName)}
                    </div>
                  )}

                  <h1 className="mt-4 text-lg font-bold text-text">
                    {profile?.fullName || 'Khách hàng'}
                  </h1>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover">
                      {uploadingAvatar ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <ImagePlus size={14} />
                      )}
                      Đổi ảnh
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        onChange={handleUploadAvatar}
                        className="hidden"
                        disabled={uploadingAvatar || removingAvatar}
                      />
                    </label>
                    {form.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveAvatar(true)}
                        disabled={removingAvatar || uploadingAvatar}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-error transition hover:bg-error-light disabled:opacity-50"
                      >
                        <ImageMinus size={14} />
                        Gỡ ảnh
                      </button>
                    )}
                  </div>
                </div>

                {profile && (
                  <div className="mt-6 space-y-2.5 border-t border-border pt-4 text-xs text-text-secondary">
                    <div className="flex items-center gap-2.5">
                      <Mail size={14} className="shrink-0 text-text-muted" />
                      <span className="truncate">{profile.email}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone size={14} className="shrink-0 text-text-muted" />
                      <span>{profile.phoneNumber || 'Chưa cập nhật số điện thoại'}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Calendar size={14} className="shrink-0 text-text-muted" />
                      <span>{profile.dateOfBirth || 'Chưa cập nhật ngày sinh'}</span>
                    </div>
                    {profile.address && (
                      <div className="flex items-start gap-2.5">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-text-muted" />
                        <span className="break-words">{profile.address}</span>
                      </div>
                    )}
                  </div>
                )}

                <nav className="mt-6 space-y-1 border-t border-border pt-4">
                  {navItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setError(null);
                          setActiveTab(item.id);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-primary-light font-semibold text-primary-text'
                            : 'text-text-secondary hover:bg-hover hover:text-text'
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error-light"
                  >
                    <LogOut size={16} />
                    <span>Đăng xuất</span>
                  </button>
                </nav>
              </div>
            </aside>

            {/* Cột giữa/phải: Nội dung chính */}
            <section className="space-y-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {activeTab === 'info' && (
                <>
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
                  >
                    <div className="border-b border-border pb-4">
                      <h2 className="text-lg font-bold text-text">Chỉnh sửa thông tin cá nhân</h2>
                      <p className="mt-1 text-sm text-text-secondary">
                        Cập nhật họ tên và thông tin liên hệ của bạn.
                      </p>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Họ và tên <span className="text-error">*</span>
                        </span>
                        <input
                          type="text"
                          value={form.fullName}
                          onChange={(e) => setForm((v) => ({ ...v, fullName: e.target.value }))}
                          required
                          className={inputClass}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Số điện thoại
                        </span>
                        <input
                          type="tel"
                          value={form.phoneNumber}
                          onChange={(e) => setForm((v) => ({ ...v, phoneNumber: e.target.value }))}
                          placeholder="0901234567"
                          className={inputClass}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Ngày sinh
                        </span>
                        <input
                          type="date"
                          value={form.dateOfBirth}
                          onChange={(e) => setForm((v) => ({ ...v, dateOfBirth: e.target.value }))}
                          className={inputClass}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Giới tính
                        </span>
                        <select
                          value={form.gender}
                          onChange={(e) =>
                            setForm((v) => ({ ...v, gender: e.target.value as UserGender }))
                          }
                          className={inputClass}
                        >
                          <option value="MALE">Nam</option>
                          <option value="FEMALE">Nữ</option>
                          <option value="OTHERS">Khác</option>
                        </select>
                      </label>

                      <label className="block sm:col-span-2">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Địa chỉ
                        </span>
                        <input
                          type="text"
                          value={form.address}
                          onChange={(e) => setForm((v) => ({ ...v, address: e.target.value }))}
                          placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố"
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        {savingProfile ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}
                        {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                      </button>
                    </div>
                  </form>

                  {/* Đổi Email qua OTP */}
                  <form
                    onSubmit={handleRequestEmailChangeOtp}
                    className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
                  >
                    <div className="border-b border-border pb-4">
                      <h2 className="text-lg font-bold text-text">Thay đổi địa chỉ Email</h2>
                      <p className="mt-1 text-sm text-text-secondary">
                        Hệ thống sẽ gửi mã xác thực 6 số về email mới để bảo vệ tài khoản.
                      </p>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                      <label className="block flex-1">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Địa chỉ Email
                        </span>
                        <input
                          type="email"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          placeholder="new-email@example.com"
                          required
                          className={inputClass}
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={emailLoading}
                        className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        {emailLoading ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Mail size={16} />
                        )}
                        Gửi mã xác thực
                      </button>
                    </div>
                  </form>
                </>
              )}

              {activeTab === 'password' && (
                <form
                  onSubmit={handleChangePassword}
                  className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
                >
                  <div className="border-b border-border pb-4">
                    <h2 className="text-lg font-bold text-text">Đổi mật khẩu</h2>
                    <p className="mt-1 text-sm text-text-secondary">
                      Sử dụng mật khẩu mạnh để bảo vệ tài khoản của bạn.
                    </p>
                  </div>

                  {profile?.hasPassword === false ? (
                    <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      Tài khoản này được tạo qua đăng nhập Google và chưa có mật khẩu. Vui lòng sử
                      dụng tính năng <strong>Quên mật khẩu</strong> tại trang đăng nhập để thiết lập
                      mật khẩu mới.
                    </div>
                  ) : (
                    <div className="mt-5 max-w-md space-y-4">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Mật khẩu hiện tại
                        </span>
                        <div className="relative">
                          <input
                            type={showPasswords ? 'text' : 'password'}
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            required
                            className={`${inputClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text"
                            aria-label={showPasswords ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Mật khẩu mới
                        </span>
                        <input
                          type={showPasswords ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          className={inputClass}
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-text">
                          Xác nhận mật khẩu mới
                        </span>
                        <input
                          type={showPasswords ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          className={inputClass}
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        {savingPassword ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <KeyRound size={16} />
                        )}
                        {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                      </button>
                    </div>
                  )}
                </form>
              )}

              {activeTab === 'comments' && (
                <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-text">
                    <MessageSquare size={22} />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-text">Bài viết đã bình luận</h2>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Danh sách các bài viết bạn đã tham gia bình luận sẽ được hiển thị tại đây.
                  </p>
                </div>
              )}

              {activeTab === 'contacts' && (
                <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-text">
                    <Send size={22} />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-text">Đơn liên hệ đã gửi</h2>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Lịch sử các đơn tư vấn và liên hệ bạn đã gửi sẽ được hiển thị tại đây.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Shared OTP Modal for email change */}
      <OtpVerificationModal
        open={emailOtpOpen}
        title="Xác thực email mới"
        subtitle="Nhập mã 6 chữ số đã gửi đến email mới:"
        email={newEmail.trim().toLowerCase()}
        submitLabel="Xác nhận đổi email"
        loading={emailLoading}
        error={emailOtpError}
        notice={emailOtpNotice}
        onClose={() => {
          setEmailOtpOpen(false);
          setEmailOtpError(null);
          setEmailOtpNotice(null);
        }}
        onVerify={handleVerifyEmailChangeOtp}
        onResend={() => handleRequestEmailChangeOtp()}
      />

      <ConfirmDialog
        open={confirmRemoveAvatar}
        onClose={() => setConfirmRemoveAvatar(false)}
        onConfirm={handleRemoveAvatar}
        title="Gỡ ảnh đại diện?"
        message="Ảnh đại diện hiện tại của bạn sẽ bị xóa khỏi hồ sơ."
        confirmText="Gỡ ảnh"
        cancelText="Hủy"
        danger
        loading={removingAvatar}
      />
    </main>
  );
}

const inputClass =
  'w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text outline-none transition placeholder:text-text-placeholder focus:border-primary';
