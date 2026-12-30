/**
 * User presets: a named combination of device type, firmware source and role
 * ("Tarcsa2 → RAK4631, ZephCore, repeater"), so a returning user picks a node in one tap.
 * Pure helpers; storage and the apply flow live in src/app/presets.ts.
 */
import type { Role } from '../catalog/types.ts';

export interface Preset {
  id: string;
  name: string;
  boardId: string;
  sourceId: string;
  role: Role;
}

export const PRESET_NAME_MAX = 40;
const ROLES: readonly Role[] = ['repeater', 'room-server', 'companion'];

/** Keeps only well-formed entries from stored data (older or hand-edited storage). */
export function sanitizePresets(raw: unknown): Preset[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Preset[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object') continue;
    const { id, name, boardId, sourceId, role } = p as Record<string, unknown>;
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    if (typeof name !== 'string' || typeof boardId !== 'string' || typeof sourceId !== 'string') continue;
    if (!ROLES.includes(role as Role)) continue;
    seen.add(id);
    out.push({ id, name: cleanName(name) || boardId, boardId, sourceId, role: role as Role });
  }
  return out;
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, PRESET_NAME_MAX);
}

export function newPresetId(now = Date.now(), rand = Math.random()): string {
  return `p${now.toString(36)}${Math.floor(rand * 1e6).toString(36)}`;
}

/** Whether the current selection is exactly this preset. */
export function presetMatches(p: Preset, sel: { boardId?: string; sourceId?: string; role: Role }): boolean {
  return p.boardId === sel.boardId && p.sourceId === sel.sourceId && p.role === sel.role;
}
