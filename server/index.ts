import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { CreateCharacterInput } from '../src/game/engine';
import type { GameState, KillMethodId } from '../src/game/types';
import { authenticate, AuthError, login, register, revokeSession } from './auth';
import { database, initializeDatabase } from './database';
import { createOnlineGameSave } from './gameSaves';
import { executeGameCommand, UnsupportedGameCommandError, type GameCommand } from './gameCommands';

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGINS || 'https://guilhermesouzasp-bit.github.io,http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);
const authAttempts = new Map<string, { count: number; resetAt: number }>();

interface GameSaveRow {
  id: string;
  state: GameState;
  revision: string;
  created_at: Date;
  updated_at: Date;
}

class HttpError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sendJson(response: ServerResponse, statusCode: number, body: unknown): void {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    length += data.byteLength;
    if (length > MAX_BODY_BYTES) {
      throw new HttpError('A solicitação excede o limite permitido.', 413);
    }
    chunks.push(data);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!isRecord(body)) throw new Error('Expected object');
    return body;
  } catch {
    throw new HttpError('Corpo JSON inválido.', 400);
  }
}

function enforceAuthRateLimit(request: IncomingMessage): void {
  const key = request.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return;
  }
  current.count += 1;
  if (current.count > 20) {
    throw new HttpError('Muitas tentativas. Aguarde antes de tentar novamente.', 429);
  }
}

function getBearerToken(request: IncomingMessage): string | undefined {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length);
}

async function requireUser(request: IncomingMessage) {
  return authenticate(getBearerToken(request));
}

function parseCharacterInput(value: unknown): CreateCharacterInput {
  if (!isRecord(value)) {
    throw new HttpError('Dados de personagem inválidos.', 400);
  }
  const { firstName, lastName, birthCity, country, avatar } = value;
  if (
    typeof firstName !== 'string' ||
    firstName.trim().length < 1 ||
    firstName.length > 40 ||
    typeof lastName !== 'string' ||
    lastName.trim().length < 1 ||
    lastName.length > 40 ||
    typeof birthCity !== 'string' ||
    birthCity.trim().length < 1 ||
    birthCity.length > 80 ||
    typeof country !== 'string' ||
    country.trim().length < 1 ||
    country.length > 80 ||
    !isRecord(avatar)
  ) {
    throw new HttpError('Dados de personagem inválidos.', 400);
  }

  const safeInput: CreateCharacterInput = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    birthCity: birthCity.trim(),
    country: country.trim(),
    avatar: avatar as unknown as CreateCharacterInput['avatar'],
  };
  if (typeof value.birthYear === 'number' && Number.isInteger(value.birthYear)) {
    safeInput.birthYear = value.birthYear;
  }
  if (typeof value.birthEraId === 'string') {
    safeInput.birthEraId = value.birthEraId as CreateCharacterInput['birthEraId'];
  }
  if (value.startingOrigin === 'associado' || value.startingOrigin === 'herdeiro') {
    safeInput.startingOrigin = value.startingOrigin;
  }
  if (typeof value.startingOrgId === 'string' && value.startingOrgId.length <= 80) {
    safeInput.startingOrgId = value.startingOrgId;
  }
  if (typeof value.startingDistrict === 'string' && value.startingDistrict.length <= 80) {
    safeInput.startingDistrict = value.startingDistrict;
  }
  if (
    value.associadoFamilyMode === 'aleatorio' ||
    value.associadoFamilyMode === 'solteiro' ||
    value.associadoFamilyMode === 'casado' ||
    value.associadoFamilyMode === 'casado_filhos'
  ) {
    safeInput.associadoFamilyMode = value.associadoFamilyMode;
  }
  return safeInput;
}

