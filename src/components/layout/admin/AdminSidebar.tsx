'use client';

import Link from 'next/link';
import { usePathname, useParams, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronRight, LogOut } from 'lucide-react';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';

import { localizePath } from '@/components/navigation/LocalizedLink';
import {
  ADMIN_PERMISSION_ITEMS,
  ADMIN_SIDEBAR_TREE,
  ADMIN_VIEW_ACTION,
  type AdminSidebarNode,
} from '@/config/admin-navigation';
import { permissionService } from '@/services/permission.service';

interface AdminSidebarProps {
  sidebarOpen: boolean;
  onToggle: () => void;
}

function getFirstLeafPath(node: AdminSidebarNode): string | undefined {
  if (node.path) return node.path;
  if (!node.children) return undefined;
  for (const child of node.children) {
    const found = getFirstLeafPath(child);
    if (found) return found;
  }
  return undefined;
}

function isLeafActive(
  rawPath: string,
  pathname: string,
  currentTab: string,
  language: string
): boolean {
  const [basePath, queryString] = rawPath.split('?');
  const href = localizePath(basePath, language);
  const pathMatched = pathname === href || pathname.startsWith(`${href}/`);
  if (!pathMatched) return false;

  if (queryString) {
    const targetTab = new URLSearchParams(queryString).get('tab');
    if (targetTab) {
      return (currentTab || 'general') === targetTab;
    }
  }

  return true;
}

function hasActiveDescendant(
  node: AdminSidebarNode,
  pathname: string,
  currentTab: string,
  language: string
): boolean {
  if (node.path) {
    return isLeafActive(node.path, pathname, currentTab, language);
  }
  if (!node.children) return false;
  return node.children.some((child) => hasActiveDescendant(child, pathname, currentTab, language));
}

function filterTreeByPermissions(
  nodes: AdminSidebarNode[],
  permissionsByApi: Record<string, boolean>
): AdminSidebarNode[] {
  const result: AdminSidebarNode[] = [];

  for (const node of nodes) {
    if (node.children) {
      const visibleChildren = filterTreeByPermissions(node.children, permissionsByApi);
      if (visibleChildren.length > 0) {
        result.push({ ...node, children: visibleChildren });
      }
      continue;
    }

    if (!node.requiresPermission) {
      result.push(node);
      continue;
    }

    if (node.apiLink && permissionsByApi[node.apiLink] === true) {
      result.push(node);
    }
  }

  return result;
}

function collectActiveGroupIds(
  nodes: AdminSidebarNode[],
  pathname: string,
  currentTab: string,
  language: string,
  acc: Record<string, boolean>
) {
  for (const node of nodes) {
    if (node.children && hasActiveDescendant(node, pathname, currentTab, language)) {
      acc[node.id] = true;
      collectActiveGroupIds(node.children, pathname, currentTab, language, acc);
    }
  }
}

interface SidebarNavContentProps {
  sidebarOpen: boolean;
  onToggle: () => void;
  language: string;
}

