import 'server-only';
import { hash, verify } from '@node-rs/argon2';

export async function hashPassword(plain: string) {
  return hash(plain, {
    memoryCost: 19456, // ~19MB
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });
}

export async function verifyPassword(hashStr: string, plain: string) {
  return verify(hashStr, plain);
}