function parseCommand(value: unknown): GameCommand {
  if (!isRecord(value) || typeof value.type !== 'string') {
    throw new HttpError('Ação de jogo inválida.', 400);
  }
  switch (value.type) {
    case 'advance_month':
    case 'acknowledge_trial':
      return { type: value.type };
    case 'choose_starting_mafia':
      if (typeof value.orgId !== 'string' || value.orgId.length > 80) break;
      return { type: value.type, orgId: value.orgId };
    case 'extortion_attempt':
      if (
        typeof value.targetId !== 'string' ||
        value.targetId.length > 120 ||
        typeof value.amount !== 'number' ||
        !Number.isFinite(value.amount) ||
        !Array.isArray(value.pressureLevels) ||
        value.pressureLevels.some((level) => !Number.isSafeInteger(level)) ||
        typeof value.gaveUp !== 'boolean'
      ) {
        break;
      }
      return {
        type: value.type,
        targetId: value.targetId,
        amount: value.amount,
        pressureLevels: value.pressureLevels as number[],
        gaveUp: value.gaveUp,
      };
    case 'activity':
    case 'organization':
    case 'business':
    case 'finance':
    case 'relationship':
    case 'territory':
    case 'police':
    case 'prison_extra':
      if (!isRecord(value.action) || typeof value.action.type !== 'string') break;
      return { type: value.type, action: value.action } as GameCommand;
    case 'event_choice':
      if (!Number.isSafeInteger(value.choiceIndex) || Number(value.choiceIndex) < 0) break;
      if (value.killMethod !== undefined && typeof value.killMethod !== 'string') break;
      return {
        type: value.type,
        choiceIndex: Number(value.choiceIndex),
        ...(typeof value.killMethod === 'string'
          ? { killMethod: value.killMethod as KillMethodId }
          : {}),
      };
    case 'boxing_event':
      if (
        !Number.isSafeInteger(value.choiceIndex) ||
        typeof value.opponentId !== 'string' ||
        value.opponentId.length > 80
      ) {
        break;
      }
      return {
        type: value.type,
        choiceIndex: Number(value.choiceIndex),
        opponentId: value.opponentId,
      };
    case 'travel_district':
      if (
        typeof value.districtId !== 'string' ||
        typeof value.districtName !== 'string' ||
        value.districtId.length > 80 ||
        value.districtName.length > 80
      ) {
        break;
      }
      return {
        type: value.type,
        districtId: value.districtId,
        districtName: value.districtName,
      };
    case 'continue_heir':
      if (value.chosenHeirId !== undefined && typeof value.chosenHeirId !== 'string') break;
      return {
        type: value.type,
        ...(typeof value.chosenHeirId === 'string' ? { chosenHeirId: value.chosenHeirId } : {}),
      };
  }
  throw new HttpError('Parâmetros de ação inválidos.', 400);
}

