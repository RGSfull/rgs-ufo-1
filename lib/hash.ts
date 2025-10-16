import "server-only";
import { hash, verify } from "@node-rs/argon2";

export async function hashPassword(plain: string) {
  // 2 = Argon2id (avoid const enum under isolatedModules)
  return hash(plain, {
    algorithm: 2 as any,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}
export async function verifyPassword(plain: string, hashed: string) {
  return verify(hashed, plain);
}
