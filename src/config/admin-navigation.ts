import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  GroupIcon,
  ShieldCheck,
  FileText,
  CircleUserRound,
  CheckSquare,
  MenuIcon,
  FolderTree,
  Image as ImageIcon,
  Mail,
  Settings,
  Handshake,
  LayoutTemplate,
  History,
} from 'lucide-react';

export interface AdminNavItem {
  label: string;
  icon: LucideIcon;
  path: string;
  apiLink: string;
  /** true = yêu cầu kiểm tra quyền VIEW với backend; false = route mặc định cho user đã vào admin */
  requiresPermission: boolean;
  /** false = không hiển thị trên Sidebar nhưng vẫn được bảo vệ bởi AdminRouteGuard */
  showInSidebar?: boolean;
}

export const ADMIN_VIEW_ACTION = 'VIEW';

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    label: 'Tổng quan',
    icon: LayoutDashboard,
    path: '/admin/tong-quan',
    apiLink: 'dashboard',
    requiresPermission: false,
  },
  {
    label: 'Quản lý Nhân sự',
    icon: Users,
    path: '/admin/nhan-su',
    apiLink: 'user',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Nhóm nhân sự',
    icon: GroupIcon,
    path: '/admin/nhom-nhan-su',
    apiLink: 'role',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Phân quyền',
    icon: ShieldCheck,
    path: '/admin/phan-quyen',
    apiLink: 'permission',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Bài viết',
    icon: FileText,
    path: '/admin/bai-viet',
    apiLink: 'post',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Kiểm duyệt',
    icon: CheckSquare,
    path: '/admin/kiem-duyet',
    apiLink: 'post-review',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Danh mục',
    icon: FolderTree,
    path: '/admin/danh-muc',
    apiLink: 'category',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Media',
    icon: ImageIcon,
    path: '/admin/media',
    apiLink: 'media',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Banner',
    icon: LayoutTemplate,
    path: '/admin/banner',
    apiLink: 'banner',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Menu',
    icon: MenuIcon,
    path: '/admin/menu',
    apiLink: 'menu',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Đối tác',
    icon: Handshake,
    path: '/admin/doi-tac',
    apiLink: 'partner',
    requiresPermission: true,
  },
  {
    label: 'Quản lý Biểu mẫu',
    icon: Mail,
    path: '/admin/bieu-mau',
    apiLink: 'form',
    requiresPermission: true,
  },
  {
    label: 'Cài đặt',
    icon: Settings,
    path: '/admin/cai-dat',
    apiLink: 'setting',
    requiresPermission: false,
  },
  {
    label: 'Nhật ký hệ thống',
    icon: History,
    path: '/admin/nhat-ky',
    apiLink: 'setting',
    requiresPermission: false,
  },
  {
    label: 'Hồ sơ',
    icon: CircleUserRound,
    path: '/admin/ho-so',
    apiLink: 'profile',
    requiresPermission: false,
  },
];

export const ADMIN_SIDEBAR_ITEMS = ADMIN_NAV_ITEMS.filter((item) => item.showInSidebar !== false);

export const ADMIN_PERMISSION_ITEMS = ADMIN_NAV_ITEMS.filter((item) => item.requiresPermission);
