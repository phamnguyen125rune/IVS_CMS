# Site Admin — Theme quản lý danh sách

Tài liệu này quy định cách xây dựng các trang Site Admin quản lý danh sách. Khi tạo mới hoặc chỉnh sửa một trang trong phạm vi bên dưới, thành viên phát triển và AI **bắt buộc sử dụng các common component**; không tự tạo lại UI mà common đã hỗ trợ.

## Phạm vi các trang

### Trang đã chuyển đổi (refactored)

| Nghiệp vụ                               | Route                          | Ghi chú triển khai                                                                                                    |
| --------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Quản lý tài khoản                       | `/admin/tai-khoan`             | Mẫu chuẩn (`UsersPage.tsx`), 3 tab: Nhân viên / Khách hàng / Đã xóa                                                   |
| Quản lý bài viết                        | `/admin/bai-viet`              | Dùng lọc `text`/`select`/`date` và 4 action trạng thái                                                                |
| Quản lý danh mục bài viết / thẻ từ khóa | `/admin/danh-muc-bai-viet`     | Đã đổi tên từ `/admin/danh-muc`, 2 tab Danh mục / Thẻ                                                                 |
| Quản lý media                           | `/admin/media`                 | 2 tab chuyển chế độ xem `Dạng lưới` / `Danh sách`                                                                     |
| Quản lý kiểm duyệt                      | `/admin/kiem-duyet`            | 3 tab Chờ duyệt / Đã duyệt / Từ chối, bulk review                                                                     |
| Quản lý dự án                           | `/admin/du-an`                 | 2 tab `Dự án` / `Lĩnh vực`                                                                                            |
| Quản lý đối tác                         | `/admin/doi-tac`               | 2 tab chuyển chế độ xem `Danh sách` / `Dạng lưới` (client đã đổi `/khach-hang` → `/doi-tac`)                          |
| Quản lý mẫu đơn                         | `/admin/quan-ly-mau-don`       | Đã đổi tên từ `/admin/danh-sach-mau-don`, 3 tab `Tất cả` / `Đang bật` / `Đã ẩn`, bulk `Bật`/`Ẩn`                      |
| Quản lý đơn tư vấn                      | `/admin/quan-ly-don-tu-van`    | Đã đổi tên từ `/admin/bieu-mau`, gộp 2 tab `Danh sách đơn` / `Danh mục đơn`                                           |
| Quản lý đơn ứng tuyển                   | `/admin/quan-ly-don-ung-tuyen` | Đã đổi tên từ `/admin/danh-sach-don-ung-tuyen`, gộp 2 tab `Danh sách đơn` / `Danh mục đơn`                            |
| Nhật ký hệ thống                        | `/admin/nhat-ky-he-thong`      | Đã đổi tên từ `/admin/nhat-ky`, tab mã HTTP, lọc thời gian/preset, KPI & Xuất CSV                                     |
| Thống kê bài viết                       | `/admin/thong-ke-bai-viet`     | Báo cáo hiệu quả bài viết (chỉ đọc), lọc/sắp xếp qua `ListSearchFilters`, KPI, Xuất Excel/PDF, `SkeletonGroup` drawer |

### Trang chưa chuyển đổi

Hai trang còn lại tạm ghi nhận trong [TODO.md](./TODO.md) để chuyển đổi ở đợt tiếp theo:

| Nghiệp vụ              | Route                   | Ghi chú      |
| ---------------------- | ----------------------- | ------------ |
| Quản lý nhóm tài khoản | `/admin/nhom-tai-khoan` | Đã note TODO |
| Quản lý bình luận      | `/admin/binh-luan`      | Đã note TODO |

Routes được khai báo dưới `src/app/[language]/(admin)/admin/`; UI và logic nghiệp vụ thuộc `src/features/admin/<feature>/`.

## Common components

Import các common từ `@/components/admin/list-management`:

