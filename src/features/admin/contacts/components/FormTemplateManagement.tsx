'use client';

import { type FormEvent, useEffect, useId, useMemo, useState } from 'react';
import { Eye, EyeOff, Send, UploadCloud } from 'lucide-react';

import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
  type ListExtraAction,
  type ListSearchField,
} from '@/components/admin/list-management';
import { LIST_BUTTON_STYLES } from '@/components/admin/list-management/button-colors';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import type { ContactFormTemplate } from '@/types/contact.type';

const STORAGE_KEY = 'ivs_contact_form_templates';

type StatusTab = 'ALL' | 'ACTIVE' | 'INACTIVE';

const DEFAULT_TEMPLATES: ContactFormTemplate[] = [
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
  const editFormId = useId();

  const [templates, setTemplates] = useState<ContactFormTemplate[]>(DEFAULT_TEMPLATES);
  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({ keyword: '' });
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [searchCollapsed, setSearchCollapsed] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [preview, setPreview] = useState<ContactFormTemplate | null>(null);
  const [editing, setEditing] = useState<ContactFormTemplate | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editOrder, setEditOrder] = useState(1);
  const [editDefault, setEditDefault] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setTemplates(JSON.parse(saved) as ContactFormTemplate[]);
    } catch {
      setTemplates(DEFAULT_TEMPLATES);
    }
  }, []);

  const persist = (next: ContactFormTemplate[]) => {
    setTemplates(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const activeCount = templates.filter((item) => item.isActive).length;
  const inactiveCount = templates.length - activeCount;

  useAdminPageHeader({
    title: 'Quản lý mẫu đơn',
    description: `${templates.length} mẫu đơn · ${activeCount} đang hoạt động`,
  });

  const filtered = useMemo(() => {
    const keyword = appliedKeyword.trim().toLowerCase();
    return templates
      .filter((item) =>
        statusTab === 'ALL' ? true : statusTab === 'ACTIVE' ? item.isActive : !item.isActive
      )
      .filter(
        (item) =>
          !keyword ||
          `${item.name} ${item.description} ${item.code}`.toLowerCase().includes(keyword)
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [templates, appliedKeyword, statusTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginatedTemplates = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const visibleIds = new Set(paginatedTemplates.map((item) => item.id));
  const validSelectedIds = selectedIds.filter((id) => visibleIds.has(id));
  const selectedTemplates = paginatedTemplates.filter((item) => validSelectedIds.includes(item.id));

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleTabChange(nextTab: string) {
    clearSelection();
    setStatusTab(nextTab as StatusTab);
    setPage(1);
  }

  function togglePageSelection(checked: boolean) {
    setSelectedIds(checked ? paginatedTemplates.map((item) => item.id) : []);
  }

  const openEdit = (item: ContactFormTemplate) => {
    setEditing(item);
    setEditName(item.name);
    setEditDescription(item.description);
    setEditOrder(item.displayOrder);
    setEditDefault(item.isDefault);
  };

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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

  const handleBulkVisibility = (nextActive: boolean) => {
    if (selectedTemplates.length === 0) {
      toast.warning('Vui lòng chọn ít nhất một mẫu đơn.');
      return;
    }
    const targets = selectedTemplates.filter((item) => item.isActive !== nextActive);
    if (targets.length === 0) {
      toast.warning(
        nextActive ? 'Tất cả mẫu đơn đã chọn đang bật.' : 'Tất cả mẫu đơn đã chọn đang ẩn.'
      );
      return;
    }
    const targetIds = new Set(targets.map((item) => item.id));
    persist(
      templates.map((item) => (targetIds.has(item.id) ? { ...item, isActive: nextActive } : item))
    );
    clearSelection();
    toast.success(
      nextActive ? `Đã bật ${targets.length} mẫu đơn.` : `Đã ẩn ${targets.length} mẫu đơn.`
    );
  };

  const confirmBulkDelete = () => {
    if (selectedTemplates.length === 0) return;
    if (selectedTemplates.some((item) => item.isDefault)) {
      toast.error('Không thể xóa mẫu đơn mặc định.');
      setBulkDeleteOpen(false);
      return;
    }
    const deleteIds = new Set(validSelectedIds);
    persist(templates.filter((item) => !deleteIds.has(item.id)));
    clearSelection();
    setBulkDeleteOpen(false);
    toast.success(`Đã xóa ${deleteIds.size} mẫu đơn.`);
  };

  const columns: ListDataGridColumn<ContactFormTemplate>[] = [
    {
      key: 'index',
      header: 'STT',
      align: 'center',
      className: 'w-14',
      render: (_item, index) => (
        <span className="font-medium text-text-secondary">{index + 1}</span>
      ),
    },
    {
      key: 'template',
      header: 'Mẫu đơn',
      align: 'left',
      className: 'min-w-[260px]',
      render: (item) => (
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs text-text-muted">{item.code}</div>
          <div className="truncate font-semibold text-text" title={item.name}>
            {item.name}
            {item.isDefault && (
              <span className="ml-1.5 text-xs font-normal text-primary">[Mặc định]</span>
            )}
          </div>
          <p className="truncate text-xs text-text-muted" title={item.description}>
            {item.description}
          </p>
        </div>
      ),
    },
    {
      key: 'displayOrder',
      header: 'Thứ tự',
      align: 'center',
      className: 'w-24',
      nowrap: true,
      render: (item) => (
        <span className="tabular-nums text-text-secondary">{item.displayOrder}</span>
      ),
    },
    {
      key: 'fields',
      header: 'Trường nhập',
      align: 'center',
      className: 'w-36',
      nowrap: true,
      render: (item) => (
        <div className="text-text-secondary">
          <span>{item.fields.length} trường nhập</span>
          {item.cvRequired && <div className="text-xs text-text-muted">Có tải CV</div>}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Trạng thái',
      align: 'center',
      className: 'w-32',
      nowrap: true,
      render: (item) => (
        <span className="text-text-secondary">{item.isActive ? 'Đang bật' : 'Đã ẩn'}</span>
      ),
    },
  ];

  const filterFields: ListSearchField[] = [
    {
      name: 'keyword',
      label: 'Từ khóa',
      type: 'text',
      placeholder: 'Tìm kiếm theo tên mẫu đơn, mô tả...',
    },
  ];

  const extraActions: ListExtraAction[] = [
    {
      key: 'enable',
      label: 'Bật',
      icon: Eye,
      onClick: () => handleBulkVisibility(true),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.success,
    },
    {
      key: 'disable',
      label: 'Ẩn',
      icon: EyeOff,
      onClick: () => handleBulkVisibility(false),
      variant: 'primary',
      style: LIST_BUTTON_STYLES.warningLight,
    },
  ];

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={validSelectedIds.length}
          onCreate={() =>
            toast.warning('Chức năng tạo mẫu đơn mới chưa được cấu hình. Vui lòng thử lại sau.')
          }
          onView={() => setPreview(selectedTemplates[0])}
          onEdit={() => openEdit(selectedTemplates[0])}
          onDelete={() => setBulkDeleteOpen(true)}
          canCreate
          canView={selectedTemplates.length === 1}
          canEdit={selectedTemplates.length === 1}
          canDelete={
            selectedTemplates.length > 0 && selectedTemplates.every((item) => !item.isDefault)
          }
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        tabs={
          <ListTabs
            label="Lọc trạng thái mẫu đơn"
            activeTab={statusTab}
            onChange={handleTabChange}
            tabs={[
              { key: 'ALL', label: 'Tất cả', count: templates.length },
              { key: 'ACTIVE', label: 'Đang bật', count: activeCount },
              { key: 'INACTIVE', label: 'Đã ẩn', count: inactiveCount },
            ]}
          />
        }
        onChange={(name, value) => setFilterValues((prev) => ({ ...prev, [name]: value }))}
        onSearch={() => {
          clearSelection();
          setAppliedKeyword(filterValues.keyword ?? '');
          setPage(1);
        }}
        onReset={() => {
          clearSelection();
          setFilterValues({ keyword: '' });
          setAppliedKeyword('');
          setPage(1);
        }}
        collapsed={searchCollapsed}
        onToggleCollapsed={() => setSearchCollapsed((collapsed) => !collapsed)}
        compactFieldName="keyword"
        compactPlaceholder="Tìm kiếm theo tên mẫu đơn, mô tả..."
      />

      <ListDataGrid
        rows={paginatedTemplates}
        columns={columns}
        rowKey={(item) => item.id}
        emptyText="Không có mẫu đơn nào phù hợp."
        startIndex={(page - 1) * pageSize}
        selectedRowKeys={validSelectedIds}
        minWidth="760px"
        onToggleRow={(rowKey) => {
          const id = String(rowKey);
          setSelectedIds((current) => {
            const active = current.filter((item) => visibleIds.has(item));
            return active.includes(id) ? active.filter((item) => item !== id) : [...active, id];
          });
        }}
        onTogglePage={togglePageSelection}
      />

      <ListPagination
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageSizeChange={(nextSize) => {
          clearSelection();
          setPageSize(nextSize);
          setPage(1);
        }}
        onPageChange={(nextPage) => {
          clearSelection();
          setPage(nextPage);
        }}
      />

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          size="md"
          title="Chỉnh sửa mẫu đơn"
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                size="compact"
                onClick={() => setEditing(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                form={editFormId}
                size="compact"
                disabled={!editName.trim()}
                style={LIST_BUTTON_STYLES.primary}
                className="hover:brightness-90"
              >
                Lưu thay đổi
              </Button>
            </>
          }
        >
          <form id={editFormId} onSubmit={saveEdit} className="space-y-4">
            <Input
              label="Tên mẫu đơn"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              required
            />
            <Textarea
              label="Mô tả ngắn"
              rows={3}
              value={editDescription}
              onChange={(event) => setEditDescription(event.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Thứ tự"
                type="number"
                min={0}
                value={String(editOrder)}
                onChange={(event) => setEditOrder(Number(event.target.value))}
              />
              <label className="mt-7 flex cursor-pointer items-center gap-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={editDefault}
                  onChange={(event) => setEditDefault(event.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Đặt làm mẫu mặc định
              </label>
            </div>
          </form>
        </Modal>
      )}

      {preview && (
        <Modal
          open
          onClose={() => setPreview(null)}
          size="lg"
          title={
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>Xem trước: {preview.name}</span>
              <Badge variant="primary" size="sm">
                Chế độ xem trước
              </Badge>
            </span>
          }
          footer={
            <Button type="button" variant="outline" size="compact" onClick={() => setPreview(null)}>
              Đóng
            </Button>
          }
        >
          {preview.code === 'consultation' ? (
            <div className="pointer-events-none select-none space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-text">Gửi yêu cầu tư vấn</h2>
                <p className="mt-1 text-sm text-text-muted">
                  Điền thông tin bên dưới, chúng tôi sẽ liên hệ lại trong 24 giờ.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label="Họ và tên" required readOnly placeholder="Nguyễn Văn A" />
                <Input
                  label="Email"
                  type="email"
                  required
                  readOnly
                  placeholder="email@company.vn"
                />
                <Input label="Số điện thoại" required readOnly placeholder="0900 000 000" />
                <Input label="Công ty" readOnly placeholder="Tên công ty (nếu có)" />
              </div>
              <Select
                label="Danh mục yêu cầu"
                required
                options={[{ value: '', label: '-- Chọn dịch vụ --' }]}
              />
              <Textarea
                label="Nội dung tin nhắn"
                rows={4}
                required
                readOnly
                placeholder="Mô tả nhu cầu, quy mô dự án và thông tin khác bạn muốn chia sẻ..."
              />
              <label className="flex items-start gap-2 text-xs text-text-muted">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" />
                <span>
                  Tôi đồng ý với <span className="text-primary">Chính sách bảo mật</span> và cho
                  phép CMS Technology liên hệ với tôi theo thông tin đã cung cấp.
                </span>
              </label>
              <Button fullWidth disabled>
                <Send size={16} /> Gửi yêu cầu tư vấn
              </Button>
            </div>
          ) : (
            <div className="pointer-events-none select-none space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-text">Ứng tuyển vị trí</h2>
                <p className="mt-1 text-sm text-text-muted">
                  Gửi hồ sơ ứng tuyển đến đội ngũ tuyển dụng của chúng tôi.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label="Họ và tên" required readOnly placeholder="Nguyễn Văn A" />
                <Input
                  label="Email"
                  type="email"
                  required
                  readOnly
                  placeholder="email@company.vn"
                />
                <Input label="Số điện thoại" required readOnly placeholder="0900 000 000" />
                <Select
                  label="Vị trí ứng tuyển"
                  required
                  options={[
                    { value: '', label: '-- Chọn vị trí --' },
                    { value: 'fe', label: 'Frontend Developer' },
                    { value: 'be', label: 'Backend Developer' },
                    { value: 'dm', label: 'Digital Marketing' },
                    { value: 'ui', label: 'UI/UX Designer' },
                    { value: 'qa', label: 'Tester/QA' },
                    { value: 'other', label: 'Khác' },
                  ]}
                />
                <Input label="Portfolio / LinkedIn / GitHub" readOnly placeholder="https://..." />
                <Input
                  label="Mức lương mong muốn"
                  readOnly
                  placeholder="15 - 20 triệu hoặc Thỏa thuận"
                />
              </div>
              <div>
                <div className="mb-1.5 text-sm font-medium text-text">
                  Tải CV (PDF, DOC, DOCX - tối đa 5MB) <span className="text-error">*</span>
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
                      <Input label="Họ và tên" required readOnly placeholder="Nguyễn Văn A" />
                      <Input
                        label="Email"
                        required
                        readOnly
                        placeholder="email@company.vn"
                        type="email"
                      />
                      <Input label="Số điện thoại" required readOnly placeholder="0900 000 000" />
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
                      <Input
                        label="Portfolio / LinkedIn / GitHub"
                        readOnly
                        placeholder="https://..."
                      />
                      <Input
                        label="Mức lương mong muốn"
                        readOnly
                        placeholder="15 - 20 triệu hoặc Thỏa thuận"
                      />
                    </div>
                    <div>
                      <label
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Tải CV (PDF - tối đa 5MB) <span className="text-red-500">*</span>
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
              </div>
              <Textarea
                label="Giới thiệu ngắn / Ghi chú"
                rows={4}
                readOnly
                placeholder="Chia sẻ ngắn gọn kinh nghiệm và lý do ứng tuyển..."
              />
              <label className="flex items-start gap-2 text-xs text-text-muted">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" />
                <span>Tôi đồng ý cho công ty xử lý thông tin cá nhân phục vụ tuyển dụng.</span>
              </label>
              <Button fullWidth disabled>
                <Send size={16} /> Gửi hồ sơ
              </Button>
            </div>
          )}
        </Modal>
      )}

      {bulkDeleteOpen && (
        <ConfirmDialog
          open
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={confirmBulkDelete}
          title="Xóa mẫu đơn"
          message={`Bạn có chắc muốn xóa ${validSelectedIds.length} mẫu đơn đã chọn?`}
          confirmText="Xác nhận xóa"
          cancelText="Hủy"
          danger
          buttonSize="compact"
          cancelButtonStyle={LIST_BUTTON_STYLES.secondary}
          confirmButtonStyle={LIST_BUTTON_STYLES.danger}
        />
      )}
    </ListPage>
  );
}
