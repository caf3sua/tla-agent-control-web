import React, { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Home, Laptop, Plus, Shield, UserCheck, Users, UserX, Wifi } from 'lucide-react';
import { adminApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AdminOverview, User } from '../types';
import { formatDateTime } from '../utils/format';

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'parent' | 'admin'>('parent');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    const [ov, list] = await Promise.all([adminApi.getOverview(), adminApi.listUsers()]);
    setOverview(ov);
    setUsers(list);
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadData();
    }
  }, [user, loadData]);

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await adminApi.createUser({
        username: username.trim(),
        password,
        full_name: fullName.trim(),
        role,
      });
      setUsername('');
      setPassword('');
      setFullName('');
      setShowCreate(false);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Không thể tạo tài khoản');
    }
  };

  const toggleActive = async (target: User) => {
    await adminApi.updateUser(target.id, { is_active: !target.is_active });
    await loadData();
  };

  const resetPassword = async (target: User) => {
    const newPw = window.prompt(`Nhập mật khẩu mới cho "${target.username || target.email}":`);
    if (!newPw || newPw.length < 6) return;
    await adminApi.updateUser(target.id, { new_password: newPw });
    window.alert('Đã đặt lại mật khẩu thành công!');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Quản Trị Hệ Thống (Admin)</h1>
          <p className="text-sm text-slate-500">Quản lý toàn bộ tài khoản Phụ huynh & Admin trên hệ thống</p>
        </div>
        <button
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Tạo Tài Khoản Mới
        </button>
      </div>

      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Tổng tài khoản</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{overview.total_users}</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Tổng Gia đình</div>
              <div className="text-2xl font-extrabold text-brand-600 mt-1">{overview.total_families}</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <Home className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Tổng PC đã ghép nối</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{overview.total_devices}</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">PC đang Online</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">{overview.online_devices}</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 max-w-xl"
        >
          <h3 className="font-bold text-slate-900">Tạo tài khoản Local / Admin</h3>
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mật khẩu (>= 6 ký tự)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Họ và tên"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'parent' | 'admin')}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="parent">Quyền: Phụ huynh (Parent)</option>
              <option value="admin">Quyền: Quản trị viên (Admin)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Tạo ngay
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Người dùng</th>
                <th className="px-5 py-3">Phương thức ĐN</th>
                <th className="px-5 py-3">Quyền</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3">Ngày tạo</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-slate-900">{u.full_name}</div>
                    <div className="text-xs text-slate-500">{u.username || u.email}</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-1">
                      {u.auth_providers.map((p) => (
                        <span
                          key={p}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium uppercase"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {u.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold">
                        <Shield className="w-3 h-3" />
                        ADMIN
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600 font-medium">Parent</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {u.is_active ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <UserCheck className="w-3.5 h-3.5" />
                        Hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                        <UserX className="w-3.5 h-3.5" />
                        Đã khóa
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(u.created_at)}</td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <button
                      onClick={() => void resetPassword(u)}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      Đặt lại MK
                    </button>
                    {u.id !== user.id && (
                      <button
                        onClick={() => void toggleActive(u)}
                        className="text-xs font-semibold text-slate-600 hover:text-rose-600 hover:underline"
                      >
                        {u.is_active ? 'Khóa' : 'Mở khóa'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
