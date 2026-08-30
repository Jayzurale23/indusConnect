const API_BASE = '/api/v1';

export function getAuthToken(): string | null {
  return localStorage.getItem('dairypulse_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('dairypulse_token', token);
}

export function clearAuthToken() {
  localStorage.removeItem('dairypulse_token');
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (e) {
    data = { success: false, detail: text || `HTTP ${response.status} ${response.statusText}`, error: { message: text || `HTTP ${response.status}` } };
  }

  if (!response.ok && !data.success && (data.detail || data.error?.message)) {
    throw new Error(data.detail || data.error?.message || `HTTP error ${response.status}`);
  }
  return data;
}
