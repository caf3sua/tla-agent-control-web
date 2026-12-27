import axios from 'axios';
import type {
  AdminOverview,
  AuthTokenResponse,
  Device,
  DeviceControls,
  DeviceUsageReport,
  Family,
  PaginatedResponse,
  PairingCode,
  SoftwareEventItem,
  TimePolicy,
  User,
  WebHistoryItem,
} from '../types';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

const TOKEN_STORAGE_KEY = 'tla_access_token';
const FAMILY_STORAGE_KEY = 'tla_selected_family_id';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getStoredFamilyId(): string | null {
  return localStorage.getItem(FAMILY_STORAGE_KEY);
}

export function setStoredFamilyId(familyId: string | null): void {
  if (familyId) {
    localStorage.setItem(FAMILY_STORAGE_KEY, familyId);
  } else {
    localStorage.removeItem(FAMILY_STORAGE_KEY);
  }
}

export const http = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const selectedFamilyId = getStoredFamilyId();
  if (selectedFamilyId) {
    config.headers['X-Family-Id'] = selectedFamilyId;
  }
  return config;
});

// ---------------- Auth ----------------
export const authApi = {
  login: async (username: string, password: string) => {
    const { data } = await http.post<AuthTokenResponse>('/auth/login', { username, password });
    return data;
  },
  register: async (payload: { username: string; password: string; full_name: string; email?: string }) => {
    const { data } = await http.post<AuthTokenResponse>('/auth/register', payload);
    return data;
  },
  googleLogin: async (id_token: string) => {
    const { data } = await http.post<AuthTokenResponse>('/auth/google', { id_token });
    return data;
  },
  me: async () => {
    const { data } = await http.get<User>('/auth/me');
    return data;
  },
};

// ---------------- Family ----------------
export const familyApi = {
  list: async () => {
    const { data } = await http.get<Family[]>('/families');
    return data;
  },
  getCurrent: async () => {
    const { data } = await http.get<Family | null>('/families/current');
    return data;
  },
  create: async (payload: {
    name: string;
    master_pin: string;
    secret_hotkey: string;
    member_user_ids?: string[];
  }) => {
    const { data } = await http.post<Family>('/families', payload);
    return data;
  },
  update: async (payload: { name?: string; master_pin?: string; secret_hotkey?: string }) => {
    const { data } = await http.put<Family>('/families/current', payload);
    return data;
  },
  updateById: async (
    familyId: string,
    payload: { name?: string; master_pin?: string; secret_hotkey?: string }
  ) => {
    const { data } = await http.put<Family>(`/families/${familyId}`, payload);
    return data;
  },
  remove: async (familyId: string) => {
    await http.delete(`/families/${familyId}`);
  },
  assignMembers: async (
    familyId: string,
    payload: { user_ids?: string[]; identifier?: string; role?: 'owner' | 'parent' }
  ) => {
    const { data } = await http.post<Family>(`/families/${familyId}/members`, payload);
    return data;
  },
  updateMemberRole: async (familyId: string, userId: string, role: 'owner' | 'parent') => {
    const { data } = await http.patch<Family>(`/families/${familyId}/members/${userId}`, { role });
    return data;
  },
  removeMember: async (familyId: string, userId: string) => {
    const { data } = await http.delete<Family>(`/families/${familyId}/members/${userId}`);
    return data;
  },
};

// ---------------- Devices ----------------
export const devicesApi = {
  list: async () => {
    const { data } = await http.get<Device[]>('/devices');
    return data;
  },
  get: async (deviceId: string) => {
    const { data } = await http.get<Device>(`/devices/${deviceId}`);
    return data;
  },
  rename: async (deviceId: string, name: string) => {
    const { data } = await http.patch<Device>(`/devices/${deviceId}`, { name });
    return data;
  },
  updateControls: async (deviceId: string, payload: Partial<DeviceControls>) => {
    const { data } = await http.patch<Device>(`/devices/${deviceId}/controls`, payload);
    return data;
  },
  updateTimePolicy: async (deviceId: string, payload: Partial<TimePolicy>) => {
    const { data } = await http.patch<Device>(`/devices/${deviceId}/time-policy`, payload);
    return data;
  },
  addBonusTime: async (deviceId: string, add_minutes: number, reset = false) => {
    const { data } = await http.post<Device>(`/devices/${deviceId}/bonus-time`, { add_minutes, reset });
    return data;
  },
  startSession: async (deviceId: string, duration_minutes: number, switch_to_session_mode = true) => {
    const { data } = await http.post<Device>(`/devices/${deviceId}/start-session`, {
      duration_minutes,
      switch_to_session_mode,
    });
    return data;
  },
  remove: async (deviceId: string) => {
    await http.delete(`/devices/${deviceId}`);
  },
  createPairingCode: async (expected_device_name: string) => {
    const { data } = await http.post<PairingCode>('/devices/pairing-code', { expected_device_name });
    return data;
  },
  listPairingCodes: async () => {
    const { data } = await http.get<PairingCode[]>('/devices/pairing-codes');
    return data;
  },
  getUsage: async (deviceId: string, month?: string) => {
    const { data } = await http.get<DeviceUsageReport>(`/devices/${deviceId}/usage`, {
      params: month ? { month } : undefined,
    });
    return data;
  },
  getWebHistory: async (
    deviceId: string,
    params: { search?: string; browser?: string; incognito_only?: boolean; page?: number; limit?: number }
  ) => {
    const { data } = await http.get<PaginatedResponse<WebHistoryItem>>(`/devices/${deviceId}/web-history`, {
      params,
    });
    return data;
  },
  getSoftwareEvents: async (
    deviceId: string,
    params: { event_type?: string; search?: string; page?: number; limit?: number }
  ) => {
    const { data } = await http.get<PaginatedResponse<SoftwareEventItem>>(
      `/devices/${deviceId}/software-events`,
      { params }
    );
    return data;
  },
};

// ---------------- Admin ----------------
export const adminApi = {
  getOverview: async () => {
    const { data } = await http.get<AdminOverview>('/admin/overview');
    return data;
  },
  listUsers: async () => {
    const { data } = await http.get<User[]>('/admin/users');
    return data;
  },
  createUser: async (payload: {
    username: string;
    password: string;
    full_name: string;
    email?: string;
    role: 'admin' | 'parent';
  }) => {
    const { data } = await http.post<User>('/admin/users', payload);
    return data;
  },
  updateUser: async (
    userId: string,
    payload: { full_name?: string; role?: 'admin' | 'parent'; is_active?: boolean; new_password?: string }
  ) => {
    const { data } = await http.patch<User>(`/admin/users/${userId}`, payload);
    return data;
  },
};
