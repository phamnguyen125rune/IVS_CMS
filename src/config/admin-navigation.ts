import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  CheckSquare,
  CircleUserRound,
  FileText,
  FolderKanban,
  FolderTree,
  Globe,
  GroupIcon,
  Handshake,
  History,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MenuIcon,
  BarChart3,
  MessageSquare,
  Palette,
  Settings,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';

export interface AdminNavItem {
  label: string;
  icon: LucideIcon;
  path: string;
  tab?: string;
  apiLink: string;
  /** true = yêu cầu kiểm tra quyền VIEW với backend; false = route mặc định cho user đã vào admin */
  requiresPermission: boolean;
}

export interface AdminSidebarNode {
  id: string;
  label: string;
  icon: LucideIcon;
  path?: string;
  apiLink?: string;
  requiresPermission?: boolean;
  children?: AdminSidebarNode[];
}

export const ADMIN_VIEW_ACTION = 'VIEW';

/**
 * Cây điều hướng chuẩn (Single Source of Truth) cho AdminSidebar và AdminRouteGuard.
 */
export const ADMIN_SIDEBAR_TREE: AdminSidebarNode[] = [
  {
    id: 'overview',
    label: 'Tổng quan',
    icon: LayoutDashboard,
    path: '/admin/tong-quan',
    apiLink: 'dashboard',
  },
  {
    id: 'hr',
    label: 'Nhân sự',
    icon: Users,
    children: [
      {
        id: 'hr-users',
        label: 'Quản lý Tài Khoản',
        icon: Users,
        path: '/admin/tai-khoan',
        apiLink: 'user',
        requiresPermission: true,
      },
      {
        id: 'hr-roles',
        label: 'Quản lý Nhóm Tài khoản',
        icon: GroupIcon,
        path: '/admin/nhom-tai-khoan',
        apiLink: 'role',
        requiresPermission: true,
      },
    ],
  },
  {
    id: 'content',
    label: 'Bài viết',
    icon: FileText,
    children: [
      {
        id: 'content-posts',
        label: 'Quản lý Bài viết',
        icon: FileText,
        path: '/admin/bai-viet',
        apiLink: 'post',
        requiresPermission: true,
      },
      {
        id: 'content-categories',
        label: 'Quản lý Danh mục',
        icon: FolderTree,
        path: '/admin/danh-muc',
        apiLink: 'category',
        requiresPermission: true,
      },
      {
        id: 'content-media',
        label: 'Quản lý Media',
        icon: ImageIcon,
        path: '/admin/media',
        apiLink: 'media',
        requiresPermission: true,
      },
      {
        id: 'content-review',
        label: 'Quản lý Kiểm duyệt',
        icon: CheckSquare,
        path: '/admin/kiem-duyet',
        apiLink: 'post-review',
        requiresPermission: true,
      },
      {
        id: 'content-comments',
        label: 'Quản lý bình luận',
        icon: MessageSquare,
        path: '/admin/binh-luan',
        apiLink: 'post-review',
        requiresPermission: true,
      },
      {
        id: 'content-post-analytics',
        label: 'Thống kê bài viết',
        icon: BarChart3,
        path: '/admin/thong-ke-bai-viet',
        apiLink: 'analytics',
        requiresPermission: true,
      },
    ],
  },
  {
    id: 'projects',
    label: 'Dự án',
    icon: FolderKanban,
    children: [
      {
        id: 'projects-list',
        label: 'Quản lý Dự án',
        icon: FolderKanban,
        path: '/admin/du-an',
        apiLink: 'project',
        requiresPermission: true,
      },
    ],
  },
  {
    id: 'partners',
    label: 'Đối tác',
    icon: Handshake,
    children: [
      {
        id: 'partners-list',
        label: 'Quản lý Đối tác',
        icon: Handshake,
        path: '/admin/doi-tac',
        apiLink: 'collaborator',
        requiresPermission: true,
      },
    ],
  },
  {
    id: 'contacts',
    label: 'Liên hệ',
    icon: Mail,
    children: [
      {
        id: 'contacts-templates',
        label: 'Quản lý mẫu đơn',
        icon: LayoutTemplate,
        path: '/admin/danh-sach-mau-don',
        apiLink: 'contact',
        requiresPermission: true,
      },
      {
        id: 'contacts-consultation',
        label: 'Quản lý đơn tư vấn',
        icon: Mail,
        children: [
          {
            id: 'contacts-forms',
            label: 'Danh sách đơn tư vấn',
            icon: Mail,
            path: '/admin/bieu-mau',
            apiLink: 'contact',
            requiresPermission: true,
          },
          {
            id: 'contacts-categories',
            label: 'Danh mục đơn tư vấn',
            icon: FolderTree,
            path: '/admin/danh-muc-bieu-mau',
            apiLink: 'contact',
            requiresPermission: true,
          },
        ],
      },
      {
        id: 'contacts-recruitment',
        label: 'Quản lý đơn ứng tuyển',
        icon: Users,
        children: [
          {
            id: 'contacts-applications',
            label: 'Danh sách đơn ứng tuyển',
            icon: Mail,
            path: '/admin/danh-sach-don-ung-tuyen',
            apiLink: 'contact',
            requiresPermission: true,
          },
          {
            id: 'contacts-application-categories',
            label: 'Danh mục đơn ứng tuyển',
            icon: FolderTree,
            path: '/admin/danh-muc-don-ung-tuyen',
            apiLink: 'contact',
            requiresPermission: true,
          },
        ],
      },
    ],
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    icon: Settings,
    children: [
      {
        id: 'settings-ui',
        label: 'Giao diện',
        icon: Palette,
        children: [
          {
            id: 'settings-general',
            label: 'Quản lý Thông tin chung',
            icon: Globe,
            path: '/admin/cai-dat?tab=general',
            apiLink: 'setting',
          },
          {
            id: 'settings-appearance',
            label: 'Quản lý Giao diện',
            icon: Palette,
            path: '/admin/cai-dat?tab=appearance',
            apiLink: 'setting',
          },
          {
            id: 'settings-banner',
            label: 'Quản lý Trang chủ',
            icon: LayoutTemplate,
            path: '/admin/banner',
            apiLink: 'banner',
            requiresPermission: true,
          },
          {
            id: 'settings-about',
            label: 'Quản lý Trang Giới thiệu',
            icon: Info,
            path: '/admin/about',
            apiLink: 'about',
            requiresPermission: true,
          },
          {
            id: 'settings-privacy-policy',
            label: 'Quản lý Chính sách bảo mật',
            icon: ShieldCheck,
            path: '/admin/chinh-sach-bao-mat',
            apiLink: 'privacy-policy',
            requiresPermission: true,
          },
          {
            id: 'settings-terms-of-use',
            label: 'Quản lý Điều khoản sử dụng',
            icon: FileText,
            path: '/admin/dieu-khoan-su-dung',
            apiLink: 'terms-of-use',
            requiresPermission: true,
          },
          {
            id: 'settings-menu',
            label: 'Quản lý Menu',
            icon: MenuIcon,
            path: '/admin/menu',
            apiLink: 'menu',
            requiresPermission: true,
          },
        ],
      },
      {
        id: 'settings-system',
        label: 'Hệ thống',
        icon: Layers,
        children: [
          {
            id: 'settings-notification',
            label: 'Quản lý Thông báo',
            icon: Bell,
            path: '/admin/cai-dat?tab=notification',
            apiLink: 'setting',
          },
          {
            id: 'settings-permission',
            label: 'Quản lý Phân quyền',
            icon: ShieldCheck,
            path: '/admin/phan-quyen',
            apiLink: 'permission',
            requiresPermission: true,
          },
          {
            id: 'settings-security',
            label: 'Quản lý Bảo mật',
            icon: Shield,
            path: '/admin/cai-dat?tab=security',
            apiLink: 'security',
            requiresPermission: true,
          },
          {
            id: 'settings-logs',
            label: 'Nhật ký Hệ thống',
            icon: History,
            path: '/admin/nhat-ky',
            apiLink: 'logs',
            requiresPermission: true,
          },
        ],
      },
    ],
  },
  {
    id: 'profile',
    label: 'Hồ sơ',
    icon: CircleUserRound,
    path: '/admin/ho-so',
    apiLink: 'profile',
  },
];

function flattenSidebarTree(
  nodes: AdminSidebarNode[],
  seenKeys = new Set<string>()
): AdminNavItem[] {
  const items: AdminNavItem[] = [];
  for (const node of nodes) {
    if (node.children) {
      items.push(...flattenSidebarTree(node.children, seenKeys));
      continue;
    }
    if (!node.path) continue;
    const [basePath, queryString] = node.path.split('?');
    const tab = queryString ? new URLSearchParams(queryString).get('tab') || undefined : undefined;
    const dedupeKey = tab ? `${basePath}?tab=${tab}` : basePath;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    items.push({
      label: node.label,
      icon: node.icon,
      path: basePath,
      tab,
      apiLink: node.apiLink ?? node.id,
      requiresPermission: Boolean(node.requiresPermission),
    });
  }
  return items;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = flattenSidebarTree(ADMIN_SIDEBAR_TREE);

export const ADMIN_PERMISSION_ITEMS = ADMIN_NAV_ITEMS.filter((item) => item.requiresPermission);
