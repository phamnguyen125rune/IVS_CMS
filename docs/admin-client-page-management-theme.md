# Site Admin — Theme quản lý trang khách

Tài liệu này quy định **theme loại 2** dành cho các trang quản lý nội dung hiển thị ngoài website công khai (nhóm **Trang khách** trên `AdminSidebar`). Phong cách thị giác (khung phẳng, bo góc, bảng màu nút, kích thước nút, top bar, skeleton loading, `ListTabs`) kế thừa trực tiếp từ [admin-list-management-theme.md](./admin-list-management-theme.md) để toàn bộ Site Admin đồng nhất một ngôn ngữ thiết kế.

Khi tạo mới hoặc chỉnh sửa một trang trong phạm vi bên dưới, thành viên phát triển và AI **bắt buộc sử dụng các common component** tại `@/components/admin/client-page-management`; không tự tạo lại thanh thao tác, khung preview, thanh Lưu/Hủy hoặc skeleton mà common đã hỗ trợ.

## Phạm vi các trang (nhóm `Trang khách`)

> Ngoại trừ **Quản lý Menu** (`/admin/menu`) — giữ hoạt động riêng do có cấu trúc cây cha–con.

### Trang đã chuyển đổi (refactored)

| Nghiệp vụ                  | Route                           | Ghi chú triển khai                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quản lý Trang chủ          | `/admin/banner`                 | `BannerManagement.tsx`, 2 tab (`Banner & Slider`, `Nội dung Trang chủ`) + Live Preview (`HomePreviewPane` giữ riêng cho tính năng `Chỉ Hero`/`Toàn trang` và cuộn tới section)                                                         |
| Quản lý Trang Giới thiệu   | `/admin/about`                  | **Mẫu chuẩn** (`AboutAdminPage.tsx`), 7 tab (`Bố cục`, `Hero`, `Giá trị`, `Lịch sử`, `Đội ngũ`, `CTA`, `SEO`) + Live Preview                                                                                                           |
| Chi tiết Dự án             | `/admin/du-an/[id]`             | `ProjectEditorPage.tsx`, 8 tab + Live Preview (`ProjectPreviewPane` giữ riêng cho chế độ `Chi tiết`/`Thẻ Card`). Trang danh sách `/admin/du-an` vẫn thuộc theme 1                                                                      |
| Quản lý Chính sách bảo mật | `/admin/chinh-sach-bao-mat`     | `LegalDocumentAdminPage.tsx` (`kind="privacy"`), 6 tab + Live Preview                                                                                                                                                                  |
| Quản lý Điều khoản sử dụng | `/admin/dieu-khoan-su-dung`     | `LegalDocumentAdminPage.tsx` (`kind="terms"`), 6 tab + Live Preview                                                                                                                                                                    |
| Quản lý Thông tin chung    | `/admin/cai-dat?tab=general`    | Nằm dưới nhóm **Cài đặt** trên sidebar; `Settings.tsx` (`GeneralInfoView`), 5 tab (`Thông tin website`, `Liên hệ & Bản đồ`, `Mạng xã hội`, `Header`, `Footer`) + Live Preview (`GeneralInfoPreviewPane` dùng trực tiếp `ClientFooter`) |
| Quản lý Giao diện          | `/admin/cai-dat?tab=appearance` | Nằm dưới nhóm **Cài đặt** trên sidebar; `AppearanceSettings.tsx`, 2 tab (`Trang khách hàng`, `Trang quản trị`) + Live Preview                                                                                                          |

### Ghi chú các trang liên quan

| Nghiệp vụ       | Route            | Ghi chú                                                                                                                         |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Quản lý Đối tác | `/admin/doi-tac` | Thuộc theme 1 ([admin-list-management-theme.md](./admin-list-management-theme.md)); ẩn `ListActionBar` khi ở chế độ `Dạng lưới` |

Routes được khai báo dưới `src/app/[language]/(admin)/admin/`; UI và logic nghiệp vụ thuộc `src/features/admin/<feature>/`.

## Common components

Import các common từ `@/components/admin/client-page-management`:

