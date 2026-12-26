import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, family, families, selectFamily, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Thiết bị Gia đình', icon: LayoutDashboard, show: true },
    { to: '/families', label: 'Quản lý Gia đình', icon: Home, show: true },
    { to: '/admin', label: 'Quản trị Tài khoản', icon: Users, show: user?.role === 'admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2.5">
              <Link to="/" className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </Link>
              <div>
                <Link to="/" className="font-bold text-slate-900 leading-tight block">
                  TLA Parent Guard
                </Link>
                {families.length > 1 ? (
                  <select
                    value={family?.id || ''}
                    onChange={(e) => selectFamily(e.target.value)}
                    className="text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200 rounded-md px-1.5 py-0.5 mt-0.5 outline-none cursor-pointer"
                    title="Chuyển đổi Gia đình đang điều khiển"
                  >
                    {families.map((f) => (
                      <option key={f.id} value={f.id}>
                        🏠 {f.name} ({f.device_count} PC)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-xs text-slate-500">
                    {family ? `🏠 ${family.name}` : 'Chưa có gia đình'}
                  </div>
                )}
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {navItems
                .filter((i) => i.show)
                .map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                        active
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-800 flex items-center justify-end gap-1.5">
                {user?.full_name}
                {user?.role === 'admin' && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-100 text-amber-800">
                    Admin
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500">{user?.email || user?.username}</div>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center gap-1 overflow-x-auto">
          {navItems
            .filter((i) => i.show)
            .map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                    active ? 'bg-brand-50 text-brand-700' : 'text-slate-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
    </div>
  );
};
