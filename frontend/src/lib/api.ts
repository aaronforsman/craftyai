import type { Memory, Message, Project, User } from './types';

const BASE = (import.meta.env.VITE_API_BASE as string) ?? '/api';

const ACCESS_KEY = 'craftyai.access';
const REFRESH_KEY = 'craftyai.refresh';
const USER_KEY = 'craftyai.user';

export interface AuthBundle {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const tokenStore = {
  getAccess(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  getRefresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  getUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },
  set(bundle: AuthBundle) {
    localStorage.setItem(ACCESS_KEY, bundle.accessToken);
    localStorage.setItem(REFRESH_KEY, bundle.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(bundle.user));
  },
  setTokens(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  if (refreshing) return refreshing;
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return false;
  refreshing = (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        tokenStore.clear();
        return false;
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string };
      tokenStore.setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = tokenStore.getAccess();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...init, headers });

  if (res.status === 401 && retry) {
    const refreshed = await refreshTokens();
    if (refreshed) return request<T>(path, init, false);
  }

  let body: any = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    throw new ApiError(res.status, body?.message ?? body?.error ?? res.statusText, body?.error);
  }
  return body as T;
}

export const api = {
  async signup(input: { username: string; displayName: string; pin: string }): Promise<AuthBundle> {
    const data = await request<AuthBundle>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    tokenStore.set(data);
    return data;
  },
  async login(input: { username: string; pin: string }): Promise<AuthBundle> {
    const data = await request<AuthBundle>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    tokenStore.set(data);
    return data;
  },
  async logout(): Promise<void> {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      tokenStore.clear();
    }
  },
  async me(): Promise<{ user: User }> {
    return request('/me');
  },
  async memory(): Promise<{ memory: Memory }> {
    return request('/me/memory');
  },
  async listProjects(): Promise<{ projects: Project[] }> {
    return request('/projects');
  },
  async createProject(input?: { title?: string; emoji?: string }): Promise<{ project: Project }> {
    return request('/projects', {
      method: 'POST',
      body: JSON.stringify(input ?? {}),
    });
  },
  async getProject(id: string): Promise<{ project: Project }> {
    return request(`/projects/${id}`);
  },
  async patchProject(
    id: string,
    patch: Partial<{
      status: string;
      currentState: string;
      currentStepIndex: number;
      title: string;
    }>,
  ): Promise<{ project: Project }> {
    return request(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
  async deleteProject(id: string): Promise<void> {
    return request(`/projects/${id}`, { method: 'DELETE' });
  },
  async getHistory(projectId: string): Promise<{ project: Project; history: Message[] }> {
    return request(`/chat/${projectId}/history`);
  },
};

export const apiBase = BASE;
