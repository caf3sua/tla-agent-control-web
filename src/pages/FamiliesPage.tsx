import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Edit3,
  Home,
  Keyboard,
  KeyRound,
  Laptop,
  Loader2,
  Plus,
  Search,
  Shield,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { adminApi, familyApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Family, FamilyMember, User } from '../types';

const HOTKEY_PRESETS = [
  'Ctrl+Alt+Shift+U',
  'Ctrl+Alt+Shift+P',
  'Ctrl+Shift+F12',
  'Ctrl+Alt+F10',
];

export const FamiliesPage: React.FC = () => {
  const { user, family: activeFamily, families, refreshSession, selectFamily } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Create / Edit Family Modal State
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [editingFamily, setEditingFamily] = useState<Family | null>(null);
  const [famName, setFamName] = useState('');
  const [famPin, setFamPin] = useState('');
  const [famHotkey, setFamHotkey] = useState('Ctrl+Alt+Shift+U');
  const [createMemberIds, setCreateMemberIds] = useState<string[]>([]);
  const [savingFamily, setSavingFamily] = useState(false);

  // Assign Accounts Modal State
  const [assignTargetFamily, setAssignTargetFamily] = useState<Family | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [identifierInput, setIdentifierInput] = useState('');
  const [assignRole, setAssignRole] = useState<'parent' | 'owner'>('parent');
  const [userSearch, setUserSearch] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadAdminUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const list = await adminApi.listUsers();
      setAllUsers(list);
    } catch {
      // ignore
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminUsers();
  }, [loadAdminUsers]);

  // Auto-open Create modal if user has zero families yet
  useEffect(() => {
    if (families.length === 0 && !familyModalOpen) {
      openCreateModal();
    }
  }, [families.length]);

  const canManageMembers = (fam: Family): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (fam.owner_id === user.id) return true;
    return fam.members.some((m) => m.user_id === user.id && m.role === 'owner');
  };

  const openCreateModal = () => {
    setEditingFamily(null);
    setFamName('Gia đình mới');
    setFamPin('');
    setFamHotkey('Ctrl+Alt+Shift+U');
    setCreateMemberIds(user ? [user.id] : []);
    setErrorMsg('');
    setFamilyModalOpen(true);
  };

  const openEditModal = (fam: Family) => {
    setEditingFamily(fam);
    setFamName(fam.name);
    setFamPin('');
    setFamHotkey(fam.secret_hotkey);
    setErrorMsg('');
    setFamilyModalOpen(true);
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFamily(true);
    setErrorMsg('');
    setBannerMsg('');
    try {
      if (!editingFamily) {
        const created = await familyApi.create({
          name: famName.trim(),
          master_pin: famPin.trim(),
          secret_hotkey: famHotkey.trim(),
          member_user_ids: isAdmin ? createMemberIds : undefined,
        });
        await refreshSession();
        selectFamily(created.id);
        setBannerMsg(`Đã tạo Gia đình "${created.name}" thành công!`);
      } else {
        await familyApi.updateById(editingFamily.id, {
          name: famName.trim(),
          master_pin: famPin.trim() ? famPin.trim() : undefined,
          secret_hotkey: famHotkey.trim(),
        });
        await refreshSession();
        setBannerMsg(`Đã lưu cài đặt cho "${famName.trim()}" và đồng bộ xuống các máy tính!`);
      }
      setFamilyModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'Không thể lưu thông tin Gia đình');
    } finally {
      setSavingFamily(false);
    }
  };

  const handleDeleteFamily = async (fam: Family) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa "${fam.name}" cùng toàn bộ ${fam.device_count} máy tính và lịch sử liên quan?`
      )
    ) {
      return;
    }
    try {
      await familyApi.remove(fam.id);
      await refreshSession();
      setBannerMsg(`Đã xóa Gia đình "${fam.name}".`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'Không thể xóa Gia đình');
    }
  };

  const openAssignModal = (fam: Family) => {
    setAssignTargetFamily(fam);
    setSelectedUserIds([]);
    setIdentifierInput('');
    setAssignRole('parent');
    setUserSearch('');
    setErrorMsg('');
  };

  const toggleUserSelection = (uid: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTargetFamily) return;
    setAssigning(true);
    setErrorMsg('');
    try {
      await familyApi.assignMembers(assignTargetFamily.id, {
        user_ids: selectedUserIds.length > 0 ? selectedUserIds : undefined,
        identifier: identifierInput.trim() || undefined,
        role: assignRole,
      });
      await refreshSession();
      setAssignTargetFamily(null);
      setBannerMsg(`Đã cập nhật danh sách tài khoản quản lý cho "${assignTargetFamily.name}"!`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'Không thể gán tài khoản vào Gia đình');
    } finally {
      setAssigning(false);
    }
  };

  const handleChangeMemberRole = async (fam: Family, member: FamilyMember, newRole: 'owner' | 'parent') => {
    try {
      await familyApi.updateMemberRole(fam.id, member.user_id, newRole);
      await refreshSession();
    } catch (err: any) {
      window.alert(err?.response?.data?.detail || 'Không thể đổi vai trò');
    }
  };

  const handleRemoveMember = async (fam: Family, member: FamilyMember) => {
    const label = member.full_name || member.email || member.username || member.user_id;
    if (!window.confirm(`Gỡ quyền quản lý của "${label}" khỏi "${fam.name}"?`)) {
      return;
    }
    try {
      await familyApi.removeMember(fam.id, member.user_id);
      await refreshSession();
    } catch (err: any) {
      window.alert(err?.response?.data?.detail || 'Không thể gỡ tài khoản');
    }
  };

  const handleSwitchAndControl = (fam: Family) => {
    selectFamily(fam.id);
    navigate('/');
  };

  const filteredUsersForAssign = allUsers.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quản Lý Gia Đình & Phân Quyền Tài Khoản
          </h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Quản trị viên có thể tạo nhiều Gia đình và gán nhiều tài khoản cùng quản lý chung một Gia đình'
              : 'Quản lý thông tin bảo mật, Mã PIN, tổ hợp phím bí mật và các tài khoản đồng quản lý Gia đình'}
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tạo Gia Đình Mới
        </button>
      </div>

      {bannerMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
          <button onClick={() => setBannerMsg('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Empty State */}
      {families.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <Home className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Tài khoản chưa có Gia đình nào</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
              Hãy khởi tạo Gia đình mới (đặt Mã PIN Phụ huynh & phím tắt mở khóa Offline), hoặc nhờ Admin gán tài khoản của bạn vào một Gia đình có sẵn.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Khởi Tạo Gia Đình Ngay
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {families.map((fam) => {
            const isSelected = activeFamily?.id === fam.id;
            const canManage = canManageMembers(fam);

            return (
              <div
                key={fam.id}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition ${
                  isSelected ? 'border-brand-400 ring-2 ring-brand-100' : 'border-slate-200'
                }`}
              >
                {/* Top Family Summary */}
                <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                        <Home className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg font-bold text-slate-900">{fam.name}</h2>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                              <Check className="w-3.5 h-3.5" />
                              Đang chọn điều khiển
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Laptop className="w-3.5 h-3.5 text-slate-400" />
                            <strong>{fam.device_count}</strong> máy tính (PC)
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Keyboard className="w-3.5 h-3.5 text-slate-400" />
                            Phím mở khóa Offline:{' '}
                            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono">
                              {fam.secret_hotkey}
                            </code>
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                            Mã PIN: <strong className="text-emerald-700">Đã bảo vệ</strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => handleSwitchAndControl(fam)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                        isSelected
                          ? 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                          : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
                      }`}
                    >
                      <Laptop className="w-4 h-4" />
                      {isSelected ? 'Xem Máy Tính Gia Đình' : 'Chuyển Sang Điều Khiển'}
                    </button>

                    <button
                      onClick={() => openEditModal(fam)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="w-4 h-4" />
                      Sửa Tên / Mã PIN / Phím Tắt
                    </button>

                    {canManage && (
                      <button
                        onClick={() => void handleDeleteFamily(fam)}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Xóa Gia đình này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Assigned Managers Section */}
                <div className="p-6 bg-slate-50/60 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                      <Users className="w-4 h-4 text-brand-600" />
                      Các tài khoản được phép quản lý Gia đình này ({fam.members.length})
                    </div>

                    {canManage && (
                      <button
                        onClick={() => openAssignModal(fam)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 text-xs font-semibold shadow-sm"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Gán Thêm Tài Khoản Quản Lý
                      </button>
                    )}
                  </div>

                  {fam.members.length === 0 ? (
                    <div className="text-xs text-slate-500 italic">
                      Chưa có tài khoản cụ thể nào được gán (Admin hệ thống vẫn quản lý được).
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {fam.members.map((m) => (
                        <div
                          key={m.user_id}
                          className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {m.avatar_url ? (
                              <img
                                src={m.avatar_url}
                                alt={m.full_name || ''}
                                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold text-sm flex items-center justify-center shrink-0">
                                {(m.full_name || m.username || m.email || 'U').slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate flex items-center gap-1.5">
                                <span className="truncate">{m.full_name || m.username || m.email}</span>
                                {m.system_role === 'admin' && (
                                  <span className="px-1.5 py-0.2 text-[10px] font-bold uppercase rounded bg-amber-100 text-amber-800 shrink-0">
                                    Admin
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {m.email || m.username}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {canManage ? (
                              <select
                                value={m.role}
                                onChange={(e) =>
                                  void handleChangeMemberRole(fam, m, e.target.value as 'owner' | 'parent')
                                }
                                className={`text-xs font-semibold rounded-lg px-2 py-1 border outline-none ${
                                  m.role === 'owner'
                                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                <option value="owner">Chủ GĐ</option>
                                <option value="parent">Đồng quản lý</option>
                              </select>
                            ) : (
                              <span
                                className={`text-xs font-semibold rounded-lg px-2 py-1 ${
                                  m.role === 'owner'
                                    ? 'bg-indigo-50 text-indigo-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {m.role === 'owner' ? 'Chủ GĐ' : 'Đồng quản lý'}
                              </span>
                            )}

                            {canManage && (
                              <button
                                onClick={() => void handleRemoveMember(fam, m)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                title="Gỡ tài khoản khỏi Gia đình này"
                              >
                                <UserMinus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== MODAL 1: CREATE / EDIT FAMILY ==================== */}
      {familyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900">
                  {editingFamily ? `Cài đặt "${editingFamily.name}"` : 'Khởi Tạo Gia Đình Mới'}
                </h3>
              </div>
              <button
                onClick={() => setFamilyModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFamily} className="p-6 space-y-5">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Tên Gia Đình</label>
                <input
                  type="text"
                  required
                  value={famName}
                  onChange={(e) => setFamName(e.target.value)}
                  placeholder="Ví dụ: Gia đình anh Nam"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  {editingFamily ? 'Đổi Mã PIN Phụ Huynh Mới (để trống nếu giữ nguyên)' : 'Mã PIN Phụ Huynh (4 – 12 ký tự)'}
                </label>
                <input
                  type="password"
                  required={!editingFamily}
                  minLength={4}
                  maxLength={16}
                  value={famPin}
                  onChange={(e) => setFamPin(e.target.value)}
                  placeholder={editingFamily ? 'Nhập Mã PIN mới nếu muốn thay đổi...' : 'Ví dụ: 246810'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Dùng để cho phép cài phần mềm, mở khóa Offline khi mất mạng và chống gỡ Agent.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Tổ hợp phím bí mật mở khóa Offline dưới PC
                </label>
                <input
                  type="text"
                  required
                  value={famHotkey}
                  onChange={(e) => setFamHotkey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {HOTKEY_PRESETS.map((hk) => (
                    <button
                      key={hk}
                      type="button"
                      onClick={() => setFamHotkey(hk)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                        famHotkey === hk
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {hk}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin immediate multi-user assignment on Create */}
              {!editingFamily && isAdmin && allUsers.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Gán ngay các tài khoản được phép quản lý Gia đình này:
                  </label>
                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {allUsers.map((u) => {
                      const checked = createMemberIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center justify-between px-3.5 py-2.5 hover:bg-slate-50 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUserSelection(u.id, createMemberIds, setCreateMemberIds)}
                              className="rounded text-brand-600"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">{u.full_name}</div>
                              <div className="text-xs text-slate-500 truncate">{u.email || u.username}</div>
                            </div>
                          </div>
                          {u.role === 'admin' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-100 text-amber-800">
                              Admin
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFamilyModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={savingFamily}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {savingFamily && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingFamily ? 'Lưu Thay Đổi' : 'Tạo Gia Đình'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: ASSIGN ACCOUNTS TO FAMILY ==================== */}
      {assignTargetFamily && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Gán Tài Khoản Quản Lý Gia Đình</h3>
                  <p className="text-xs text-slate-500">{assignTargetFamily.name}</p>
                </div>
              </div>
              <button
                onClick={() => setAssignTargetFamily(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="p-6 space-y-5">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {errorMsg}
                </div>
              )}

              {/* Admin Multi-Select Users List */}
              {isAdmin && allUsers.length > 0 && (
                <div className="space-y-2.5">
                  <label className="block text-sm font-semibold text-slate-800">
                    Chọn một hoặc nhiều tài khoản trên hệ thống:
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Lọc nhanh theo tên, email, username..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {filteredUsersForAssign.map((u) => {
                      const alreadyIn = assignTargetFamily.members.some((m) => m.user_id === u.id);
                      const checked = alreadyIn || selectedUserIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center justify-between px-3.5 py-2.5 ${
                            alreadyIn ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              disabled={alreadyIn}
                              checked={checked}
                              onChange={() => toggleUserSelection(u.id, selectedUserIds, setSelectedUserIds)}
                              className="rounded text-brand-600"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">{u.full_name}</div>
                              <div className="text-xs text-slate-500 truncate">{u.email || u.username}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {alreadyIn && (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                                Đã gán
                              </span>
                            )}
                            {u.role === 'admin' && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-100 text-amber-800">
                                Admin
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  {isAdmin
                    ? 'Hoặc nhập trực tiếp Email / Username cần thêm:'
                    : 'Nhập Email (Google) hoặc Username của người đồng quản lý:'}
                </label>
                <input
                  type="text"
                  value={identifierInput}
                  onChange={(e) => setIdentifierInput(e.target.value)}
                  placeholder="Ví dụ: parent@gmail.com hoặc username..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Vai trò trong Gia đình
                </label>
                <select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as 'parent' | 'owner')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="parent">Đồng quản lý (Xem lịch sử & điều khiển tất cả PC trong gia đình)</option>
                  <option value="owner">Chủ gia đình (Toàn quyền điều khiển + thêm/gỡ thành viên)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTargetFamily(null)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={assigning || (selectedUserIds.length === 0 && !identifierInput.trim())}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {assigning && <Loader2 className="w-4 h-4 animate-spin" />}
                  Gán Vào Gia Đình
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
