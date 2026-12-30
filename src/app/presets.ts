/**
 * Preset actions: save the current device type + source + role under a name, and apply one in
 * a single tap: load the source's release list, take the newest stable firmware for the board
 * (downloading it if it is not in the library yet), then start the Bluetooth scan. ESP32 nodes
 * stop at the WiFi guide, because the phone has to join the node's WiFi first.
 */
import { savePref } from '../lib/util/storage.ts';
import { cleanName, newPresetId, type Preset } from '../lib/presets/presets.ts';
import { UserError, toErrorInfo, type ErrorInfo } from '../lib/util/errors.ts';
import { IDLE_FLASH, boardById, refreshFirmwareList, sourceById, startDownload, store } from './state.ts';
import { startBleScan } from './flash.ts';

function persist(presets: Preset[]): void {
  savePref('presets', presets);
  store.set({ presets });
}

export function setPresetUi(ui: Partial<{ saving: boolean; editing: boolean }>): void {
  store.set((s) => ({ presetUi: { ...s.presetUi, ...ui } }));
}

/** Whether the current selection can be saved (a listed source, not a custom file). */
export function canSavePreset(): boolean {
  const s = store.get();
  return !!boardById(s.boardId) && !!sourceById(s.sourceId);
}

export function savePreset(name: string): void {
  const s = store.get();
  const board = boardById(s.boardId);
  if (!board || !sourceById(s.sourceId)) return;
  const preset: Preset = { id: newPresetId(), name: cleanName(name) || board.name, boardId: board.id, sourceId: s.sourceId!, role: s.role };
  persist([...s.presets, preset]);
  setPresetUi({ saving: false });
}

export function deletePreset(id: string): void {
  const s = store.get();
  persist(s.presets.filter((p) => p.id !== id));
  if (s.presetRun?.id === id) store.set({ presetRun: undefined });
}

/** Whether the preset still refers to a known board and source that publishes for it. */
export function presetUsable(p: Preset): boolean {
  const board = boardById(p.boardId);
  return !!board && !!sourceById(p.sourceId) && board.roles.includes(p.role);
}

let runToken = 0;

export async function applyPreset(id: string): Promise<void> {
  const s = store.get();
  const p = s.presets.find((x) => x.id === id);
  if (!p || s.flash.phase === 'running') return;
  const token = ++runToken;
  const stale = () => token !== runToken;
  const fail = (err: unknown) => {
    const error = err && typeof err === 'object' && 'key' in err && !(err instanceof Error) ? (err as ErrorInfo) : toErrorInfo(err, 'err.unknown');
    if (!stale()) store.set({ presetRun: { id, status: 'error', error } });
  };
  if (!presetUsable(p)) return fail(new UserError('err.preset.unusable', `Preset ${p.name} refers to an unknown device type or source`));

  savePref('board', p.boardId);
  savePref('source', p.sourceId);
  savePref('role', p.role);
  store.set({
    boardId: p.boardId,
    sourceId: p.sourceId,
    role: p.role,
    firmwareKey: undefined,
    openStep: undefined,
    boardQuery: '',
    device: undefined,
    flash: IDLE_FLASH,
    presetRun: { id, status: 'loading' },
    presetUi: { saving: false, editing: false },
  });

  await refreshFirmwareList();
  if (stale()) return;
  const r = store.get().releases;
  if (r.status === 'error') return fail(r.error ?? { key: 'err.unknown' });
  const newest = r.options[0];
  if (!newest) {
    return fail(new UserError('err.preset.noFirmware', 'No firmware found for this preset', { params: { source: sourceById(p.sourceId)?.name ?? p.sourceId } }));
  }

  if (store.get().cached[newest.key]) {
    store.set({ firmwareKey: newest.key, openStep: undefined });
  } else {
    store.set({ presetRun: { id, status: 'downloading' } });
    await startDownload(newest);
    if (stale()) return;
    const st = store.get();
    if (st.firmwareKey !== newest.key) {
      const code = st.downloads[newest.key]?.error ?? 'network';
      return fail({ key: `download.error.${code}` });
    }
  }

  store.set({ presetRun: { id, status: 'done' } });
  // Bluetooth nodes: start looking right away. ESP32: the WiFi guide in step 4 comes next.
  if (boardById(p.boardId)?.platform === 'nrf52') void startBleScan();
}

export function dismissPresetError(): void {
  store.set({ presetRun: undefined });
}
