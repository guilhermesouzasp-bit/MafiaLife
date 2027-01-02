import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt as nodeScrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './database';

const scrypt = promisify(nodeScrypt);
const SESSION_DAYS = 30;
const PASSWORD_MIN_LENGTH = 10;

export interface AuthUser {
  id: string;
  email: string;
}

interface UserRow {
  id: string;
  email: string;
  password_salt: Buffer;
  password_hash: Buffer;
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

function normalizeEmail(email: unknown): string {
  if (typeof email !== 'string') {
    throw new AuthError('Informe um e-mail válido.', 400);
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new AuthError('Informe um e-mail válido.', 400);
  }
  return normalized;
}

function validatePassword(password: unknown): asserts password is string {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH || password.length > 128) {
    throw new AuthError(`A senha precisa ter de ${PASSWORD_MIN_LENGTH} a 128 caracteres.`, 400);
  }
}

async function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  const key = await scrypt(password, salt, 64);
  if (!Buffer.isBuffer(key)) {
    throw new Error('Não foi possível gerar a chave de senha.');
  }
  return key;
}

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function createSession(user: AuthUser): Promise<{ token: string; user: AuthUser }> {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  await database.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
    [tokenHash, user.id, SESSION_DAYS]
  );
  return { token, user };
}

export async function register(emailValue: unknown, passwordValue: unknown) {
  const email = normalizeEmail(emailValue);
  validatePassword(passwordValue);
  const salt = randomBytes(16);
  const passwordHash = await derivePassword(passwordValue, salt);
  const user = { id: randomUUID(), email };

  try {
    await database.query(
      'INSERT INTO users (id, email, password_salt, password_hash) VALUES ($1, $2, $3, $4)',
      [user.id, user.email, salt, passwordHash]
    );
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new AuthError('Já existe uma conta com esse e-mail.', 409);
    }
    throw error;
  }

  return createSession(user);
}

export async function login(emailValue: unknown, passwordValue: unknown) {
  const email = normalizeEmail(emailValue);
  if (typeof passwordValue !== 'string' || passwordValue.length > 128) {
    throw new AuthError('E-mail ou senha incorretos.', 401);
  }

  const { rows } = await database.query<UserRow>(
    'SELECT id, email, password_salt, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];
  if (!user) {
    throw new AuthError('E-mail ou senha incorretos.', 401);
  }

  const candidate = await derivePassword(passwordValue, user.password_salt);
  if (
    candidate.length !== user.password_hash.length ||
    !timingSafeEqual(candidate, user.password_hash)
  ) {
    throw new AuthError('E-mail ou senha incorretos.', 401);
  }

  return createSession({ id: user.id, email: user.email });
}

export async function authenticate(token: string | undefined): Promise<AuthUser> {
  if (!token || token.length > 256) {
    throw new AuthError('Entre na sua conta para continuar.', 401);
  }
  const { rows } = await database.query<AuthUser>(
    `SELECT users.id, users.email
     FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()`,
    [hashSessionToken(token)]
  );
  if (!rows[0]) {
    throw new AuthError('Sua sessão expirou. Entre novamente.', 401);
  }
  return rows[0];
}

export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token || token.length > 256) return;
  await database.query('DELETE FROM sessions WHERE token_hash = $1', [hashSessionToken(token)]);
}
