import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  Clock,
  Globe,
  Infinity as InfinityIcon,
  Laptop,
  Lock,
  LockOpen,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { devicesApi } from '../api/client';
import { PairingModal } from '../components/PairingModal';
import { useAuth } from '../context/AuthContext';
import type { Device, DeviceControls, SoftwareInstallPolicy } from '../types';
import { formatDuration, formatMinutes, formatRelativeTime } from '../utils/format';

interface SwitchProps {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}

const ToggleSwitch: React.FC<SwitchProps> = ({ checked, disabled, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed ${
      checked ? 'bg-brand-600' : 'bg-slate-300'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const DashboardPage: React.FC = () => {
  const { family } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);
  const [showPairing, setShowPairing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'online' | 'offline' | 'inactive' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadDevices = useCallback(async () => {
    if (!family?.id) return;
    try {
      const list = await devicesApi.list();
      setDevices(list);
    } catch {
      // ignore transient network error during background refresh
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    setLoading(true);
    void loadDevices();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadDevices();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [loadDevices]);

  if (!family) {
    return <Navigate to="/families" replace />;
  }

  const patchControls = async (dev: Device, patch: Partial<DeviceControls>) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.updateControls(dev.id, patch);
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

  const handleStartSession = async (dev: Device, durationMinutes: number) => {
    setBusyDeviceId(dev.id);
    try {
      const updated = await devicesApi.startSession(dev.id, durationMinutes, true);
      setDevices((prev) => prev.map((d) => (d.id === dev.id ? updated : d)));
    } finally {
      setBusyDeviceId(null);
    }
  };

  const getSessionStatus = (dev: Device) => {
    const isSessionMode = dev.time_policy.mode === 'session';
    const limitMin = dev.time_policy.session_limit_minutes || 60;
    const limitSec = limitMin * 60;
    if (!dev.time_policy.session_started_at) {
      return { isSessionMode, limitMin, elapsedSec: 0, remainingSec: 0, expired: true, started: false };
    }
    const elapsedSec = Math.max(
      0,
      Math.floor((Date.now() - new Date(dev.time_policy.session_started_at).getTime()) / 1000)
    );
    const remainingSec = Math.max(0, limitSec - elapsedSec);
    return {
      isSessionMode,
      limitMin,
      elapsedSec,
      remainingSec,
      expired: remainingSec <= 0,
      started: true,
    };
  };

  const activeMonitoringCount = devices.filter((d) => d.controls.monitoring_enabled !== false).length;
  const inactiveCount = devices.length - activeMonitoringCount;
  const onlineCount = devices.filter((d) => d.is_online).length;
  const lockedCount = devices.filter(
    (d) =>
      d.controls.monitoring_enabled !== false &&
      (d.controls.force_lock_screen || d.reported_state.is_screen_locked)
  ).length;
  const netBlockedCount = devices.filter(
    (d) => d.controls.monitoring_enabled !== false && d.controls.network_blocked
  ).length;

  const filteredDevices = devices.filter((dev) => {
    const monitoringEnabled = dev.controls.monitoring_enabled !== false;
    const isLocked =
      monitoringEnabled && (dev.controls.force_lock_screen || dev.reported_state.is_screen_locked);

    if (filter === 'online' && !dev.is_online) return false;
    if (filter === 'offline' && dev.is_online) return false;
    if (filter === 'inactive' && monitoringEnabled) return false;
    if (filter === 'locked' && !isLocked) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        dev.name.toLowerCase().includes(q) ||
        dev.hostname.toLowerCase().includes(q) ||
        dev.os_version.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Bảng Điều Khiển Máy Tính
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý tập trung toàn bộ thiết bị thuộc gia đình{' '}
            <strong className="text-slate-700">{family.name}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => void loadDevices()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50 text-sm font-medium shadow-sm transition"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
          <button
            onClick={() => setShowPairing(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Thêm Máy Tính (PC)
          </button>
        </div>
      </div>

      {/* Quick Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Tổng máy giám sát</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{devices.length}</span>
              {inactiveCount > 0 && (
                <span className="text-xs font-semibold text-amber-600">({inactiveCount} Inactive)</span>
              )}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Đang trực tuyến</div>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1">{onlineCount}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wifi className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Đang khóa màn hình</div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1">{lockedCount}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Đang ngắt mạng</div>
            <div className="text-2xl font-extrabold text-rose-600 mt-1">{netBlockedCount}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <WifiOff className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      {devices.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { key: 'all', label: `Tất cả (${devices.length})` },
                { key: 'online', label: `Online (${onlineCount})` },
                { key: 'offline', label: `Offline (${devices.length - onlineCount})` },
                { key: 'inactive', label: `Inactive (${inactiveCount})` },
                { key: 'locked', label: `Đang khóa (${lockedCount})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilter(pill.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  filter === pill.key
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên máy, hostname..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs outline-none focus:ring-2 focus:ring-brand-500 transition"
            />
          </div>
        </div>
      )}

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
      ) : filteredDevices.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80 text-sm text-slate-500">
          Không tìm thấy máy tính nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filteredDevices.map((dev) => {
            const monitoringEnabled = dev.controls.monitoring_enabled !== false;
            const webHistoryEnabled = dev.controls.web_history_enabled !== false;
            const timeLimitEnabled = dev.controls.time_limit_enabled !== false;

            const limitSec = dev.effective_daily_limit_minutes * 60;
            const percent =
              timeLimitEnabled && limitSec > 0
                ? Math.min(100, Math.round((dev.today_active_seconds / limitSec) * 100))
                : 0;
            const isBusy = busyDeviceId === dev.id;
            const isLocked =
              monitoringEnabled &&
              (dev.controls.force_lock_screen || dev.reported_state.is_screen_locked);

            return (
              <div
                key={dev.id}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col justify-between transition ${
                  monitoringEnabled ? 'border-slate-200' : 'border-amber-300 bg-slate-50/40'
                }`}
              >
                <div className="p-6 space-y-5">
                  {/* Top Info + Master Active/Inactive Switch */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          !monitoringEnabled
                            ? 'bg-amber-50 text-amber-600'
                            : dev.is_online
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Laptop className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to={`/devices/${dev.id}`}
                            className="font-bold text-lg text-slate-900 hover:text-brand-600 transition truncate"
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
                          {!monitoringEnabled && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {dev.hostname} • {dev.os_version} • Cập nhật: {formatRelativeTime(dev.last_seen_at)}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/devices/${dev.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg shrink-0"
                    >
                      Chi tiết & Lịch sử
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* Master Monitoring Mode Bar (Active vs Inactive) */}
                  <div
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                      monitoringEnabled
                        ? 'bg-emerald-50/60 border-emerald-200/80'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {monitoringEnabled ? (
                        <PlayCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <PauseCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div
                          className={`text-xs font-bold ${
                            monitoringEnabled ? 'text-emerald-900' : 'text-amber-900'
                          }`}
                        >
                          {monitoringEnabled
                            ? 'Chế độ Giám sát: ĐANG HOẠT ĐỘNG (Active)'
                            : 'Chế độ Giám sát: TẠM DỪNG (Inactive)'}
                        </div>
                        <div
                          className={`text-[11.5px] leading-snug mt-0.5 ${
                            monitoringEnabled ? 'text-emerald-700' : 'text-amber-800'
                          }`}
                        >
                          {monitoringEnabled
                            ? 'Agent đang giám sát và thực thi các quy tắc bên dưới.'
                            : 'Đã dừng mọi giám sát, đếm giờ, thu thập dữ liệu, khóa màn hình và ngắt mạng.'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void patchControls(dev, { monitoring_enabled: !monitoringEnabled })}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition shadow-sm ${
                        monitoringEnabled
                          ? 'bg-white text-amber-700 border border-amber-300 hover:bg-amber-50'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {monitoringEnabled ? 'Chuyển Inactive' : 'Bật Giám Sát'}
                    </button>
                  </div>

                  {/* Body Controls (Dimmed when Inactive) */}
                  <div className={`space-y-4 transition ${!monitoringEnabled ? 'opacity-50 pointer-events-none select-none' : ''}`}>
                    {/* Usage Today / Session & MTD */}
                    {(() => {
                      const sess = getSessionStatus(dev);
                      if (timeLimitEnabled && sess.isSessionMode) {
                        const sessPct =
                          sess.limitMin > 0
                            ? Math.min(100, Math.round((sess.elapsedSec / (sess.limitMin * 60)) * 100))
                            : 100;
                        return (
                          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-1.5 font-semibold text-indigo-900">
                                <Clock className="w-4 h-4 text-indigo-600" />
                                Phiên sử dụng ({formatMinutes(sess.limitMin)}):
                              </span>
                              <span className="font-bold text-indigo-950">
                                {sess.expired ? (
                                  <span className="text-rose-600">Đã hết phiên</span>
                                ) : (
                                  <>Còn {formatDuration(sess.remainingSec)}</>
                                )}
                              </span>
                            </div>

                            <div className="w-full h-2.5 rounded-full bg-indigo-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  sess.expired
                                    ? 'bg-rose-500'
                                    : sess.remainingSec <= 300
                                    ? 'bg-amber-500'
                                    : 'bg-indigo-600'
                                }`}
                                style={{ width: `${sess.started ? sessPct : 100}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5 flex-wrap gap-2">
                              <span>
                                Hôm nay: <strong className="text-slate-800">{formatDuration(dev.today_active_seconds)}</strong>
                              </span>
                              <span>
                                Đầu tháng đến nay:{' '}
                                <strong className="text-slate-800">{formatDuration(dev.mtd_active_seconds)}</strong>
                              </span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 font-medium text-slate-600">
                              <Clock className="w-4 h-4 text-brand-600" />
                              Hôm nay đã dùng:
                            </span>
                            <span className="font-bold text-slate-900 flex items-center gap-1">
                              {formatDuration(dev.today_active_seconds)}{' '}
                              <span className="text-slate-400 font-normal">
                                /{' '}
                                {timeLimitEnabled ? (
                                  formatMinutes(dev.effective_daily_limit_minutes)
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                                    <InfinityIcon className="w-3.5 h-3.5" />
                                    Không giới hạn
                                  </span>
                                )}
                              </span>
                            </span>
                          </div>

                          {timeLimitEnabled && (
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
                          )}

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
                      );
                    })()}

                    {/* Configuration Switches: Web Data Collection & Time Limit Enforcement */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Cấu hình giám sát & điều khiển
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* Toggle 1: On/Off Web History */}
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <Globe className={`w-4 h-4 shrink-0 ${webHistoryEnabled ? 'text-brand-600' : 'text-slate-400'}`} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800 truncate">Thu thập dữ liệu Web</div>
                              <div className="text-[11px] text-slate-500">
                                {webHistoryEnabled ? 'Đang bật thu thập' : 'Đã tắt thu thập'}
                              </div>
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={webHistoryEnabled}
                            disabled={isBusy || !monitoringEnabled}
                            onChange={() => void patchControls(dev, { web_history_enabled: !webHistoryEnabled })}
                          />
                        </div>

                        {/* Toggle 2: On/Off Time Limit */}
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <Clock className={`w-4 h-4 shrink-0 ${timeLimitEnabled ? 'text-brand-600' : 'text-slate-400'}`} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800 truncate">Thiết lập giờ dùng</div>
                              <div className="text-[11px] text-slate-500">
                                {timeLimitEnabled ? 'Giới hạn theo lịch' : 'Dùng thoải mái'}
                              </div>
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={timeLimitEnabled}
                            disabled={isBusy || !monitoringEnabled}
                            onChange={() => void patchControls(dev, { time_limit_enabled: !timeLimitEnabled })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Instant Action Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        disabled={isBusy || !monitoringEnabled}
                        onClick={() =>
                          void patchControls(dev, { force_lock_screen: !dev.controls.force_lock_screen })
                        }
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
                        disabled={isBusy || !monitoringEnabled}
                        onClick={() =>
                          void patchControls(dev, { network_blocked: !dev.controls.network_blocked })
                        }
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

                    {/* Quick Session Grant / Bonus Time & Software Install Policy */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-medium text-slate-500 mr-0.5">Cấp phiên mới:</span>
                        {[30, 45, 60].map((m) => (
                          <button
                            key={m}
                            disabled={isBusy || !monitoringEnabled}
                            onClick={() => void handleStartSession(dev, m)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition"
                            title={`Mở ngay 1 phiên sử dụng ${m} phút`}
                          >
                            {m}p
                          </button>
                        ))}
                        <span className="text-slate-300 mx-0.5">|</span>
                        <button
                          disabled={isBusy || !monitoringEnabled || !timeLimitEnabled}
                          onClick={() => void handleBonus(dev, 15)}
                          className="px-2 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-40"
                          title="Cộng thêm 15 phút vào lịch ngày hôm nay"
                        >
                          +15p
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                        <select
                          disabled={isBusy || !monitoringEnabled}
                          value={dev.controls.software_install_policy}
                          onChange={(e) =>
                            void patchControls(dev, {
                              software_install_policy: e.target.value as SoftwareInstallPolicy,
                            })
                          }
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