- `ClientPageShell`: khung gốc nội dung trang (không thêm padding ngoài, chừa `pb-20` cho thanh Lưu cố định ở cuối màn hình).
- `ClientPageActionBar`: thanh thao tác ở hàng đầu nội dung — các nút size `compact` có màu từ `LIST_BUTTON_STYLES` đặt **bên trái**: **Lưu** (`success`, qua `onSave`), **Hủy** (`secondary`, tự hiện khi `onDiscard && isDirty`), `extraActions`, **Ẩn/Hiện xem trước** (`blueGray`/`purple`), **Xem trang thật** (`primary`), **Làm mới** (`info`); trạng thái `Chưa lưu thay đổi` (nếu `isDirty`) nằm bên phải. _(Không dùng popup lưu nổi ở đáy màn hình)._
- `ClientPageSplitLayout`: bố cục 2 cột linh hoạt (nội dung biên tập bên trái + khung xem trước bên phải trên màn `xl+`). Khi `showPreview={false}`, phần biên tập tự mở rộng toàn chiều rộng.
- `ClientPageSectionCard`: thẻ khối cấu hình phẳng (`rounded-lg`, `border border-border`, `bg-surface`, không đổ bóng) với header tùy chọn (`title`, `description`, `actions`).
- `ClientPageCollectionItem` & `ClientPageEmptyState`: khung hiển thị thống nhất cho các mục lặp trong tab biên tập (section bố cục, thẻ giá trị, mốc lịch sử, thành viên...) và trạng thái rỗng.
- `ClientPagePreviewPane`: khung xem trước trực tiếp (co giãn theo thiết bị `1440 / 1280 / 768 / 390`, slider `360–1440px`, chế độ thu vừa khung / tỷ lệ thật `100%`, `ResizeObserver`). Feature truyền component view công khai (`<AboutView isPreview />`, ...) vào `children`.
- **Chế độ lưu:** thao tác **Lưu** / **Hủy** đặt trực tiếp trên `ClientPageActionBar` (không dùng thanh popup nổi cuối màn hình). `ClientPageSaveBar` chỉ giữ lại trong thư viện cho trường hợp đặc thù nếu cần.
- `ClientPageSkeleton`: hiệu ứng skeleton loading (`SkeletonGroup`) khớp bố cục 2 cột để tránh giật layout khi tải dữ liệu.
- Tái sử dụng trực tiếp từ `@/components/admin/list-management`: `ListTabs` (tab chuyển khu vực có thể kèm bộ đếm `count`) và `LIST_BUTTON_STYLES`.

Các primitive khác (`Button`, `Input`, `Select`, `Textarea`, `Modal`, `ConfirmDialog`, `Skeleton`, `SkeletonGroup`) import từ `@/components/ui`. Các helper nội dung dùng chung như `ImagePicker`, `ReorderButtons` import từ `@/components/shared`.

## Cấu trúc trang chuẩn

Tiêu đề và mô tả trang đăng ký lên Admin top bar qua `useAdminPageHeader`. Trong vùng nội dung:

1. `ClientPageActionBar` (hàng đầu).
2. Thanh tab con bằng `ListTabs` bọc trong khung phẳng (`rounded-lg border border-border bg-surface p-2`).
3. Trạng thái tải: `ClientPageSkeleton`.
4. Trạng thái sẵn sàng: `ClientPageSplitLayout` gồm vùng biên tập (các `ClientPageSectionCard`) và khung xem trước `ClientPagePreviewPane` (nếu trang có hỗ trợ xem trước).
5. `ClientPageSaveBar` (chỉ hiện khi `isDirty && canUpdate`).

```tsx
import {
  ClientPageActionBar,
  ClientPagePreviewPane,
  ClientPageSaveBar,
  ClientPageSectionCard,
  ClientPageShell,
  ClientPageSkeleton,
  ClientPageSplitLayout,
  ListTabs,
  type ListTabItem,
} from '@/components/admin/client-page-management';
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';

function SampleClientPageAdmin() {
  useAdminPageHeader({
    title: 'Quản lý Trang ...',
    description: 'Tùy chỉnh nội dung và bố cục trang ...',
  });

  const tabs: ListTabItem[] = [
    { key: 'layout', label: 'Bố cục' },
    { key: 'hero', label: 'Hero' },
    { key: 'items', label: 'Mục nội dung', count: draft.items.length },
    { key: 'seo', label: 'SEO' },
  ];

  return (
    <ClientPageShell>
      <ClientPageActionBar
        isDirty={isDirty}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview((v) => !v)}
        liveHref="/duong-dan-trang-khach"
        onRefresh={loadData}
        refreshing={loading}
        busy={saving}
      />

      <div className="rounded-lg border border-border bg-surface p-2">
        <ListTabs
          label="Các khu vực trang ..."
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {loading ? (
        <ClientPageSkeleton showPreview={showPreview} cards={3} />
      ) : (
        <ClientPageSplitLayout
          showPreview={showPreview}
          editor={<ClientPageSectionCard title="Nội dung">...</ClientPageSectionCard>}
          preview={
            <ClientPagePreviewPane>
              <PublicPageView data={draft} isPreview />
            </ClientPagePreviewPane>
          }
        />
      )}

      <ClientPageSaveBar
        visible={isDirty && canUpdate}
        saving={saving}
        onDiscard={discardChanges}
        onSave={handleSave}
      />
    </ClientPageShell>
  );
}
```