- `ListPage`: khung nội dung và khoảng cách giữa các vùng.
- `ListPageHeader`: header bên trong nội dung, chỉ dùng khi thiết kế trang yêu cầu header tại vị trí đó. Với trang quản lý danh sách theo mẫu Tài khoản, dùng top bar như bên dưới thay vì thêm header lặp trong nội dung.
- `ListActionBar`: tạo mới, chi tiết, chỉnh sửa, xóa, các action nghiệp vụ và hai action Nhập/Xuất. Nhóm cơ bản/nghiệp vụ nằm bên trái; Nhập/Xuất nằm bên phải. Nút **Xuất** là dropdown/combobox gồm 5 định dạng (`excel`, `word`, `pdf`, `csv`, `image`) cấu hình qua prop `exportHandlers`.
- `ListSearchFilters`: bộ lọc dùng chung hỗ trợ `text`, `select` và `date` (có `min`/`max` cho khoảng ngày `Từ ngày` / `Đến ngày`), tìm kiếm bằng nút hoặc Enter, hỗ trợ thu gọn.
- `ListTabs`: tabs con có thể kèm bộ đếm; dùng cho cả tab phân loại dữ liệu lẫn tab chuyển đổi chế độ xem (ví dụ `Dạng lưới` / `Danh sách` ở Media và Đối tác).
- `ListDataGrid`: bảng dữ liệu generic dùng fixed table layout để giữ cột ổn định; header căn giữa, checkbox chọn dòng/trang, skeleton loading, empty state và prop tùy chọn `rowProps` (hỗ trợ chế độ sắp xếp kéo thả).
- `ListPagination`: dùng hằng số dùng chung `LIST_PAGE_SIZE_OPTIONS` (`10/20/50/100` dòng, khớp trần `cms.pagination.max-size=100` ở BE) và `LIST_MAX_PAGE_SIZE = 100`; hỗ trợ prop `pageSizeOptions` tùy biến, nhập số trang, chuyển trang trước/sau, bộ đếm dòng và tự kẹp giá trị an toàn.
- `useListReorder` & `createDragHandleColumn`: hook/helper dùng chung cho chế độ **Sắp xếp** kéo thả (không phụ thuộc model, không cần thư viện ngoài). Hỗ trợ kéo 1 dòng hoặc **cụm checkbox liên tiếp**, cột tay cầm 3 chấm dọc (`⋮`), xem trước vị trí thả (`before`/`after`) và chỉ gọi API cập nhật những dòng đổi thứ tự khi bấm **Lưu**. _(Ghi chú: trang Quản lý Menu `/admin/menu` có cấu trúc cây cha–con nên giữ hoạt động riêng)._
- Hằng số dùng chung được re-export từ `@/components/admin/list-management`: `LIST_PAGE_SIZE_OPTIONS`, `LIST_MAX_PAGE_SIZE`, `LIST_EXPORT_FORMATS`, `LIST_BUTTON_STYLES`, `useListReorder` và `createDragHandleColumn`.

Các primitive như `Button`, `Input`, `Select`, `Modal`, `ConfirmDialog`, `Badge`, `Card`, `Skeleton`, `SkeletonGroup` được import từ `@/components/ui`.

## Cấu trúc trang chuẩn

Tiêu đề và mô tả trang hiển thị trên Admin top bar qua `useAdminPageHeader`. Trong vùng nội dung, hàng đầu tiên dành cho `ListActionBar`, sau đó là thông báo lỗi (nếu có), vùng lọc/tabs, datagrid và pagination.

