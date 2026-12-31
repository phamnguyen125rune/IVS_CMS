# To-Do List — IVS_CMS

_Tài liệu quy chuẩn liên quan:_ [admin-list-management-theme.md](./admin-list-management-theme.md)

---

## Bug cần xử lý

_Hiện không còn bug tồn đọng._

---

## Refactor giao diện

- [ ] **Media — Chế độ Dạng lưới (`/admin/media`)**
  - Điều chỉnh tương tác của các nút và ảnh trên `MediaGrid` / `MediaCard` trong [MediaPage.tsx](../src/features/admin/media/MediaPage.tsx).

---

## Cải tiến / chờ sau

- [ ] **Kéo thả sắp xếp cho các trang quản lý danh mục (`useListReorder`)**
  - Áp dụng cho: _Danh mục bài viết_, _Lĩnh vực dự án_, _Danh mục đơn tư vấn_, _Danh mục đơn ứng tuyển_.
  - Đang chờ database bổ sung đầy đủ cột thứ tự (`display_order` / `position`).
  - _(Trang Quản lý Menu `/admin/menu` hoạt động riêng vì có cấu trúc cây cha–con)._

- [ ] **Nhật ký hệ thống — Footer modal chi tiết (`/admin/nhat-ky-he-thong`)**
  - Cân nhắc thêm nút thao tác nhanh (ví dụ: sao chép JSON Request/Response) ở footer modal nếu cần; hiện tạm giữ nguyên.

---

## Đã hoàn thành / Đã chốt

- [x] **Quản lý bình luận (`/admin/binh-luan`)** — thiết kế theo chuẩn quản lý danh sách: trang index quản lý danh sách bài viết kèm thống kê bình luận; vào chi tiết mở trang riêng `/admin/binh-luan/[postId]` để kiểm duyệt, trả lời, lọc spam và quản lý bình luận.
- [x] **Quản lý nhóm tài khoản (`/admin/nhom-tai-khoan`)** — chuyển sang bố cục 2 bảng theo màn hình Phân quyền (danh sách nhóm dạng bảng bên trái, thành viên nhóm bên phải bọc chung `ListActionBar`, tìm kiếm Tên/Email không thu gọn, `ListDataGrid`, `ListPagination`, đánh dấu chờ bỏ thành viên chỉ áp dụng khi Lưu thay đổi).
- [x] **Chặn gửi request trùng khi đang xử lý trên grid** — đã thêm prop `busy` / `busyLabel` vào `ListActionBar` (khóa toàn bộ nút + hiện spinner _Đang xử lý..._) và gắn cho toàn bộ 11 trang có API cùng trang chi tiết bài viết.
- [x] **Rút gọn nội dung grid bài viết (`/admin/bai-viet`)** — đã rút gọn và cân chỉnh lại cột trong [Posts.tsx](../src/features/admin/posts/Posts.tsx).
- [x] **Media — Nút Tạo mới vs vùng kéo thả (`/admin/media`)** — chế độ _Danh sách_ dùng nút **Tạo mới** trên `ListActionBar`; chế độ _Dạng lưới_ giữ vùng kéo thả `MediaUploadZone`.
- [x] **Mốc số dòng / trang (`LIST_PAGE_SIZE_OPTIONS`)** — chốt dùng hằng số dùng chung (`10 / 20 / 50 / 100`, đồng bộ trần `cms.pagination.max-size=100` ở BE qua `PageQuery`), không làm trang cấu hình riêng cho Admin.
