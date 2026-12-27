'use client';

import { createContext, useContext, useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface AdminPageHeaderInfo {
  title: string;
  description: string;
}

type SetAdminPageHeader = Dispatch<SetStateAction<AdminPageHeaderInfo | null>>;

const AdminPageHeaderContext = createContext<SetAdminPageHeader | null>(null);

export function AdminPageHeaderProvider({
  setPageHeader,
  children,
}: {
  setPageHeader: SetAdminPageHeader;
  children: React.ReactNode;
}) {
  return (
    <AdminPageHeaderContext.Provider value={setPageHeader}>
      {children}
    </AdminPageHeaderContext.Provider>
  );
}

export function useAdminPageHeader(header: AdminPageHeaderInfo) {
  const setPageHeader = useContext(AdminPageHeaderContext);
  const { title, description } = header;

  useEffect(() => {
    setPageHeader?.({ title, description });
  }, [setPageHeader, title, description]);

  useEffect(
    () => () => {
      setPageHeader?.(null);
    },
    [setPageHeader]
  );
}