function SidebarNavContent({ sidebarOpen, onToggle, language }: SidebarNavContentProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentTab = searchParams.get('tab') || 'general';

  const [permissionsByApi, setPermissionsByApi] = useState<Record<string, boolean>>({});
  const [checkingPermissions, setCheckingPermissions] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;

    const uniqueApiLinks = Array.from(new Set(ADMIN_PERMISSION_ITEMS.map((item) => item.apiLink)));

    const checkPermissions = async () => {
      try {
        const results = await Promise.all(
          uniqueApiLinks.map(async (apiLink) => {
            try {
              const allowed = await permissionService.checkPermission({
                apiLink,
                actionName: ADMIN_VIEW_ACTION,
              });
              return [apiLink, allowed] as const;
            } catch {
              return [apiLink, false] as const;
            }
          })
        );

        if (!cancelled) {
          setPermissionsByApi(Object.fromEntries(results));
        }
      } finally {
        if (!cancelled) {
          setCheckingPermissions(false);
        }
      }
    };

    checkPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTree = useMemo(
    () =>
      checkingPermissions ? [] : filterTreeByPermissions(ADMIN_SIDEBAR_TREE, permissionsByApi),
    [checkingPermissions, permissionsByApi]
  );

  useEffect(() => {
    if (visibleTree.length === 0) return;
    const activeGroups: Record<string, boolean> = {};
    collectActiveGroupIds(visibleTree, pathname, currentTab, language, activeGroups);
    if (Object.keys(activeGroups).length > 0) {
      setExpandedGroups((prev) => ({ ...prev, ...activeGroups }));
    }
  }, [visibleTree, pathname, currentTab, language]);

  const toggleGroup = useCallback(
    (node: AdminSidebarNode) => {
      if (!sidebarOpen) {
        onToggle();
        setExpandedGroups((prev) => ({ ...prev, [node.id]: true }));
        const firstPath = getFirstLeafPath(node);
        if (firstPath) {
          router.push(localizePath(firstPath, language));
        }
        return;
      }
      setExpandedGroups((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
    },
    [sidebarOpen, onToggle, router, language]
  );

  const renderNode = (node: AdminSidebarNode, depth = 0) => {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const active = hasActiveDescendant(node, pathname, currentTab, language);

    if (hasChildren) {
      const isExpanded = Boolean(expandedGroups[node.id]);

      if (!sidebarOpen) {
        return (
          <button
            key={node.id}
            type="button"
            onClick={() => toggleGroup(node)}
            title={node.label}
            className="flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-medium transition-all hover:text-[var(--dark-text)]"
            style={{
              background: active ? 'var(--primary)' : undefined,
              color: active ? 'var(--primary-foreground)' : 'var(--dark-text-secondary)',
            }}
          >
            <node.icon size={20} className="shrink-0" />
          </button>
        );
      }

      const paddingClass = depth === 0 ? 'px-4 py-2.5' : 'pl-8 pr-3 py-2';
      const iconSize = depth === 0 ? 18 : 16;

      return (
        <div key={node.id} className="space-y-1">
          <button
            type="button"
            onClick={() => toggleGroup(node)}
            aria-expanded={isExpanded}
            className={`flex w-full items-center justify-between gap-2 rounded-xl text-sm font-medium transition-all hover:text-[var(--dark-text)] ${paddingClass}`}
            style={{
              color: active ? 'var(--dark-text)' : 'var(--dark-text-secondary)',
              background: active && depth === 0 ? 'rgba(255, 255, 255, 0.06)' : undefined,
            }}
          >
            <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <node.icon size={iconSize} className="shrink-0" />
              <span className="min-w-0 whitespace-normal break-words leading-snug">
                {node.label}
              </span>
            </span>
            {isExpanded ? (
              <ChevronDown size={15} className="shrink-0 opacity-70" />
            ) : (
              <ChevronRight size={15} className="shrink-0 opacity-70" />
            )}
          </button>

          {isExpanded && (
            <div className="space-y-0.5">
              {node.children!.map((child) => renderNode(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    if (!node.path) return null;

    const href = localizePath(node.path, language);
    const leafActive = isLeafActive(node.path, pathname, currentTab, language);

    const paddingClass = !sidebarOpen
      ? 'justify-center px-4 py-3'
      : depth === 0
        ? 'px-4 py-2.5'
        : depth === 1
          ? 'pl-9 pr-3 py-2'
          : 'pl-12 pr-3 py-2';
    const iconSize = depth === 0 ? 20 : depth === 1 ? 16 : 15;

    return (
      <Link
        key={node.id}
        href={href}
        title={!sidebarOpen ? node.label : undefined}
        className={`flex items-center gap-3 rounded-xl text-sm font-medium transition-all hover:text-[var(--dark-text)] ${paddingClass}`}
        style={{
          background: leafActive ? 'var(--primary)' : undefined,
          color: leafActive ? 'var(--primary-foreground)' : 'var(--dark-text-secondary)',
          boxShadow: leafActive ? '0 4px 6px -1px rgb(30 58 138 / 0.2)' : undefined,
        }}
      >
        <node.icon size={iconSize} className="shrink-0" />
        {sidebarOpen && (
          <span className="min-w-0 whitespace-normal break-words text-left leading-snug">
            {node.label}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {!checkingPermissions && visibleTree.map((node) => renderNode(node, 0))}
    </nav>
  );
}

export default function AdminSidebar({ sidebarOpen, onToggle }: AdminSidebarProps) {
  const params = useParams();
  const router = useRouter();

  const language = typeof params?.language === 'string' ? params.language : 'vi';

  const handleLogout = async () => {
    permissionService.clearPermissionCache();
    await fetch('/api/auth/logout', {
      method: 'POST',
    }).catch(() => null);

    router.push(`/${language}/login`);
  };

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div onClick={onToggle} className="fixed inset-0 z-20 bg-slate-900/50 lg:hidden" />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-30
          flex w-64 shrink-0 flex-col
          overflow-hidden
          transition-all duration-300

          ${
            sidebarOpen
              ? 'translate-x-0 lg:static lg:translate-x-0 lg:w-64'
              : '-translate-x-full lg:static lg:translate-x-0 lg:w-20'
          }
        `}
        style={{
          background: 'var(--dark-background)',
          color: 'var(--dark-text-secondary)',
        }}
      >
        {/* Logo */}
        <div
          className="
            flex
            h-16
            shrink-0
            items-center
            gap-3
            px-6
          "
          style={{
            background: 'var(--dark-surface)',
          }}
        >
          <div
            className="
              flex
              h-8
              w-8
              shrink-0
              items-center
              justify-center
              rounded-lg
              text-sm
              font-bold
            "
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            C
          </div>

          {sidebarOpen && (
            <span className="whitespace-nowrap text-lg font-bold tracking-tight text-white">
              CMS Admin
            </span>
          )}
        </div>

        <Suspense fallback={<nav className="flex-1 px-3 py-5" />}>
          <SidebarNavContent sidebarOpen={sidebarOpen} onToggle={onToggle} language={language} />
        </Suspense>

        {/* Logout */}
        <div
          className="border-t p-4"
          style={{
            borderColor: 'var(--dark-border)',
          }}
        >
          <button
            type="button"
            onClick={handleLogout}
            title={!sidebarOpen ? 'Đăng xuất' : undefined}
            className="
              flex
              w-full
              items-center
              gap-3
              rounded-xl
              px-4
              py-3
              text-sm
              font-medium
              transition-all
            "
          >
            <LogOut size={20} className="shrink-0" />

            {sidebarOpen && <span className="truncate">Đăng xuất</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
