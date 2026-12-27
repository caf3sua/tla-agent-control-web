import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Edit3,
  Globe,
  Lock,
  LockOpen,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { devicesApi } from '../api/client';
import type {
  AllowedTimeWindow,
  Device,
  DeviceUsageReport,
  SoftwareEventItem,
  TimeControlMode,
  WebHistoryItem,
} from '../types';
import {
  formatDateTime,
  formatDuration,
  formatMinutes,
  formatRelativeTime,
  getSoftwareEventBadge,
} from '../utils/format';

type TabKey = 'usage' | 'web' | 'software' | 'policy';

const WEEKDAYS: { key: string; label: string }[] = [
  { key: 'mon', label: 'Thứ 2' },
  { key: 'tue', label: 'Thứ 3' },
  { key: 'wed', label: 'Thứ 4' },
  { key: 'thu', label: 'Thứ 5' },
  { key: 'fri', label: 'Thứ 6' },
  { key: 'sat', label: 'Thứ 7' },
  { key: 'sun', label: 'Chủ nhật' },
];

export const DeviceDetailPage: React.FC = () => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();

  const [device, setDevice] = useState<Device | null>(null);
  const [tab, setTab] = useState<TabKey>('usage');
  const [loading, setLoading] = useState(true);

  // Usage tab state
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [usage, setUsage] = useState<DeviceUsageReport | null>(null);

  // Web history tab state
  const [webSearch, setWebSearch] = useState('');
  const [webBrowser, setWebBrowser] = useState('');
  const [incognitoOnly, setIncognitoOnly] = useState(false);
  const [webPage, setWebPage] = useState(1);
  const [webTotal, setWebTotal] = useState(0);
  const [webItems, setWebItems] = useState<WebHistoryItem[]>([]);

  // Software events tab state
  const [swEventType, setSwEventType] = useState('');
  const [swSearch, setSwSearch] = useState('');
  const [swPage, setSwPage] = useState(1);
  const [swTotal, setSwTotal] = useState(0);
  const [swItems, setSwItems] = useState<SoftwareEventItem[]>([]);

  // Time policy form state
  const [policyMode, setPolicyMode] = useState<TimeControlMode>('schedule');
  const [sessionLimitMinutes, setSessionLimitMinutes] = useState(45);
  const [voiceWarningEnabled, setVoiceWarningEnabled] = useState(true);
  const [dailyLimit, setDailyLimit] = useState(120);
  const [useCustomWeekdays, setUseCustomWeekdays] = useState(false);
  const [weekdayLimits, setWeekdayLimits] = useState<Record<string, number>>({});
  const [windows, setWindows] = useState<AllowedTimeWindow[]>([{ start: '07:00', end: '21:30' }]);
  const [warningMinutes, setWarningMinutes] = useState(5);
  const [policySavedMsg, setPolicySavedMsg] = useState('');

  const loadDevice = useCallback(async () => {
    if (!deviceId) return;
    try {
      const dev = await devicesApi.get(deviceId);
      setDevice(dev);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [deviceId, navigate]);

  useEffect(() => {
    void loadDevice();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadDevice();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [loadDevice]);

  // Sync policy editor once device loads initially
  useEffect(() => {
    if (!device) return;
    setPolicyMode(device.time_policy.mode || 'schedule');
    setSessionLimitMinutes(device.time_policy.session_limit_minutes || 45);
    setVoiceWarningEnabled(device.time_policy.voice_warning_enabled !== false);
    setDailyLimit(device.time_policy.daily_limit_minutes);
    const hasWd = Boolean(
      device.time_policy.weekday_limits && Object.keys(device.time_policy.weekday_limits).length > 0
    );
    setUseCustomWeekdays(hasWd);
    setWeekdayLimits(
      device.time_policy.weekday_limits || {
        mon: 120,
        tue: 120,
        wed: 120,
        thu: 120,
        fri: 120,
        sat: 180,
        sun: 180,
      }
    );
    setWindows(
      device.time_policy.allowed_windows.length > 0
        ? device.time_policy.allowed_windows
        : [{ start: '07:00', end: '21:30' }]
    );
    setWarningMinutes(device.time_policy.warning_minutes_before);
  }, [device?.id]);

  // Load usage report
  useEffect(() => {
    if (!deviceId || tab !== 'usage') return;
    void devicesApi.getUsage(deviceId, selectedMonth).then(setUsage);
  }, [deviceId, tab, selectedMonth, device?.today_active_seconds]);

  // Load web history
  const fetchWebHistory = useCallback(async () => {
    if (!deviceId) return;
    const res = await devicesApi.getWebHistory(deviceId, {
      search: webSearch || undefined,
      browser: webBrowser || undefined,
      incognito_only: incognitoOnly || undefined,
      page: webPage,
      limit: 30,
    });
    setWebItems(res.items);
    setWebTotal(res.total);
  }, [deviceId, webSearch, webBrowser, incognitoOnly, webPage]);

  useEffect(() => {
    if (tab === 'web') void fetchWebHistory();
  }, [tab, fetchWebHistory]);

  // Load software events
  const fetchSoftwareEvents = useCallback(async () => {
    if (!deviceId) return;
    const res = await devicesApi.getSoftwareEvents(deviceId, {
      event_type: swEventType || undefined,
      search: swSearch || undefined,
      page: swPage,
      limit: 30,
    });
    setSwItems(res.items);
    setSwTotal(res.total);
  }, [deviceId, swEventType, swSearch, swPage]);

  useEffect(() => {
    if (tab === 'software') void fetchSoftwareEvents();
  }, [tab, fetchSoftwareEvents]);

  if (loading || !device) {
    return <div className="p-12 text-center text-slate-500">Đang tải thông tin máy tính...</div>;
  }

  const handleRename = async () => {
    const newName = window.prompt('Nhập tên mới cho máy tính:', device.name);
    if (!newName || !newName.trim()) return;
    const updated = await devicesApi.rename(device.id, newName.trim());
    setDevice(updated);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Bạn có chắc muốn xóa máy tính "${device.name}" và toàn bộ lịch sử của máy này?`)) {
      return;
    }
    await devicesApi.remove(device.id);
    navigate('/');
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setPolicySavedMsg('');
    const updated = await devicesApi.updateTimePolicy(device.id, {
      mode: policyMode,
      session_limit_minutes: sessionLimitMinutes,
      voice_warning_enabled: voiceWarningEnabled,
      daily_limit_minutes: dailyLimit,
      weekday_limits: useCustomWeekdays ? weekdayLimits : {},
      allowed_windows: windows,
      warning_minutes_before: warningMinutes,
    });
    setDevice(updated);
    setPolicySavedMsg('Đã lưu thiết lập thời gian! PC của con sẽ áp dụng trong 3–5 giây tới.');
  };

  const handleStartSessionNow = async (minutes: number) => {
    setPolicySavedMsg('');
    const updated = await devicesApi.startSession(device.id, minutes, true);
    setDevice(updated);
    setPolicyMode('session');
    setSessionLimitMinutes(minutes);
    setPolicySavedMsg(`Đã cấp phiên sử dụng mới ${minutes} phút! PC của con sẽ mở khóa và đếm ngược ngay.`);
  };

  const maxDaySeconds = Math.max(3600, ...(usage?.days.map((d) => d.active_seconds) || [3600]));

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Danh sách máy tính
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-extrabold text-slate-900">{device.name}</h1>
            <button
              onClick={() => void handleRename()}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title="Đổi tên máy"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            {device.is_online ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                Online
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                Offline ({formatRelativeTime(device.last_seen_at)})
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500">
            Hostname: <strong>{device.hostname}</strong> • Hệ điều hành: {device.os_version} • Agent v
            {device.agent_version}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={async () => {
              const cur = device.controls.monitoring_enabled !== false;
              const updated = await devicesApi.updateControls(device.id, {
                monitoring_enabled: !cur,
              });
              setDevice(updated);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition ${
              device.controls.monitoring_enabled === false
                ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
            }`}
          >
            {device.controls.monitoring_enabled === false ? (
              <>
                <PlayCircle className="w-4 h-4" />
                Bật lại Giám sát
              </>
            ) : (
              <>
                <PauseCircle className="w-4 h-4" />
                Chuyển Inactive
              </>
            )}
          </button>

          <button
            disabled={device.controls.monitoring_enabled === false}
            onClick={async () => {
              const updated = await devicesApi.updateControls(device.id, {
                force_lock_screen: !device.controls.force_lock_screen,
              });
              setDevice(updated);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition disabled:opacity-40 ${
              device.controls.force_lock_screen
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {device.controls.force_lock_screen ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {device.controls.force_lock_screen ? 'Mở khóa màn hình' : 'Khóa màn hình'}
          </button>

          <button
            disabled={device.controls.monitoring_enabled === false}
            onClick={async () => {
              const updated = await devicesApi.updateControls(device.id, {
                network_blocked: !device.controls.network_blocked,
              });
              setDevice(updated);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition disabled:opacity-40 ${
              device.controls.network_blocked
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {device.controls.network_blocked ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {device.controls.network_blocked ? 'Bật lại mạng' : 'Ngắt mạng'}
          </button>

          <button
            onClick={() => void handleDelete()}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent"
            title="Xóa máy tính này"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { key: 'usage', label: 'Thống kê thời gian', icon: BarChart3 },
          { key: 'web', label: 'Lịch sử duyệt Web', icon: Globe },
          { key: 'software', label: 'Phần mềm & Bảo mật', icon: Package },
          { key: 'policy', label: 'Thiết lập Giờ dùng', icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key as TabKey)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: USAGE */}
      {tab === 'usage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Hôm nay đã sử dụng</div>
              <div className="text-2xl font-extrabold text-brand-700 mt-1">
                {formatDuration(device.today_active_seconds)}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Giới hạn hiệu lực hôm nay: {formatMinutes(device.effective_daily_limit_minutes)}
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-medium text-slate-500">Từ đầu tháng đến nay (MTD)</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {formatDuration(device.mtd_active_seconds)}
              </div>
              <div className="text-xs text-slate-400 mt-1">Hiển thị trực tiếp trên màn hình hết giờ</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <label className="text-xs font-medium text-slate-500">Xem thống kê theo tháng</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="mt-2 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900">
                Chi tiết thời gian dùng theo ngày ({selectedMonth})
              </h3>
              <span className="text-sm font-semibold text-brand-700">
                Tổng tháng: {formatDuration(usage?.month_active_seconds || 0)}
              </span>
            </div>

            {!usage || usage.days.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Chưa có dữ liệu sử dụng máy tính trong tháng {selectedMonth}.
              </div>
            ) : (
              <div className="space-y-3">
                {usage.days.map((d) => {
                  const pct = Math.min(100, Math.round((d.active_seconds / maxDaySeconds) * 100));
                  return (
                    <div key={d.date} className="flex items-center gap-4">
                      <div className="w-28 text-xs font-mono font-semibold text-slate-600 shrink-0">
                        {d.date}
                      </div>
                      <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-600 rounded-full"
                          style={{ width: `${Math.max(2, pct)}%` }}
                        />
                      </div>
                      <div className="w-24 text-right text-xs font-bold text-slate-800 shrink-0">
                        {formatDuration(d.active_seconds)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WEB HISTORY */}
      {tab === 'web' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={webSearch}
                onChange={(e) => {
                  setWebSearch(e.target.value);
                  setWebPage(1);
                }}
                placeholder="Tìm theo tên miền, tiêu đề trang, URL..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <select
              value={webBrowser}
              onChange={(e) => {
                setWebBrowser(e.target.value);
                setWebPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Tất cả nguồn</option>
              <option value="chrome">Google Chrome</option>
              <option value="edge">Microsoft Edge</option>
              <option value="coccoc">Cốc Cốc</option>
              <option value="brave">Brave</option>
              <option value="firefox">Firefox</option>
              <option value="dns">DNS Cache (Ẩn danh)</option>
            </select>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={incognitoOnly}
                onChange={(e) => {
                  setIncognitoOnly(e.target.checked);
                  setWebPage(1);
                }}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              Chỉ hiện DNS / Ẩn danh
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-5 py-3">Nguồn</th>
                  <th className="px-5 py-3">Tên miền</th>
                  <th className="px-5 py-3">Tiêu đề / Đường dẫn URL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {webItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                      Chưa có lịch sử duyệt web phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  webItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3 whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(item.visited_at)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-semibold uppercase ${
                            item.is_incognito_dns
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.browser}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-800 whitespace-nowrap">
                        {item.domain}
                      </td>
                      <td className="px-5 py-3 max-w-md">
                        <div className="font-medium text-slate-900 truncate">{item.title || item.domain}</div>
                        <a
                          href={item.url.startsWith('http') ? item.url : `https://${item.domain}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-brand-600 hover:underline truncate block"
                        >
                          {item.url}
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {webTotal > 30 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Tổng số: {webTotal} lượt truy cập</span>
              <div className="flex gap-2">
                <button
                  disabled={webPage <= 1}
                  onClick={() => setWebPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <button
                  disabled={webPage * 30 >= webTotal}
                  onClick={() => setWebPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SOFTWARE & SECURITY EVENTS */}
      {tab === 'software' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={swSearch}
                onChange={(e) => {
                  setSwSearch(e.target.value);
                  setSwPage(1);
                }}
                placeholder="Tìm phần mềm, nhà phát hành, ghi chú..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <select
              value={swEventType}
              onChange={(e) => {
                setSwEventType(e.target.value);
                setSwPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">Tất cả sự kiện</option>
              <option value="install_blocked">Chặn cài đặt phần mềm</option>
              <option value="install_approved">Phụ huynh cho phép cài</option>
              <option value="installed">Phần mềm mới cài đặt</option>
              <option value="uninstalled">Phần mềm bị gỡ bỏ</option>
              <option value="offline_unlock_success">Mở khóa Offline bằng PIN</option>
              <option value="offline_unlock_failed">Nhập sai PIN mở khóa</option>
              <option value="uninstall_attempt_blocked">Cố gỡ cài đặt Agent</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-5 py-3">Loại sự kiện</th>
                  <th className="px-5 py-3">Phần mềm / Đối tượng</th>
                  <th className="px-5 py-3">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {swItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                      Chưa ghi nhận sự kiện phần mềm hoặc bảo mật nào.
                    </td>
                  </tr>
                ) : (
                  swItems.map((ev) => {
                    const badge = getSoftwareEventBadge(ev.event_type);
                    return (
                      <tr key={ev.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 whitespace-nowrap text-xs text-slate-500">
                          {formatDateTime(ev.timestamp)}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="font-semibold text-slate-900">
                            {ev.software_name} {ev.version ? `(${ev.version})` : ''}
                          </div>
                          {ev.publisher && <div className="text-xs text-slate-500">{ev.publisher}</div>}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 max-w-md">
                          {ev.note && <div>{ev.note}</div>}
                          {ev.installer_path && (
                            <div className="font-mono text-[11px] text-slate-400 truncate">
                              {ev.installer_path}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {swTotal > 30 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Tổng số: {swTotal} sự kiện</span>
              <div className="flex gap-2">
                <button
                  disabled={swPage <= 1}
                  onClick={() => setSwPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <button
                  disabled={swPage * 30 >= swTotal}
                  onClick={() => setSwPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TIME POLICY */}
      {tab === 'policy' && (
        <form
          onSubmit={handleSavePolicy}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 max-w-3xl"
        >
          {policySavedMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
              {policySavedMsg}
            </div>
          )}

          {/* Mode Selector: Schedule vs Per-Session */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-slate-900">
              Chế độ kiểm soát thời gian
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPolicyMode('schedule')}
                className={`p-4 rounded-2xl border text-left transition ${
                  policyMode === 'schedule'
                    ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">Theo lịch ngày & khung giờ</div>
                <div className="text-xs text-slate-500 mt-1">
                  Giới hạn tổng số phút dùng mỗi ngày (tùy chỉnh theo thứ 2–CN) và khung giờ cho phép.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPolicyMode('session')}
                className={`p-4 rounded-2xl border text-left transition ${
                  policyMode === 'session'
                    ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-100'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">Theo từng phiên sử dụng</div>
                <div className="text-xs text-slate-500 mt-1">
                  Cấp thời gian cho mỗi phiên (30p, 45p, 60p...). Hết phiên sẽ tự động khóa màn hình.
                </div>
              </button>
            </div>
          </div>

          {/* Per-Session Panel */}
          {policyMode === 'session' && (
            <div className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Thời lượng mỗi phiên (Phút)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={sessionLimitMinutes}
                    onChange={(e) => setSessionLimitMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[30, 45, 60, 90, 120].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSessionLimitMinutes(m)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          sessionLimitMinutes === m
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {m}p
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleStartSessionNow(sessionLimitMinutes)}
                    className="w-full px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition"
                  >
                    Cấp Phiên Mới ({sessionLimitMinutes} phút) Ngay
                  </button>
                  <p className="text-[11.5px] text-slate-600">
                    Bấm nút này để bắt đầu đếm ngược lại từ đầu và tự mở khóa màn hình (nếu đang khóa).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Voice Warning Toggle */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-amber-950">
                Phát âm thanh cảnh báo bằng giọng nói (5 phút & 1 phút)
              </div>
              <div className="text-xs text-amber-800 mt-0.5">
                Khi còn 5 phút và còn 1 phút, máy tính sẽ phát câu nói tiếng Việt:{' '}
                <strong>"Còn 5 phút sẽ hết giờ"</strong> / <strong>"Còn 1 phút sẽ hết giờ"</strong>.
              </div>
            </div>
            <label className="inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={voiceWarningEnabled}
                onChange={(e) => setVoiceWarningEnabled(e.target.checked)}
                className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {policyMode === 'schedule' && (
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Giới hạn mặc định mỗi ngày (Phút)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Tương đương: <strong>{formatMinutes(dailyLimit)} / ngày</strong>
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Cảnh báo nhỏ trước khi hết giờ (Phút)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={warningMinutes}
                onChange={(e) => setWarningMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                Hiện thông báo đếm ngược ở góc phải màn hình (Mặc định: 5 phút)
              </p>
            </div>
          </div>

          {/* Per-weekday custom limits (Schedule mode) */}
          {policyMode === 'schedule' && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustomWeekdays}
                  onChange={(e) => setUseCustomWeekdays(e.target.checked)}
                  className="rounded text-brand-600"
                />
                Thiết lập số phút riêng cho từng thứ trong tuần (VD: Cuối tuần cho dùng nhiều hơn)
              </label>

              {useCustomWeekdays && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd.key} className="bg-white p-3 rounded-xl border border-slate-200">
                      <div className="text-xs font-semibold text-slate-600 mb-1">{wd.label}</div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={1440}
                          value={weekdayLimits[wd.key] ?? dailyLimit}
                          onChange={(e) =>
                            setWeekdayLimits((prev) => ({ ...prev, [wd.key]: Number(e.target.value) }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
                        />
                        <span className="text-xs text-slate-400">phút</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Allowed Windows (Schedule mode) */}
          {policyMode === 'schedule' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">Khung giờ cho phép sử dụng máy</h4>
                  <p className="text-xs text-slate-500">
                    Ngoài các khung giờ này máy sẽ tự động hiện màn hình khóa (VD: cấm thức khuya sau 21:30).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWindows((prev) => [...prev, { start: '14:00', end: '21:00' }])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm khung giờ
                </button>
              </div>

              <div className="space-y-2.5">
                {windows.map((w, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      type="time"
                      value={w.start}
                      onChange={(e) =>
                        setWindows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, start: e.target.value } : item))
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <span className="text-slate-400 text-sm">đến</span>
                    <input
                      type="time"
                      value={w.end}
                      onChange={(e) =>
                        setWindows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, end: e.target.value } : item))
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    {windows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setWindows((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
            >
              Lưu Thiết Lập Thời Gian
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
