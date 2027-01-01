import type { CreateCharacterInput } from './engine';
import type { GameState } from './types';

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || '';
const TOKEN_KEY = 'mafia_life_auth_token_v1';

export interface AuthUser {
  id: string;
  email: string;
}

export interface OnlineGame {
  id: string;
  state: GameState;
  revision: number;
}

export interface ActionResponse<TOutcome = Record<string, unknown>> {
  id: string;
  state: GameState;
  revision: number;
  outcome: TOutcome;
}

export class OnlineApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = 'OnlineApiError';
  }
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    console.error('Não foi possível limpar o token da conta deste dispositivo.');
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  if (!API_URL) {
    throw new OnlineApiError('A URL do servidor ainda não foi configurada.', 503);
  }
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.auth !== false) {
    const token = getAuthToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store',
    });
  } catch (error) {
    console.error('Falha ao conectar com o servidor do Mafia Life.', error);
    throw new OnlineApiError('Não foi possível conectar ao servidor. Verifique a internet e tente novamente.', 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : 'O servidor não conseguiu concluir a solicitação.';
    throw new OnlineApiError(message, response.status);
  }
  return payload as T;
}

export async function registerAccount(email: string, password: string): Promise<AuthUser> {
  const result = await request<{ token: string; user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  setAuthToken(result.token);
  return result.user;
}

export async function loginAccount(email: string, password: string): Promise<AuthUser> {
  const result = await request<{ token: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  setAuthToken(result.token);
  return result.user;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const result = await request<{ user: AuthUser }>('/api/auth/me');
  return result.user;
}

export async function logoutAccount(): Promise<void> {
  try {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    clearAuthToken();
  }
}

export async function listOnlineGames(): Promise<OnlineGame[]> {
  const result = await request<{ games: OnlineGame[] }>('/api/games');
  return result.games;
}

export async function createOnlineGame(character: CreateCharacterInput): Promise<OnlineGame> {
  return request<OnlineGame>('/api/games', { method: 'POST', body: { character } });
}

export async function loadOnlineGame(gameId: string): Promise<OnlineGame> {
  return request<OnlineGame>(`/api/games/${encodeURIComponent(gameId)}`);
}

export async function deleteOnlineGame(gameId: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/games/${encodeURIComponent(gameId)}`, { method: 'DELETE' });
}

export async function submitGameCommand<TOutcome = Record<string, unknown>>(
  gameId: string,
  expectedRevision: number,
  command: { type: string; [key: string]: unknown }
): Promise<ActionResponse<TOutcome>> {
  return request<ActionResponse<TOutcome>>(`/api/games/${encodeURIComponent(gameId)}/actions`, {
    method: 'POST',
    body: { expectedRevision, command },
  });
}
