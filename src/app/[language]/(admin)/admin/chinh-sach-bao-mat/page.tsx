import LegalDocumentAdminPage from '@/features/admin/legal/LegalDocumentAdminPage';

export const metadata = {
  title: 'Quản lý Chính sách bảo mật | CMS Admin',
  description: 'Tùy chỉnh nội dung và bố cục Chính sách bảo mật.',
};

export default function Page() {
  return <LegalDocumentAdminPage kind="privacy" />;
}
