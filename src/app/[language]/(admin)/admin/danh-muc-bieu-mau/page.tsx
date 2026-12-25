import Contacts from '@/features/admin/contacts/ContactsPage';

export const metadata = {
  title: 'Danh mục biểu mẫu | CMS Admin',
  description: 'Quản lý danh mục biểu mẫu liên hệ',
};

export default function ContactCategoriesPage() {
  return <Contacts mode="categories" />;
}
