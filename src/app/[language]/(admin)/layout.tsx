'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Globe } from 'lucide-react';

import AdminFooter from '@/components/layout/admin/AdminFooter';
import AdminHeader from '@/components/layout/admin/AdminHeader';
import AdminRouteGuard from '@/components/layout/admin/AdminRouteGuard';
import AdminSidebar from '@/components/layout/admin/AdminSidebar';
import { ThemeProvider } from '@/components/theme/ThemeProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const params = useParams();
  const language = typeof params?.language === 'string' ? params.language : 'vi';

  const toggleSidebar = () => {
    setSidebarOpen((current) => !current);
  };

  return (
    <AdminRouteGuard>
      <ThemeProvider scope="admin">
        <div className="flex h-screen overflow-hidden bg-surface-secondary font-sans text-text">
          <AdminSidebar sidebarOpen={sidebarOpen} onToggle={toggleSidebar} />

          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            <AdminHeader
              language={language}
              sidebarOpen={sidebarOpen}
              onToggleSidebar={toggleSidebar}
            />

            <main className="flex-1 overflow-y-auto bg-surface-secondary p-4 lg:p-8">
              {children}
            </main>

            <AdminFooter />

            <Link
              href={`/${language}`}
              target="_blank"
              rel="noopener noreferrer"
              className="fixed right-6 bottom-6 z-40 flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-medium text-primary-foreground shadow-lg transition-all hover:-translate-y-1 hover:bg-primary-hover"
            >
              <Globe size={20} />
              <span className="hidden sm:inline">Xem trang Khách hàng</span>
            </Link>
          </div>
        </div>
      </ThemeProvider>
    </AdminRouteGuard>
  );
}
