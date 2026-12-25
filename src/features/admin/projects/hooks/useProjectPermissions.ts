'use client';

import { useEffect, useState } from 'react';
import { permissionService } from '@/services/permission.service';

export interface ProjectPermissions {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

const EMPTY_PERMS: ProjectPermissions = {
  view: false,
  create: false,
  update: false,
  delete: false,
};

/**
 * Shared RBAC permission hook for the Projects admin module (matches usePostPermissions).
 */
export function useProjectPermissions() {
  const [perms, setPerms] = useState<ProjectPermissions>(EMPTY_PERMS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      permissionService.checkPermission({ apiLink: 'project', actionName: 'VIEW' }).catch(() => false),
      permissionService.checkPermission({ apiLink: 'project', actionName: 'CREATE' }).catch(() => false),
      permissionService.checkPermission({ apiLink: 'project', actionName: 'UPDATE' }).catch(() => false),
      permissionService.checkPermission({ apiLink: 'project', actionName: 'DELETE' }).catch(() => false),
    ]).then(([view, create, update, del]) => {
      if (cancelled) return;
      setPerms({
        view: view === true,
        create: create === true,
        update: update === true,
        delete: del === true,
      });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { perms, permsLoaded: loaded };
}