function setCorsHeaders(request: IncomingMessage, response: ServerResponse): boolean {
  const origin = request.headers.origin;
  if (!origin) return true;
  if (!allowedOrigins.has(origin)) return false;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  response.setHeader('Access-Control-Max-Age', '600');
  response.setHeader('Vary', 'Origin');
  return true;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (!setCorsHeaders(request, response)) {
    sendJson(response, 403, { error: 'Origem não autorizada.' });
    return;
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const url = new URL(request.url || '/', 'http://localhost');
  const segments = url.pathname.split('/').filter(Boolean);
  const method = request.method || 'GET';

  if (method === 'GET' && url.pathname === '/api/health') {
    await database.query('SELECT 1');
    sendJson(response, 200, { ok: true });
    return;
  }

  if (method === 'POST' && url.pathname === '/api/auth/register') {
    enforceAuthRateLimit(request);
    const body = await readJson(request);
    sendJson(response, 201, await register(body.email, body.password));
    return;
  }
  if (method === 'POST' && url.pathname === '/api/auth/login') {
    enforceAuthRateLimit(request);
    const body = await readJson(request);
    sendJson(response, 200, await login(body.email, body.password));
    return;
  }
  if (method === 'POST' && url.pathname === '/api/auth/logout') {
    await revokeSession(getBearerToken(request));
    sendJson(response, 200, { ok: true });
    return;
  }
  if (method === 'GET' && url.pathname === '/api/auth/me') {
    sendJson(response, 200, { user: await requireUser(request) });
    return;
  }

  if (segments[0] !== 'api' || segments[1] !== 'games') {
    sendJson(response, 404, { error: 'Rota não encontrada.' });
    return;
  }
  const user = await requireUser(request);
  if (segments.length === 2 && method === 'GET') {
    const { rows } = await database.query<GameSaveRow>(
      'SELECT id, state, revision, created_at, updated_at FROM game_saves WHERE user_id = $1 ORDER BY updated_at DESC',
      [user.id]
    );
    sendJson(response, 200, {
      games: rows.map((row) => ({ id: row.id, state: row.state, revision: Number(row.revision) })),
    });
    return;
  }
  if (segments.length === 2 && method === 'POST') {
    const body = await readJson(request);
    const { id, state } = createOnlineGameSave(parseCharacterInput(body.character));
    await database.query(
      'INSERT INTO game_saves (id, user_id, state) VALUES ($1, $2, $3::jsonb)',
      [id, user.id, JSON.stringify(state)]
    );
    sendJson(response, 201, { id, state, revision: 0 });
    return;
  }
  const gameId = segments[2];
  if (!gameId) {
    sendJson(response, 404, { error: 'Jogo não encontrado.' });
    return;
  }
  if (segments.length === 3 && method === 'GET') {
    const { rows } = await database.query<GameSaveRow>(
      'SELECT id, state, revision, created_at, updated_at FROM game_saves WHERE id = $1 AND user_id = $2',
      [gameId, user.id]
    );
    if (!rows[0]) throw new HttpError('Jogo não encontrado.', 404);
    sendJson(response, 200, {
      id: rows[0].id,
      state: rows[0].state,
      revision: Number(rows[0].revision),
    });
    return;
  }
  if (segments.length === 3 && method === 'DELETE') {
    const result = await database.query(
      'DELETE FROM game_saves WHERE id = $1 AND user_id = $2',
      [gameId, user.id]
    );
    if (result.rowCount === 0) throw new HttpError('Jogo não encontrado.', 404);
    sendJson(response, 200, { ok: true });
    return;
  }
  if (segments.length === 4 && segments[3] === 'actions' && method === 'POST') {
    const body = await readJson(request);
    if (!Number.isSafeInteger(body.expectedRevision) || Number(body.expectedRevision) < 0) {
      throw new HttpError('Versão do jogo inválida.', 400);
    }
    const client = await database.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<GameSaveRow>(
        'SELECT id, state, revision, created_at, updated_at FROM game_saves WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [gameId, user.id]
      );
      const save = rows[0];
      if (!save) throw new HttpError('Jogo não encontrado.', 404);
      if (Number(save.revision) !== Number(body.expectedRevision)) {
        throw new HttpError('O jogo foi atualizado em outra sessão. Recarregue o progresso.', 409);
      }
      const result = executeGameCommand(save.state, parseCommand(body.command));
      const state = result.nextState;
      state.lifeId = gameId;
      const revision = Number(save.revision) + 1;
      await client.query(
        'UPDATE game_saves SET state = $1::jsonb, revision = $2, updated_at = NOW() WHERE id = $3 AND user_id = $4',
        [JSON.stringify(state), revision, gameId, user.id]
      );
      await client.query('COMMIT');
      const { nextState: _nextState, ...outcome } = result;
      sendJson(response, 200, { id: gameId, state, revision, outcome });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return;
  }
  sendJson(response, 404, { error: 'Rota não encontrada.' });
}

async function main(): Promise<void> {
  await initializeDatabase();
  const port = Number(process.env.PORT || 10000);
  const server = createServer((request, response) => {
    void handleRequest(request, response).catch((error: unknown) => {
      if (error instanceof AuthError || error instanceof HttpError) {
        sendJson(response, error.statusCode, { error: error.message });
        return;
      }
      if (error instanceof UnsupportedGameCommandError) {
        sendJson(response, 422, { error: error.message });
        return;
      }
      console.error('Falha ao processar solicitação da API.', error);
      sendJson(response, 500, { error: 'Falha interna. Tente novamente.' });
    });
  });
  server.listen(port, '0.0.0.0', () => {
    console.log(`MafiaLife API listening on ${port}`);
  });
  server.on('close', () => {
    void database.end();
  });
}

void main().catch((error: unknown) => {
  console.error('Não foi possível iniciar a API MafiaLife.', error);
  process.exitCode = 1;
});
