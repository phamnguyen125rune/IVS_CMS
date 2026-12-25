# Cấu Trúc Thư Mục Dự Án

## Tổng quan

```text
src/
├── app/                              # Next.js App Router: URL, layout và API routes
│   ├── [language]/
│   │   ├── (admin)/
│   │   ├── (auth)/
│   │   └── (client)/
│   ├── api/
│   ├── layout.tsx
│   └── globals.css
├── features/
│   ├── admin/                        # Giao diện và logic theo phân hệ quản trị
│   │   ├── users/
│   │   ├── posts/
│   │   ├── media/
│   │   ├── roles/
│   │   ├── permissions/
│   │   ├── settings/
│   │   └── ...
│   ├── client/                       # Giao diện theo tính năng phía khách hàng
│   │   ├── posts/
│   │   ├── projects/
│   │   ├── recruitment/
│   │   └── ...
│   └── posts/shared/utils/           # Helper bài viết dùng chung admin và client
├── components/
│   ├── ui/                           # Primitive UI dùng ở nhiều feature
│   ├── layout/                       # Admin/client shells dùng chung
│   └── navigation/
├── config/                           # Cấu hình ứng dụng, theme và điều hướng admin
├── services/                         # Giao tiếp với API theo domain
├── types/                            # Type dùng chung giữa các feature
├── utils/                            # Helper dùng chung, không thuộc riêng một feature
└── proxy.ts
```

## Ranh giới giữa route, feature và shared

- `src/app/` sở hữu URL và quy ước file của Next.js. Giữ `page.tsx` làm route entry point và để phần giao diện/nghiệp vụ trong feature tương ứng.
- `src/features/<khu-vuc>/<tinh-nang>/` sở hữu UI, hooks, helper, type và CSS chỉ phục vụ tính năng đó.
- `src/features/posts/shared/` chỉ dành cho logic bài viết thực sự dùng chung giữa admin và client.
- `src/components/ui/`, `src/components/layout/` và `src/components/navigation/` chỉ chứa thành phần có nhiều nơi sử dụng; không chuyển component nghiệp vụ vào đây chỉ để làm thư mục feature gọn hơn.
- `src/services/` giữ các service gọi API theo domain. Type chỉ dùng trong một feature nên đặt gần feature; type dùng xuyên nhiều feature có thể tiếp tục ở `src/types/`.
- `src/config/` chứa cấu hình và dữ liệu điều hướng, không chứa component giao diện.
- Không tạo lại thư mục `components/mock-cms`; màn hình thật thuộc feature tương ứng.

## Ví dụ tổ chức feature

```text
src/features/admin/users/
├── UsersPage.tsx
├── components/
├── hooks/
└── utils/
```

Route gọi feature bằng alias:

```tsx
import UsersPage from '@/features/admin/users/UsersPage';

export default function Page() {
  return <UsersPage />;
}
```

Chỉ tạo `components/`, `hooks/`, `utils/` hoặc `types/` khi feature thực sự có nội dung thuộc nhóm đó. Tránh tách các đoạn giao diện quá nhỏ nếu chúng không được tái sử dụng và không làm rõ trách nhiệm.

## Quy tắc đặt file mới

### Thêm trang mới

1. Tạo route `page.tsx` trong `src/app/[language]/...` theo URL và nhóm quyền phù hợp.
2. Đặt màn hình và logic theo tính năng trong `src/features/`.
3. Giữ nguyên URL, không chuyển file route ra ngoài `src/app/`.

### Thêm component

- Component dùng ở một feature: đặt trong feature đó, thường tại `components/`.
- Component UI dùng xuyên nhiều feature: đặt trong `src/components/ui/`.
- Layout admin/client: đặt trong `src/components/layout/` nếu thực sự được chia sẻ bởi nhiều route cùng khu vực.
- Tên component và file component dùng PascalCase.

### Thêm service, type và helper

- Service gọi API: `src/services/<domain>.service.ts`.
- Type chỉ dùng trong một feature: đặt trong feature đó; type được chia sẻ rộng mới đặt trong `src/types/`.
- Helper chỉ dùng trong một feature: đặt trong feature đó; helper thuần dùng chung mới đặt trong `src/utils/`.

## Các thư mục không chỉnh sửa thủ công

| Thư mục         | Lý do                        |
| --------------- | ---------------------------- |
| `node_modules/` | Được npm quản lý             |
| `.next/`        | Build output do Next.js tạo  |
| `public/`       | Tài nguyên tĩnh của ứng dụng |
