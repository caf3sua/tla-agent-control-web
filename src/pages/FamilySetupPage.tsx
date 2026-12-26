import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Keyboard, KeyRound, Loader2, Shield } from 'lucide-react';
import { familyApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const HOTKEY_PRESETS = [
  'Ctrl+Alt+Shift+U',
  'Ctrl+Alt+Shift+P',
  'Ctrl+Shift+F12',
  'Ctrl+Alt+F10',
];

export const FamilySetupPage: React.FC = () => {
  const { family, refreshSession } = useAuth();
  const navigate = useNavigate();

  const isEdit = Boolean(family);
  const [name, setName] = useState(family?.name || 'Gia đình của tôi');
  const [masterPin, setMasterPin] = useState('');
  const [secretHotkey, setSecretHotkey] = useState(family?.secret_hotkey || 'Ctrl+Alt+Shift+U');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (family) {
      setName(family.name);
      setSecretHotkey(family.secret_hotkey);
    }
  }, [family]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      if (!isEdit) {
        await familyApi.create({
          name: name.trim(),
          master_pin: masterPin.trim(),
          secret_hotkey: secretHotkey.trim(),
        });
        await refreshSession();
        navigate('/');
      } else {
        await familyApi.update({
          name: name.trim(),
          master_pin: masterPin.trim() ? masterPin.trim() : undefined,
          secret_hotkey: secretHotkey.trim(),
        });
        await refreshSession();
        setMasterPin('');
        setMessage('Đã lưu cấu hình bảo mật và tự động đồng bộ xuống tất cả máy tính trong gia đình!');
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Không thể lưu thiết lập gia đình');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 bg-gradient-to-r from-brand-50/60 to-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {isEdit ? 'Cài Đặt Bảo Mật Gia Đình' : 'Khởi Tạo Gia Đình Của Bạn'}
              </h1>
              <p className="text-sm text-slate-500">
                Thiết lập Mã PIN Phụ huynh & Tổ hợp phím bí mật dùng dưới máy tính của con
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
          )}
          {message && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              {message}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Tên Gia Đình</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Gia đình anh Nam"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none text-sm"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-1">
                <KeyRound className="w-4 h-4 text-brand-600" />
                {isEdit ? 'Đổi Mã PIN Phụ Huynh Mới (Để trống nếu giữ nguyên)' : 'Mã PIN Phụ Huynh (4 – 12 ký tự)'}
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Mã PIN này được mã hóa lưu an toàn dưới PC để bố mẹ: <strong>(1)</strong> Cho phép cài phần mềm mới,{' '}
                <strong>(2)</strong> Mở khóa màn hình / bật lại mạng khi mất kết nối Internet, và{' '}
                <strong>(3)</strong> Chống trẻ tự gỡ cài đặt Agent.
              </p>
              <input
                type="password"
                required={!isEdit}
                minLength={4}
                maxLength={16}
                value={masterPin}
                onChange={(e) => setMasterPin(e.target.value)}
                placeholder={isEdit ? 'Nhập mã PIN mới nếu muốn thay đổi...' : 'Ví dụ: 246810'}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none text-sm"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-1">
                <Keyboard className="w-4 h-4 text-brand-600" />
                Tổ Hợp Phím Bí Mật Mở Menu Phụ Huynh Offline
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Trên màn hình khóa hết giờ của trẻ sẽ <strong>ẩn hoàn toàn nút mở khóa</strong>. Chỉ khi bố mẹ bấm tổ hợp phím này thì hộp thoại nhập Mã PIN mới xuất hiện.
              </p>
              <input
                type="text"
                required
                value={secretHotkey}
                onChange={(e) => setSecretHotkey(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              />
              <div className="flex flex-wrap gap-2 mt-2">
                {HOTKEY_PRESETS.map((hk) => (
                  <button
                    key={hk}
                    type="button"
                    onClick={() => setSecretHotkey(hk)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition ${
                      secretHotkey === hk
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {hk}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            {isEdit && (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Quay lại Dashboard
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? 'Lưu & Đồng Bộ Xuống PC' : 'Hoàn Tất Khởi Tạo Gia Đình'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
