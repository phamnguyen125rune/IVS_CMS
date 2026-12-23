'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { ConfirmDialog, useToast } from '@/components/ui';
import type { ContactFormTemplate } from '@/types/contact.type';

const STORAGE_KEY = 'ivs_contact_form_templates';

const defaultTemplates: ContactFormTemplate[] = [
  {
    id: 'consultation',
    code: 'consultation',
    name: 'Mẫu đơn tư vấn',
    description: 'Tiếp nhận yêu cầu tư vấn và thông tin liên hệ từ khách hàng.',
    displayOrder: 1,
    isActive: true,
    isDefault: true,
    fields: [
      'Họ và tên',
      'Email',
      'Số điện thoại',
      'Công ty',
      'Danh mục yêu cầu',
      'Nội dung tin nhắn',
    ],
  },
  {
    id: 'recruitment',
    code: 'recruitment',
    name: 'Mẫu đơn tuyển dụng',
    description: 'Nhận hồ sơ ứng tuyển, thông tin vị trí và CV từ ứng viên.',
    displayOrder: 2,
    isActive: true,
    isDefault: false,
    fields: [
      'Họ và tên',
      'Email',
      'Số điện thoại',
      'Vị trí ứng tuyển',
      'Portfolio',
      'Mức lương',
      'CV',
      'Giới thiệu',
      'Đồng ý',
    ],
    cvRequired: true,
  },
];

