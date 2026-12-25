import LegalDocumentAdminPage from '@/features/admin/legal/LegalDocumentAdminPage';

export const metadata = {
  title: 'Quản lý Điều khoản sử dụng | CMS Admin',
  description: 'Tùy chỉnh nội dung và bố cục Điều khoản sử dụng.',
};

export default function Page() {
  return <LegalDocumentAdminPage kind="terms" />;
}