```tsx
import { useAdminPageHeader } from '@/components/layout/admin/AdminPageHeaderContext';
import {
  ListActionBar,
  ListDataGrid,
  ListPage,
  ListPagination,
  ListSearchFilters,
  ListTabs,
  type ListDataGridColumn,
} from '@/components/admin/list-management';

function ItemsPage() {
  useAdminPageHeader({ title: 'Quản lý ...', description: 'Danh sách ...' });

  const columns: ListDataGridColumn<Item>[] = [
    {
      key: 'name',
      header: 'Tên',
      className: 'min-w-[180px]',
      align: 'left',
      render: (item) => item.name,
    },
  ];

  return (
    <ListPage>
      <div className="flex w-full justify-end">
        <ListActionBar
          selectedCount={selectedIds.length}
          onCreate={openCreate}
          onView={openDetail}
          onEdit={openEdit}
          onDelete={confirmDelete}
          onImport={importItems}
          onExport={exportItems}
          extraActions={extraActions}
        />
      </div>

      <ListSearchFilters
        fields={filterFields}
        values={filterValues}
        tabs={
          <ListTabs
            label="Phân loại ..."
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        }
        onChange={updateFilter}
        onSearch={applyFilters}
        onReset={resetFilters}
        collapsed={searchCollapsed}
        onToggleCollapsed={toggleSearch}
        compactFieldName="name"
        compactPlaceholder="Tìm kiếm theo tên"
      />

      <ListDataGrid
        rows={items}
        columns={columns}
        rowKey={(item) => item.id}
        loading={loading}
        emptyText="Chưa có dữ liệu."
        startIndex={(page - 1) * pageSize}
        selectedRowKeys={selectedIds}
        onToggleRow={toggleRow}
        onTogglePage={togglePage}
      />

      <ListPagination
        totalItems={total}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </ListPage>
  );
}
```

Ví dụ trên minh họa cách ghép common; các biến và handler nghiệp vụ phải được triển khai trong feature, không sao chép nguyên mẫu thành component grid riêng.

## Quy ước bắt buộc