## Quy ước bắt buộc

1. **Ranh giới nghiệp vụ/common:** dữ liệu mặc định, gọi API, validation, quản lý state `draft`/`savedData`, kiểm tra quyền (`permissionService.checkPermission`) và cảnh báo rời trang (`beforeunload`) thuộc feature. Common chỉ chịu trách nhiệm bố cục và UI dùng chung, không phụ thuộc model cụ thể (`About`, `Banner`, `Legal`...).
2. **Đồng bộ Top bar & Padding:** đăng ký `title`/`description` bằng `useAdminPageHeader`; **không lặp lại `<h1>`/mô tả trong thân trang** và **không thêm padding ngoài riêng** ở root page (Admin layout đã quản lý padding tập trung).
3. **Phong cách phẳng thống nhất với theme danh sách:**
   - Khối card/panel/preview dùng `rounded-lg border border-border bg-surface` (không dùng `rounded-2xl` hoặc đổ bóng `shadow-xl` / `shadow-sm` trang trí).
   - Mục con, nút icon, ô chọn màu/icon dùng `rounded-md` hoặc `rounded-lg`.
   - Số lượng trong tab hoặc section hiển thị dạng text gọn (`count` trên `ListTabs`, `· 3 thẻ`), không lạm dụng pill/badge rườm rà.
   - Tôn trọng token semantic sáng/tối (`bg-surface`, `bg-background`, `bg-surface-secondary`, `border-border`, `text-text`, `text-text-secondary`, `text-text-muted`).
4. **Nút và bảng màu:** dùng `Button` size `compact` cho `ClientPageActionBar`, `ClientPageSaveBar`, nút `Thêm ...` trong `ClientPageSectionCard`, footer `Modal` và `ConfirmDialog`. Áp dụng màu từ `LIST_BUTTON_STYLES`:
   - `primary`: Thêm mới.
   - `info`: Làm mới.
   - `success`: Lưu / Cập nhật / Tạo mới.
   - `secondary`: Hủy.
   - `danger`: Xóa (kèm `ConfirmDialog` có `buttonSize="compact"`).
5. **Tabs:** dùng lại `ListTabs` từ `@/components/admin/list-management` (không tự dựng thanh tab gạch chân `border-b-2` riêng). Số lượng tab và nội dung từng tab tùy biến theo nghiệp vụ từng trang.
6. **Chế độ chỉnh sửa & lưu thay đổi:**
   - Gom thao tác chỉnh sửa các mục con (thêm/sửa/xóa/ẩn hiện/sắp xếp) trên state `draft` phía client và chỉ gọi API khi bấm **Lưu** trên `ClientPageSaveBar` (trừ nghiệp vụ đặc thù cần lưu ngay từng bản ghi).
   - Theo dõi `isDirty = JSON.stringify(draft) !== JSON.stringify(savedData)` và gắn sự kiện `beforeunload` cảnh báo khi rời trang lúc chưa lưu.
   - Vẫn phải kiểm tra quyền `UPDATE` (disable thao tác chỉnh sửa / ẩn `ClientPageSaveBar` khi không có quyền) và backend luôn xác thực lại quyền.
7. **Live Preview:** nếu trang có view công khai tương ứng, đặt view đó vào `ClientPagePreviewPane` với cờ `isPreview` để tránh chuyển trang khi bấm link. Với trang cấu hình không có preview toàn trang (ví dụ **Thông tin chung**), có thể bỏ qua prop `onTogglePreview` và `preview`.
8. **Skeleton loading:** bắt buộc dùng `ClientPageSkeleton` (hoặc `Skeleton`/`SkeletonGroup` từ `@/components/ui`) khớp bố cục thực tế; không dùng khối spinner `Loader2` đứng giữa khung trống.

## Mẫu chuẩn hiện tại

Trang **Quản lý Trang Giới thiệu** (`src/features/admin/about/AboutAdminPage.tsx`) là implementation mẫu gốc cho theme loại 2. Các thành phần nghiệp vụ riêng của trang About (như `AboutColorPicker`, `AboutIconPicker`, `SectionHeaderFields`, `useAboutCollection`) được giữ trong `src/features/admin/about/` và có thể cân nhắc nâng lên shared khi có trang khác cần dùng cùng logic.
