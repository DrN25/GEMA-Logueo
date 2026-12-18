/**
 * hashUtils.ts — Utilidades de hashing canónico para Logueo (delegadas al núcleo canonical.ts).
 */
import type { EnsayoPlt, Taladro } from '../types/taladro';
import { computeCanonicalHash } from '../persistence/canonical';
import {
  canonicalizeFullTaladro,
  computeCoreHash,
  computePltHash,
} from '../persistence/logueoSpecs';

export function cyrb53(str: string, seed = 0): string {
  // Delegado vía canonical.ts para consistencia única
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export function extractPersistible(t: Taladro | Partial<Taladro> | null | undefined) {
  return canonicalizeFullTaladro(t);
}

export function computeTaladroHash(t: Taladro | Partial<Taladro> | null | undefined): string {
  if (!t) return 'null';
  return computeCanonicalHash(canonicalizeFullTaladro(t));
}

export function computeTaladroCoreHash(t: Taladro | Partial<Taladro> | null | undefined): string {
  if (!t) return 'null';
  return computeCoreHash(t);
}

export function computePltRegularHash(rows: Partial<EnsayoPlt>[] | null | undefined): string {
  return computePltHash(rows);
}
