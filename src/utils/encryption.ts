import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'crypto';

type EncryptableRecord = Record<string, string>;
type EncryptedInput = string | string[] | EncryptableRecord;

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

const getEncryptionKey = (): Buffer => {
  const value = process.env.USER_ENCRYPTION_KEY;

  if (!value) {
    throw new Error('USER_ENCRYPTION_KEY is not configured');
  }

  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) {
    throw new Error('USER_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
  }

  return key;
};

const encryptValue = (value: string): string => {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64')}.${tag.toString('base64')}.${ciphertext.toString('base64')}`;
};

const decryptValue = (value: string): string => {
  const [ivValue, tagValue, ciphertextValue] = value.split('.');
  if (!ivValue || !tagValue || ciphertextValue === undefined) {
    throw new Error('Invalid encrypted value');
  }

  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), Buffer.from(ivValue, 'base64'));
  decipher.setAuthTag(Buffer.from(tagValue, 'base64'));

  return Buffer.concat([decipher.update(Buffer.from(ciphertextValue, 'base64')), decipher.final()]).toString('utf8');
};

export function encryptData(value: string): string;
export function encryptData(value: string[]): string[];
export function encryptData<T extends EncryptableRecord>(value: T): T;
export function encryptData<T extends EncryptedInput>(value: T): T {
  if (typeof value === 'string') {
    return encryptValue(value) as T;
  }

  if (Array.isArray(value)) {
    return value.map(encryptValue) as T;
  }

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encryptValue(item)])) as T;
}

export function decryptData(value: string): string;
export function decryptData(value: string[]): string[];
export function decryptData<T extends EncryptableRecord>(value: T): T;
export function decryptData<T extends EncryptedInput>(value: T): T {
  if (typeof value === 'string') {
    return decryptValue(value) as T;
  }

  if (Array.isArray(value)) {
    return value.map(decryptValue) as T;
  }

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decryptValue(item)])) as T;
}

export const createBlindIndex = (value: string): string => {
  const key = process.env.USER_INDEX_KEY;
  if (!key) {
    throw new Error('USER_INDEX_KEY is not configured');
  }

  return createHmac('sha256', key).update(value.trim().toLowerCase()).digest('hex');
};
