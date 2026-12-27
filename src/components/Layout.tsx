import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronsUpDown,
  Home,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_COLLAPSED_KEY = 'tla_sidebar_collapsed';

interface NavItem {
  to: string;
  label: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: boolean;
  show: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, family, families, selectFamily, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage quota issues
    }
  }, [collapsed]);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navGroups: NavGroup[] = [
    {
      title: 'Giám sát',
      items: [
        {
          to: '/',
          label: 'Bảng điều khiển',
          icon: LayoutDashboard,
          show: true,
        },
      ],
    },
    {
      title: 'Quản lý',
      items: [
        {
          to: '/families',
          label: 'Quản lý Gia đình',
          icon: Home,
          show: true,
        },
      ],
    },
    {
      title: 'Hệ thống',
      items: [
        {
          to: '/admin',
          label: 'Quản trị Tài khoản',
          icon: Users,
          show: user?.role === 'admin',
        },
      ],
    },
  ];

  const isRouteActive = (item: NavItem) => {
    if (item.to === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/devices/');
    }
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  const getPageBreadcrumb = () => {
    if (location.pathname === '/') return { section: 'Giám sát', title: 'Bảng Điều Khiển Máy Tính' };
    if (location.pathname.startsWith('/devices/'))
      return { section: 'Thiết bị', title: 'Chi tiết & Lịch sử Máy tính' };
    if (location.pathname.startsWith('/families'))
      return { section: 'Quản lý', title: 'Quản lý Gia đình' };
    if (location.pathname.startsWith('/admin'))
      return { section: 'Hệ thống', title: 'Quản trị Tài khoản' };
    return { section: 'Trang chủ', title: 'TLA Parent Guard' };
  };

  const breadcrumb = getPageBreadcrumb();
  const initials = (user?.full_name || user?.username || user?.email || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const renderSidebarContent = (isMobileDrawer = false) => {
    const compact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-slate-900 text-slate-300 select-none">
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-800/80 ${
            compact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-white shadow-lg shadow-indigo-950/50">
              <ShieldCheck className="h-5 w-5" />
            </div>
            {!compact && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold tracking-tight text-white">
                  TLA Parent Guard
                </div>
                <div className="truncate text-[11px] font-medium text-slate-400">
                  Admin Control Center
                </div>
              </div>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Đóng menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Active Family Switcher */}
        {!compact ? (
          <div className="px-3 pt-4 pb-2">
            <div className="rounded-xl bg-slate-800/70 border border-slate-700/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 px-1">
                Gia đình đang điều khiển
              </div>
              {families.length > 1 ? (
                <div className="relative">
                  <select
                    value={family?.id || ''}
                    onChange={(e) => selectFamily(e.target.value)}
                    className="w-full appearance-none rounded-lg bg-slate-900/90 border border-slate-700 pl-2.5 pr-7 py-1.5 text-xs font-semibold text-white outline-none focus:border-brand-500 cursor-pointer"
                  >
                    {families.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.device_count} PC)
                      </option>
                    ))}
                  </select>
                  <ChevronsUpDown className="pointer-events-none h-3.5 w-3.5 text-slate-400 absolute right-2 top-2" />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="truncate text-xs font-semibold text-white">
                    {family ? family.name : 'Chưa có gia đình'}
                  </span>
                  {family && (
                    <span className="shrink-0 rounded-md bg-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">
                      {family.device_count} PC
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex justify-center pt-3 pb-1">
            <Link
              to="/families"
              title={family ? `Gia đình: ${family.name}` : 'Chưa có gia đình'}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800/80 border border-slate-700/70 text-brand-400 hover:text-white hover:bg-slate-700 transition"
            >
              <Home className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.show);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {!compact && (
                  <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                    {group.title}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={compact ? item.label : undefined}
                      className={`group flex items-center rounded-xl text-sm font-medium transition-all ${
                        compact ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5'
                      } ${
                        active
                          ? 'bg-brand-600 text-white shadow-sm shadow-indigo-950/60'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      {!compact && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {active && <ChevronRight className="h-3.5 w-3.5 opacity-80" />}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Profile & Collapse Bar */}
        <div className="shrink-0 border-t border-slate-800/80 p-3 space-y-2">
          {!compact ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-800/50 p-2.5">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-slate-700"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold ring-1 ring-indigo-400/30">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-white">
                    {user?.full_name}
                  </span>
                  {user?.role === 'admin' && (
                    <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300 ring-1 ring-amber-400/30">
                      Admin
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {user?.email || user?.username}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  title={`${user.full_name} (${user.email || user.username})`}
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-slate-700"
                />
              ) : (
                <div
                  title={`${user?.full_name} (${user?.email || user?.username})`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold ring-1 ring-indigo-400/30"
                >
                  {initials}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`flex w-full items-center rounded-xl text-xs font-semibold text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 transition ${
              compact ? 'justify-center h-9' : 'justify-center gap-2 px-3 py-2 border border-slate-700/70'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!compact && <span>Đăng xuất</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50/90">
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-slate-800 transition-all duration-200 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-500 hover:bg-white hover:text-slate-900 transition"
              title={collapsed ? 'Mở rộng menu trái' : 'Thu gọn menu trái'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>{breadcrumb.section}</span>
                <ChevronRight className="h-3 w-3 text-slate-400" />
                <span className="truncate font-semibold text-slate-800">{breadcrumb.title}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {family && (
              <div
                className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-slate-100/90 border border-slate-200/80 px-2.5 py-1.5 text-xs text-slate-600"
                title="Tổ hợp phím bí mật mở khóa Offline trên máy con"
              >
                <Keyboard className="h-3.5 w-3.5 text-slate-400" />
                <span>Offline:</span>
                <code className="font-mono font-semibold text-slate-800">{family.secret_hotkey}</code>
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="hidden sm:inline">Đồng bộ 5s</span>
              <span className="sm:hidden">Live</span>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