1. **Ranh giới nghiệp vụ/common:** API, hook, validation, selection state và định nghĩa dữ liệu thuộc feature. Feature khai báo cấu hình cột (`ListDataGridColumn`) và nội dung từng ô bằng `render`; common không được phụ thuộc model cụ thể như User, Post hay Media.
2. **Dùng common datagrid:** bắt buộc render bằng `ListDataGrid`; không tự tạo `<table>`, `HeaderCell`, khung grid, checkbox header hay skeleton trong feature. Common giữ fixed table layout để độ rộng cột không nhảy giữa skeleton và dữ liệu, cùng bo góc, đường viền, hover, padding dòng, căn header, loading skeleton và empty state thống nhất.
3. **Cột và căn chỉnh:** header luôn căn giữa. Căn nội dung ô qua `align` (`left`, `center`, `right`); dùng `className`/`headerClassName` cho yêu cầu kích thước cột cụ thể. `ListDataGrid` cố định cứng cột checkbox (`40px`) và cột STT (`56px`) qua `<colgroup>`; không đặt `w-[...%]` lên toàn bộ cột dữ liệu — luôn để ít nhất một cột nội dung chính co giãn (`min-w-[...]`, không gắn `w-*`) để phần chỗ trống còn lại phân bổ vào cột dữ liệu thay vì kéo giãn checkbox/STT. Trong các ô dữ liệu của `ListDataGrid`, chỉ hiển thị text thông thường — không dùng `Badge`, chip/pill bo tròn hay icon trang trí. Mọi cột dùng chung font chữ từ cấu hình Giao diện (`--font-sans`, không dùng `font-mono` trong ô bảng) và kế thừa cỡ chữ chuẩn `text-sm` (`14px`) của bảng; dòng phụ bên dưới tiêu đề/dòng chính dùng `text-xs` (`12px`). `render(row, index)` nhận index tuyệt đối đã cộng `startIndex`, dùng để hiển thị STT. Giữ `rowKey` ổn định và duy nhất.
4. **Selection:** với dòng có thể thao tác, truyền `selectedRowKeys`, `onToggleRow` và `onTogglePage` để dùng checkbox chọn từng dòng và tất cả dòng đang hiển thị. Xóa selection hoặc xử lý selection cũ khi đổi trang, tab, bộ lọc hoặc nguồn dữ liệu để không tác động nhầm bản ghi ngoài danh sách hiện hành.
5. **Action bar:** dùng `ListActionBar`; không tạo thanh nút thứ hai. Nút cơ bản và `extraActions` nằm ở nhóm bên trái; Nhập/Xuất luôn nằm ở nhóm bên phải. Nhãn là **Nhập** và **Xuất**. Truyền prop `busy` khi API thao tác đang chạy để khóa toàn bộ nút và hiển thị trạng thái _Đang xử lý..._ nhằm chặn gửi request trùng. Nút **Xuất** mở menu chọn 5 định dạng (`Excel (.xls)`, `Word (.docx)`, `PDF (.pdf)`, `CSV (.csv)`, `Ảnh (.png)`) thông qua prop `exportHandlers`; định dạng chưa được truyền handler vẫn hiển thị và bấm được để báo toast cảnh báo _chưa hỗ trợ_, không giả lập thành công.
6. **Kiểm tra thao tác:** action không hợp lệ không nên bị disable chỉ để ngăn click. Khi người dùng bấm, kiểm tra selection/quyền/trạng thái và thông báo rõ lý do. `extraActions.disabled` dùng để chặn handler qua cảnh báo của common; `disabledReason` có thể cung cấp nội dung cảnh báo cụ thể. Backend vẫn phải xác thực quyền và dữ liệu.
7. **Quy tắc action cơ bản:** chi tiết/chỉnh sửa yêu cầu đúng một dòng; xóa hỗ trợ nhiều dòng, xác nhận trước khi thực hiện và báo rõ kết quả thành công/thất bại từng phần. Tạo mới có thể bị từ chối theo tab/quyền và phải thông báo cho người dùng.
8. **Bộ lọc và tabs:** khai báo bộ lọc `text`/`select`/`date` qua `ListSearchFilters`; `select` phù hợp với enum/trạng thái cố định; `date` hỗ trợ `min`/`max` (tái sử dụng cho các trang có lọc khoảng thời gian như Bài viết, Đơn tư vấn, Đơn ứng tuyển). Submit bằng nút Tìm kiếm hoặc Enter. Dùng `tabs` để đặt tabs con ở hàng đầu (phân loại dữ liệu hoặc chuyển đổi chế độ xem `Dạng lưới`/`Danh sách` — khi giữ nguyên view dạng lưới hiện có như `MediaGrid`, `CollaboratorPreview`); khi mở rộng, tabs và nút Tìm kiếm/Xóa lọc/thu gọn vẫn ở header, các trường lọc (kể cả trường tìm nhanh) hiển thị ở vùng bên dưới. `compactFieldName` và `compactPlaceholder` cấu hình ô tìm nhanh khi thu gọn.
9. **Pagination:** dùng `ListPagination` và hằng số dùng chung `LIST_PAGE_SIZE_OPTIONS` (`10/20/50/100` dòng, đồng bộ trần `cms.pagination.max-size=100` của BE); không tự hardcode mảng mức số dòng/trang trong feature (chỉ truyền `pageSizeOptions` khi có yêu cầu đặc thù). Đồng bộ `page`/`pageSize` với phản hồi `meta.pageSize` / `size` từ nguồn dữ liệu, reset page phù hợp khi đổi bộ lọc hoặc kích thước trang, và xử lý selection nhất quán. Tất cả API phân trang ở BE đi qua `PageQuery.of(..., paginationConfig)` để chặn trần `100` và chống tràn số `offset`.
10. **Kích thước/diện mạo:** nút trong `ListActionBar` dùng size `compact`; trong `ListPagination`, nút **Đến** dùng size `compact` còn các nút chuyển trang **Trước**/**Sau** dùng size `compact-sm`; giữ scale của `ListTabs` theo component. Không tự thêm kích thước, màu hoặc bo góc lớn hơn cho common. Ưu tiên token semantic, primitive đã có và bảng màu nút dùng chung (`LIST_BUTTON_STYLES` trong `src/components/admin/list-management/button-colors.ts`, tham khảo quy ước tại `button-color-rule.md`). Giao diện Sáng/Tối và `color-scheme` cho control gốc (như checkbox) được đồng bộ tập trung qua `ThemeProvider` và `globals.css`.
11. **Layout/padding:** không thêm padding ngoài riêng vào root page. Padding Admin được cấu hình tập trung trong Appearance Settings và áp dụng tại Admin layout; dùng `ListPage` để giữ khoảng cách giữa các vùng.
12. **Top bar:** trang quản lý danh sách đăng ký title/description bằng `useAdminPageHeader` từ `src/components/layout/admin/AdminPageHeaderContext.tsx`. Không lặp title/description trong nội dung; hàng đầu nội dung là vùng `ListActionBar`.
13. **Hiệu ứng loading (Skeleton):** dùng chung `Skeleton` và `SkeletonGroup` từ `@/components/ui` (đang được dùng trong `ListDataGrid`, `UserDetailModal`, `PostCategoryDetailModal`, `MediaPage`, `PostApproval`, `ContactsPage`, `JobApplications`, `PostAnalyticsDrawer`) thay vì tự viết các khối `animate-pulse bg-surface-tertiary` lặp lại. Với vùng loading ngoài bảng (modal chi tiết, card, form), bọc bằng `SkeletonGroup` (tự gắn `role="status"`, `aria-busy="true"`, `sr-only`) và dựng bố cục skeleton khớp nội dung thật để tránh giật layout. `Skeleton` mặc định hiển thị `block`, hỗ trợ prop `inline` (khi cần căn lề trong ô bảng như `ListDataGrid`) và `variant`: `text` (mặc định, `rounded-sm`), `block` (`rounded-lg`), `circle` (`rounded-full`).
14. **Điều hướng Sidebar & đặt tên route:** cấu hình tại `src/config/admin-navigation.ts`. Các trang quản lý nội dung website công khai nằm trong nhóm cha **Trang khách** (sắp xếp theo thứ tự menu ngoài trang khách); nhóm **Cài đặt** giữ phẳng 1 cấp để truy cập nhanh. Khi đổi tên hoặc gộp route, cập nhật đồng bộ sidebar, các link nội bộ và cây thư mục `app-tree.txt`.

## Mẫu chuẩn hiện tại

_Cập nhật lần cuối: 29/12/2026._

Trang **Quản lý tài khoản** (`src/features/admin/users/UsersPage.tsx`) là implementation mẫu gốc. Ngoài ra các màn **Bài viết**, **Danh mục bài viết**, **Media**, **Kiểm duyệt**, **Dự án**, **Đối tác**, **Mẫu đơn**, **Đơn tư vấn**, **Đơn ứng tuyển**, **Nhật ký hệ thống** và **Thống kê bài viết** đã hoàn tất chuyển đổi theo quy chuẩn này (xem bảng **Trang đã chuyển đổi** phía trên).

Các hạng mục còn tồn đọng được theo dõi tại [TODO.md](./TODO.md):

- Chuyển đổi 2 trang còn lại: **Quản lý nhóm tài khoản** (`/admin/nhom-tai-khoan`) và **Quản lý bình luận** (`/admin/binh-luan`).
- Bổ sung sắp xếp kéo thả (`useListReorder`) cho các trang quản lý danh mục sau khi database có đủ cột thứ tự hiển thị.
- Rút gọn cột grid bài viết (`/admin/bai-viet`).
- Refactor tiếp UI tải lên và chế độ lưới trang Media (`/admin/media`).
- Chặn gửi thêm request trùng khi đang xử lý thao tác hàng loạt trên grid.
- Cho phép Admin tự cấu hình các mốc số dòng/trang (`LIST_PAGE_SIZE_OPTIONS`) trong phần Cài đặt.
