export type UserRole = 'admin' | 'parent';
export type SoftwareInstallPolicy = 'allow' | 'require_password' | 'block_all';

export interface User {
  id: string;
  username?: string | null;
  email?: string | null;
  full_name: string;
  avatar_url?: string | null;
  role: UserRole;
  auth_providers: string[];
  is_active: boolean;
  has_family: boolean;
  family_id?: string | null;
  managed_family_count?: number;
  created_at?: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface FamilyMember {
  user_id: string;
  role: 'owner' | 'parent';
  username?: string | null;
  email?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  system_role?: string | null;
}

export interface Family {
  id: string;
  name: string;
  owner_id: string;
  has_master_pin: boolean;
  secret_hotkey: string;
  security_version: number;
  device_count: number;
  members: FamilyMember[];
  created_at?: string;
}

export interface AllowedTimeWindow {
  start: string;
  end: string;
}

export interface DeviceControls {
  monitoring_enabled: boolean;
  web_history_enabled: boolean;
  time_limit_enabled: boolean;
  force_lock_screen: boolean;
  network_blocked: boolean;
  software_install_policy: SoftwareInstallPolicy;
}

export type TimeControlMode = 'schedule' | 'session';

export interface TimePolicy {
  mode?: TimeControlMode;
  daily_limit_minutes: number;
  weekday_limits?: Record<string, number> | null;
  allowed_windows: AllowedTimeWindow[];
  warning_minutes_before: number;
  voice_warning_enabled?: boolean;
  session_limit_minutes?: number;
  session_started_at?: string | null;
  session_id?: string | null;
  bonus_minutes_date?: string | null;
  bonus_minutes_today: number;
  timezone_offset_minutes: number;
}

export interface ReportedState {
  is_monitoring_active?: boolean;
  is_screen_locked: boolean;
  lock_reason?: string | null;
  is_network_blocked: boolean;
  active_seconds_today: number;
  active_seconds_mtd: number;
  applied_policy_version: number;
  current_user?: string | null;
}

export interface Device {
  id: string;
  family_id: string;
  name: string;
  hostname: string;
  os_version: string;
  agent_version: string;
  is_online: boolean;
  last_seen_at?: string | null;
  policy_version: number;
  controls: DeviceControls;
  time_policy: TimePolicy;
  reported_state: ReportedState;
  today_active_seconds: number;
  mtd_active_seconds: number;
  effective_daily_limit_minutes: number;
  created_at?: string;
}

export interface PairingCode {
  code: string;
  expected_device_name: string;
  expires_at: string;
  used: boolean;
  device_id?: string | null;
}

export interface DailyUsageDay {
  date: string;
  active_seconds: number;
  idle_seconds: number;
  updated_at?: string;
}

export interface DeviceUsageReport {
  device_id: string;
  month: string;
  today_date: string;
  today_active_seconds: number;
  month_active_seconds: number;
  days: DailyUsageDay[];
}

export interface WebHistoryItem {
  id: string;
  visited_at: string;
  browser: string;
  url: string;
  domain: string;
  title: string;
  is_incognito_dns: boolean;
}

export interface SoftwareEventItem {
  id: string;
  timestamp: string;
  event_type:
    | 'installed'
    | 'uninstalled'
    | 'install_blocked'
    | 'install_approved'
    | 'offline_unlock_success'
    | 'offline_unlock_failed'
    | 'uninstall_attempt_blocked';
  software_name: string;
  version: string;
  publisher: string;
  installer_path: string;
  note: string;
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  limit: number;
  items: T[];
}

export interface AdminOverview {
  total_users: number;
  total_families: number;
  total_devices: number;
  online_devices: number;
}
