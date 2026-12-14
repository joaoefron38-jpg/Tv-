import crypto from 'node:crypto';

const EPHEMERAL_KEY = crypto.randomBytes(32);

function getCipherKey(): Buffer {
  const envKey = process.env.TOKEN_ENCRYPTION_KEY || process.env.SESSION_SECRET;
  if (envKey && envKey.trim().length > 0) {
    return crypto.createHash('sha256').update(envKey.trim()).digest();
  }
  return EPHEMERAL_KEY;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function signDevicePayload(payload: string): string {
  return crypto.createHmac('sha256', getCipherKey()).update(payload).digest('hex');
}

export function generateRecoveryCode(): string {
  const chunk = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `EFRN-${chunk()}-${chunk()}-${chunk()}`;
}

export function encryptSecret(plaintext: string): string {
  const key = getCipherKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string): string | null {
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    if (!ivHex || !tagHex || !dataHex) return null;
    const key = getCipherKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function maskTokenCode(code: string): string {
  const clean = code.trim();
  if (clean.length <= 4) return '••••';
  const tail = clean.slice(-4);
  return `••••-••••-${tail}`;
}

export function maskContact(contact: string): string {
  const trimmed = contact.trim();
  if (trimmed.includes('@')) {
    const [user, domain] = trimmed.split('@');
    const safeUser = user.length <= 2 ? `${user[0] ?? '*'}*` : `${user.slice(0, 2)}***`;
    return `${safeUser}@${domain}`;
  }
  if (trimmed.length <= 4) return '••••';
  return `${trimmed.slice(0, 3)} ••• ${trimmed.slice(-2)}`;
}

export function normalizeContact(contact: string): string {
  return contact.trim().toLowerCase().replace(/\s+/g, '');
}

export function isSafeUrl(input: string): boolean {
  if (!input) return true;
  const trimmed = input.trim();
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
