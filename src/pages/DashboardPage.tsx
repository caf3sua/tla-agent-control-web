import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  Clock,
  Laptop,
  Lock,
  LockOpen,
  Plus,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { devicesApi } from '../api/client';
import { PairingModal } from '../components/PairingModal';
import { useAuth } from '../context/AuthContext';
import type { Device, SoftwareInstallPolicy } from '../types';
import { formatDuration, formatMinutes, formatRelativeTime } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const { user, family } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);
  const [showPairing, setShowPairing] = useState(false);

  const loadDevices = useCallback(async () => {
    if (!family) return;
    try {
      const list = await devicesApi.list();
      setDevices(list);
    } catch {
      // ignore transient network error during background refresh
    } finally {
      setLoading(false);
    }
  }, [family]);

  useEffect(() => {
    void loadDevices();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadDevices();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [loadDevices]);

  if (!user?.has_family || !family) {
    return <Navigate to="/family-settings" replace />;
  }

  const toggleLock = async (dev: Device) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.updateControls(dev.id, {
        force_lock_screen: !dev.controls.force_lock_screen,
      });
      setDevices((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
    } finally {
      setBusyDeviceId(null);
    }
  };

  const toggleNetwork = async (dev: Device) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.updateControls(dev.id, {
        network_blocked: !dev.controls.network_blocked,
      });
      setDevices((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
    } finally {
      setBusyDeviceId(null);
    }
  };

  const changeInstallPolicy = async (dev: Device, policy: SoftwareInstallPolicy) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.updateControls(dev.id, {
        software_install_policy: policy,
      });
      setDevices((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
    } finally {
      setBusyDeviceId(null);
    }
  };

  const handleBonus = async (dev: Device, minutes: number, reset = false) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.addBonusTime(dev.id, minutes, reset);
      setDevices((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
    } finally {
      setBusyDeviceId(null);
    }
  };

  const onlineCount = devices.filter((d) => d.is_online).length;
  const lockedCount = devices.filter(
    (d) => d.controls.force_lock_screen || d.reported_state.is_screen_locked
  ).length;
  const netBlockedCount = devices.filter((d) => d.controls.network_blocked).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Bảng Điều Khiển Máy Tính</h1>
          <p className="text-sm text-slate-500">
            Tự động đồng bộ mỗi 5 giây • Phím mở khóa Offline:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-800 font-mono text-xs">
              {family.secret_hotkey}
            </code>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => void loadDevices()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
          <button
            onClick={() => setShowPairing(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Thêm Máy Tính (PC)
          </button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Tổng máy giám sát</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{devices.length}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đang trực tuyến</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{onlineCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đang khóa màn hình</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{lockedCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đang ngắt mạng</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{netBlockedCount}</div>
        </div>
      </div>

      {/* Devices Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-500">
          Đang tải danh sách máy tính...
        </div>
      ) : devices.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <Laptop className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Chưa có máy tính nào được kết nối</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
              Bấm nút <strong>Thêm Máy Tính (PC)</strong> để lấy mã Pairing Code 6 ký tự và nhập vào bộ cài{' '}
              <code>TlaAgentSetup.exe</code> trên máy tính của con.
            </p>
          </div>
          <button
            onClick={() => setShowPairing(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Lấy Mã Ghép Nối Đầu Tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {devices.map((dev) => {
            const limitSec = dev.effective_daily_limit_minutes * 60;
            const percent =
              limitSec > 0 ? Math.min(100, Math.round((dev.today_active_seconds / limitSec) * 100)) : 0;
            const isBusy = busyDeviceId === dev.id;
            const isLocked = dev.controls.force_lock_screen || dev.reported_state.is_screen_locked;

            return (
              <div
                key={dev.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div className="p-6 space-y-5">
                  {/* Top Info */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                          dev.is_online ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Laptop className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/devices/${dev.id}`}
                            className="font-bold text-lg text-slate-900 hover:text-brand-600 transition"
                          >
                            {dev.name}
                          </Link>
                          {dev.is_online ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              Online
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                              Offline
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {dev.hostname} • {dev.os_version} • Cập nhật: {formatRelativeTime(dev.last_seen_at)}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/devices/${dev.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg"
                    >
                      Chi tiết & Lịch sử
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* Usage Today & MTD */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 font-medium text-slate-600">
                        <Clock className="w-4 h-4 text-brand-600" />
                        Hôm nay đã dùng:
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatDuration(dev.today_active_seconds)}{' '}
                        <span className="text-slate-400 font-normal">
                          / {formatMinutes(dev.effective_daily_limit_minutes)}
                        </span>
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          percent >= 95
                            ? 'bg-red-500'
                            : percent >= 75
                            ? 'bg-amber-500'
                            : 'bg-brand-600'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5" />
                        Từ đầu tháng đến nay:{' '}
                        <strong className="text-slate-800">{formatDuration(dev.mtd_active_seconds)}</strong>
                      </span>
                      {isLocked && (
                        <span className="text-amber-700 font-semibold">
                          Màn hình đang khóa ({dev.reported_state.lock_reason || 'Phụ huynh khóa'})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Instant Action Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      disabled={isBusy}
                      onClick={() => void toggleLock(dev)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold border transition ${
                        dev.controls.force_lock_screen
                          ? 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {dev.controls.force_lock_screen ? (
                        <>
                          <LockOpen className="w-4 h-4" />
                          Mở Khóa Màn Hình
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Khóa Màn Hình Ngay
                        </>
                      )}
                    </button>

                    <button
                      disabled={isBusy}
                      onClick={() => void toggleNetwork(dev)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold border transition ${
                        dev.controls.network_blocked
                          ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {dev.controls.network_blocked ? (
                        <>
                          <Wifi className="w-4 h-4" />
                          Bật Lại Mạng
                        </>
                      ) : (
                        <>
                          <WifiOff className="w-4 h-4" />
                          Ngắt Kết Nối Mạng
                        </>
                      )}
                    </button>
                  </div>

                  {/* Bonus Time & Software Install Policy */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-500 mr-1">Thưởng giờ hôm nay:</span>
                      <button
                        disabled={isBusy}
                        onClick={() => void handleBonus(dev, 15)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      >
                        +15p
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => void handleBonus(dev, 30)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      >
                        +30p
                      </button>
                      {dev.time_policy.bonus_minutes_today !== 0 && (
                        <button
                          disabled={isBusy}
                          onClick={() => void handleBonus(dev, 0, true)}
                          className="px-2 py-1 rounded-lg text-xs text-slate-500 hover:bg-slate-100"
                        >
                          Reset ({dev.time_policy.bonus_minutes_today > 0 ? '+' : ''}
                          {dev.time_policy.bonus_minutes_today}p)
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                      <select
                        disabled={isBusy}
                        value={dev.controls.software_install_policy}
                        onChange={(e) => void changeInstallPolicy(dev, e.target.value as SoftwareInstallPolicy)}
                        className="text-xs font-medium rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="require_password">Cài PM: Đòi Mã PIN</option>
                        <option value="block_all">Cài PM: Cấm toàn bộ</option>
                        <option value="allow">Cài PM: Cho phép</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PairingModal
        open={showPairing}
        onClose={() => {
          setShowPairing(false);
          void loadDevices();
        }}
      />
    </div>
  );
};