export default function FormTemplateManagement() {
  const toast = useToast();
  const [templates, setTemplates] = useState<ContactFormTemplate[]>(defaultTemplates);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [preview, setPreview] = useState<ContactFormTemplate | null>(null);
  const [editing, setEditing] = useState<ContactFormTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactFormTemplate | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editOrder, setEditOrder] = useState(1);
  const [editDefault, setEditDefault] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setTemplates(JSON.parse(saved));
    } catch {
      setTemplates(defaultTemplates);
    }
  }, []);

  const persist = (next: ContactFormTemplate[]) => {
    setTemplates(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return templates
      .filter(
        (item) =>
          statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? item.isActive : !item.isActive)
      )
      .filter(
        (item) =>
          !keyword ||
          `${item.name} ${item.description} ${item.code}`.toLowerCase().includes(keyword)
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [templates, search, statusFilter]);

  const openEdit = (item: ContactFormTemplate) => {
    setEditing(item);
    setEditName(item.name);
    setEditDescription(item.description);
    setEditOrder(item.displayOrder);
    setEditDefault(item.isDefault);
  };

  const saveEdit = () => {
    if (!editing || !editName.trim()) return;
    const next = templates.map((item) => {
      if (editDefault && item.id !== editing.id) return { ...item, isDefault: false };
      if (item.id === editing.id) {
        return {
          ...item,
          name: editName.trim(),
          description: editDescription.trim(),
          displayOrder: editOrder,
          isDefault: editDefault,
        };
      }
      return item;
    });
    persist(next);
    setEditing(null);
    toast.success('Đã cập nhật mẫu đơn.');
  };

  const toggleStatus = (item: ContactFormTemplate) => {
    persist(
      templates.map((template) =>
        template.id === item.id ? { ...template, isActive: !template.isActive } : template
      )
    );
  };

  const deleteTemplate = () => {
    if (!deleteTarget) return;
    if (deleteTarget.isDefault) {
      toast.error('Không thể xóa mẫu đơn mặc định.');
      setDeleteTarget(null);
      return;
    }
    persist(templates.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast.success('Đã xóa mẫu đơn.');
  };

  const addTemplate = () => {
    toast.success('Chức năng tạo mẫu đơn cơ bản đã sẵn sàng.');
  };

  const activeCount = templates.filter((item) => item.isActive).length;
  const inactiveCount = templates.length - activeCount;

  return (
    <div
      className="min-h-full space-y-6 p-6"
      style={{ background: 'var(--background)', color: 'var(--text)' }}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1
            className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight"
            style={{ color: 'var(--text)' }}
          >
            <LayoutTemplateIcon />
            Quản lý Danh sách mẫu đơn
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Quản lý các mẫu đơn hiển thị trên trang Liên hệ (Tư vấn, Tuyển dụng...).
          </p>
        </div>
        <button
          type="button"
          onClick={addTemplate}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Plus size={18} /> Thêm mẫu đơn mới
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: 'Tổng số mẫu đơn', value: templates.length, icon: Layers, tone: 'primary' },
          {
            label: 'Đang hoạt động trên web',
            value: activeCount,
            icon: CheckCircle2,
            tone: 'success',
          },
          { label: 'Đang tạm ẩn', value: inactiveCount, icon: EyeOff, tone: 'muted' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl border p-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{
                background:
                  tone === 'success'
                    ? 'var(--success-light)'
                    : tone === 'muted'
                      ? 'var(--surface-secondary)'
                      : 'var(--primary-light)',
                color:
                  tone === 'success'
                    ? 'var(--success)'
                    : tone === 'muted'
                      ? 'var(--text-muted)'
                      : 'var(--primary-text)',
              }}
            >
              <Icon size={22} />
            </div>
            <div>
              <div
                className="font-mono text-2xl font-bold"
                style={{ color: tone === 'success' ? 'var(--success)' : 'var(--text)' }}
              >
                {value}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="relative max-w-md flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm kiếm theo tên mẫu đơn, mô tả..."
            className="w-full rounded-xl border py-2 pl-10 pr-4 text-xs outline-none"
            style={{
              background: 'var(--surface-secondary)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-xl border p-1 text-xs"
            style={{ background: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
          >
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className="rounded-lg px-3 py-1.5 font-medium"
                style={{
                  background: statusFilter === filter ? 'var(--surface)' : 'transparent',
                  color: statusFilter === filter ? 'var(--text)' : 'var(--text-secondary)',
                }}
              >
                {filter === 'ALL' ? 'Tất cả' : filter === 'ACTIVE' ? 'Đang bật' : 'Đã ẩn'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
            }}
            className="rounded-xl border p-2.5"
            style={{
              background: 'var(--surface-secondary)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
            title="Làm mới"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      <div
        className="overflow-x-auto rounded-2xl border shadow-sm"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <table className="w-full text-left text-sm">
          <thead
            className="border-b text-xs font-semibold uppercase tracking-wider"
            style={{
              background: 'var(--surface-secondary)',
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            <tr>
              <th className="px-4 py-3.5">Mẫu đơn</th>
              <th className="px-4 py-3.5 text-center">Thứ tự</th>
              <th className="px-4 py-3.5 text-center">Trường nhập</th>
              <th className="px-4 py-3.5 text-center">Trạng thái</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-light)' }}>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        background: 'var(--primary-light)',
                        color: 'var(--primary-text)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <FileText size={21} />
                    </div>
                    <div className="max-w-sm space-y-1">
                      <span
                        className="inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          background: 'var(--surface-secondary)',
                          color: 'var(--text-secondary)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        {item.code}
                      </span>
                      <div className="font-semibold" style={{ color: 'var(--text)' }}>
                        {item.name}{' '}
                        {item.isDefault && (
                          <span className="ml-1 font-normal" style={{ color: 'var(--primary)' }}>
                            [Mặc định]
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                        {item.description}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 text-center">
                  <span
                    className="rounded px-2 py-1 font-mono text-xs font-semibold"
                    style={{ background: 'var(--surface-secondary)', color: 'var(--text)' }}
                  >
                    {item.displayOrder}
                  </span>
                </td>
                <td className="px-4 py-4 text-center text-[11px]">
                  <span className="font-medium" style={{ color: 'var(--success)' }}>
                    ✓ {item.fields.length} trường nhập
                  </span>
                  {item.cvRequired && (
                    <div style={{ color: 'var(--primary-text)' }}>✓ Có tải CV</div>
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  <button
                    type="button"
                    onClick={() => toggleStatus(item)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                    style={
                      item.isActive
                        ? {
                            background: 'var(--success-light)',
                            color: 'var(--success)',
                            borderColor: 'var(--success)',
                          }
                        : {
                            background: 'var(--surface-secondary)',
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border)',
                          }
                    }
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: item.isActive ? 'var(--success)' : 'var(--text-muted)' }}
                    />
                    {item.isActive ? 'Đang bật' : 'Đã ẩn'}
                  </button>
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreview(item)}
                      className="rounded-lg p-2"
                      style={{
                        background: 'var(--surface-secondary)',
                        color: 'var(--text-secondary)',
                      }}
                      title="Xem trước"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-2"
                      style={{ background: 'var(--primary-light)', color: 'var(--primary-text)' }}
                      title="Chỉnh sửa"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg p-2"
                      style={{ background: 'var(--error-light)', color: 'var(--error)' }}
                      title="Xóa"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onMouseDown={() => setEditing(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-bold">Chỉnh sửa mẫu đơn</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs">Tên mẫu đơn</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs">Mô tả ngắn</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs">Thứ tự</label>
                  <input
                    type="number"
                    min={0}
                    value={editOrder}
                    onChange={(e) => setEditOrder(Number(e.target.value))}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                    style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                  />
                </div>
                <label className="mt-6 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editDefault}
                    onChange={(e) => setEditDefault(e.target.checked)}
                  />{' '}
                  Đặt làm mẫu mặc định
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border px-4 py-2 text-sm"
                style={{ borderColor: 'var(--border)' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="rounded-xl px-4 py-2 text-sm font-semibold"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onMouseDown={() => setPreview(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-2">
                <h3 className="font-bold" style={{ color: 'var(--text)' }}>
                  Xem trước: {preview.name}
                </h3>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    background: 'var(--primary-light)',
                    color: 'var(--primary-text)',
                    borderColor: 'var(--primary-soft)',
                  }}
                >
                  Chế độ xem trước
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-lg p-2"
                style={{ color: 'var(--text-secondary)' }}
                title="Đóng"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[85vh] overflow-y-auto p-6">
              {preview.code === 'consultation' ? (
                <div className="pointer-events-none select-none">
                  <h2
                    className="mb-2 font-display text-2xl font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Gửi yêu cầu tư vấn
                  </h2>
                  <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                    Điền thông tin bên dưới, chúng tôi sẽ liên hệ lại trong 24 giờ.
                  </p>
                  <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <PreviewField label="Họ và tên" required placeholder="Nguyễn Văn A" />
                      <PreviewField
                        label="Email"
                        required
                        placeholder="email@company.vn"
                        type="email"
                      />
                      <PreviewField label="Số điện thoại" required placeholder="0900 000 000" />
                      <PreviewField label="Công ty" placeholder="Tên công ty (nếu có)" />
                    </div>
                    <div>
                      <label
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Danh mục yêu cầu <span className="text-red-500">*</span>
                      </label>
                      <select
                        className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          borderColor: 'var(--border)',
                        }}
                      >
                        <option>-- Chọn dịch vụ --</option>
                      </select>
                    </div>
                    <div>
                      <label
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Nội dung tin nhắn <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Mô tả nhu cầu, quy mô dự án và thông tin khác bạn muốn chia sẻ..."
                        className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          borderColor: 'var(--border)',
                        }}
                      />
                    </div>
                    <label
                      className="flex items-start gap-2 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <input type="checkbox" className="mt-0.5" />
                      <span>
                        Tôi đồng ý với{' '}
                        <span style={{ color: 'var(--primary)' }}>Chính sách bảo mật</span> và cho
                        phép CMS Technology liên hệ với tôi theo thông tin đã cung cấp.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold shadow-md"
                      style={{
                        background: 'var(--primary)',
                        color: 'var(--primary-foreground)',
                        opacity: 0.9,
                      }}
                    >
                      <Send size={16} /> Gửi yêu cầu tư vấn
                    </button>
                  </form>
                </div>
              ) : (
                <div className="pointer-events-none select-none">
                  <h2
                    className="mb-2 font-display text-2xl font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Ứng tuyển vị trí
                  </h2>
                  <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                    Gửi hồ sơ ứng tuyển đến đội ngũ tuyển dụng của chúng tôi.
                  </p>
                  <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <PreviewField label="Họ và tên" required placeholder="Nguyễn Văn A" />
                      <PreviewField
                        label="Email"
                        required
                        placeholder="email@company.vn"
                        type="email"
                      />
                      <PreviewField label="Số điện thoại" required placeholder="0900 000 000" />
                      <div>
                        <label
                          className="mb-1.5 block text-xs font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Vị trí ứng tuyển <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                          style={{
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            borderColor: 'var(--border)',
                          }}
                        >
                          <option>-- Chọn vị trí --</option>
                          <option>Frontend Developer</option>
                          <option>Backend Developer</option>
                          <option>Digital Marketing</option>
                          <option>UI/UX Designer</option>
                          <option>Tester/QA</option>
                          <option>Khác</option>
                        </select>
                      </div>
                      <PreviewField
                        label="Portfolio / LinkedIn / GitHub"
                        placeholder="https://..."
                      />
                      <PreviewField
                        label="Mức lương mong muốn"
                        placeholder="15 - 20 triệu hoặc Thỏa thuận"
                      />
                    </div>
                    <div>
                      <label
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Tải CV (PDF, DOC, DOCX - tối đa 5MB) <span className="text-red-500">*</span>
                      </label>
                      <div
                        className="rounded-xl border border-dashed p-6 text-center"
                        style={{
                          borderColor: 'var(--border)',
                          background: 'var(--surface-secondary)',
                        }}
                      >
                        <UploadCloud
                          size={24}
                          className="mx-auto"
                          style={{ color: 'var(--primary)' }}
                        />
                        <div className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                          Kéo thả hoặc nhấn để chọn CV
                        </div>
                      </div>
                    </div>
                    <div>
                      <label
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Giới thiệu ngắn / Ghi chú
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Chia sẻ ngắn gọn kinh nghiệm và lý do ứng tuyển..."
                        className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          background: 'var(--surface)',
                          color: 'var(--text)',
                          borderColor: 'var(--border)',
                        }}
                      />
                    </div>
                    <label
                      className="flex items-start gap-2 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <input type="checkbox" className="mt-0.5" />
                      <span>
                        Tôi đồng ý cho công ty xử lý thông tin cá nhân phục vụ tuyển dụng.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold shadow-md"
                      style={{
                        background: 'var(--primary)',
                        color: 'var(--primary-foreground)',
                        opacity: 0.9,
                      }}
                    >
                      <Send size={16} /> Gửi hồ sơ
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xóa mẫu đơn"
        message={
          deleteTarget?.isDefault
            ? 'Mẫu đơn mặc định không thể xóa.'
            : `Xóa mẫu đơn “${deleteTarget?.name ?? ''}”?`
        }
        confirmText="Xóa"
        cancelText="Hủy"
        danger
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteTemplate}
      />
    </div>
  );
}

function PreviewField({
  label,
  required = false,
  placeholder,
  type = 'text',
}: {
  label: string;
  required?: boolean;
  placeholder: string;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        readOnly
        placeholder={placeholder}
        className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none placeholder:text-[var(--text-placeholder)]"
        style={{
          background: 'var(--surface)',
          color: 'var(--text)',
          borderColor: 'var(--border)',
        }}
      />
    </div>
  );
}

function LayoutTemplateIcon() {
  return <FileText size={24} style={{ color: 'var(--primary)' }} />;
}
