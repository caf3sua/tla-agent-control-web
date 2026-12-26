import React, { useEffect, useState } from 'react';
import { Check, Copy, Laptop, Loader2, X } from 'lucide-react';
import { API_BASE_URL, devicesApi } from '../api/client';
import type { PairingCode } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onPaired?: () => void;
}

export const PairingModal: React.FC<Props> = ({ open, onClose }) => {
  const [deviceName, setDeviceName] = useState('PC Phòng Học');
  const [pairing, setPairing] = useState<PairingCode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!open) {
      setPairing(null);
      setError('');
    }
  }, [open]);

  useEffect(() => {
    if (!pairing) return;
    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((new Date(pairing.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [pairing]);

  if (!open) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await devicesApi.createPairingCode(deviceName.trim());
      setPairing(res);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Không thể tạo mã ghép nối');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string, type: 'code' | 'url') => {
    await navigator.clipboard.writeText(text);
    if (type === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Laptop className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900">Thêm Máy Tính Mới</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!pairing ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên gợi nhớ cho máy tính của con
                </label>
                <input
                  type="text"
                  required
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="Ví dụ: PC Phòng Học, Laptop Bé Minh..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none text-sm"
                />
              </div>

              {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Lấy Mã Ghép Nối
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="text-center bg-slate-50 border border-slate-200 rounded-2xl p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1">
                  Mã ghép nối cho "{pairing.expected_device_name}"
                </div>
                <div className="flex items-center justify-center gap-3 my-2">
                  <span className="text-4xl font-mono font-extrabold tracking-[0.25em] text-brand-700">
                    {pairing.code}
                  </span>
                  <button
                    onClick={() => copyText(pairing.code, 'code')}
                    className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                    title="Sao chép mã"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="text-xs text-amber-700 font-medium">
                  Hiệu lực còn: {mins}:{secs.toString().padStart(2, '0')}
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 bg-brand-50/50 border border-brand-100 rounded-xl p-4">
                <div className="font-semibold text-slate-800">Hướng dẫn cài trên PC của con:</div>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Chạy file cài đặt <strong>TlaAgentSetup.exe</strong> với quyền Administrator.</li>
                  <li>
                    Nhập Server URL:{' '}
                    <button
                      type="button"
                      onClick={() => copyText(API_BASE_URL, 'url')}
                      className="inline-flex items-center gap-1 font-mono text-brand-700 underline"
                    >
                      {API_BASE_URL}
                      {copiedUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </li>
                  <li>Nhập mã <strong>{pairing.code}</strong> ở trên. Sau khi ghép nối xong, Agent sẽ tự chuyển sang chế độ ẩn hoàn toàn.</li>
                </ol>
              </div>

              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Đã hiểu & Đóng
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
