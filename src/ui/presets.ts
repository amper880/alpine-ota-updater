/**
 * Preset bar above the steps: one tap selects device type, source and role, fetches the newest
 * firmware and starts the scan (app/presets.ts). Save the current selection with "+", remove
 * presets in edit mode.
 */
import { h, icon } from './dom.ts';
import { t } from '../i18n/index.ts';
import { boardById, sourceById, store } from '../app/state.ts';
import { applyPreset, canSavePreset, deletePreset, dismissPresetError, presetUsable, savePreset, setPresetUi } from '../app/presets.ts';
import { PRESET_NAME_MAX, presetMatches, type Preset } from '../lib/presets/presets.ts';
import { errorExplanation } from './error-view.ts';

function subline(p: Preset): string {
  const board = boardById(p.boardId);
  const src = sourceById(p.sourceId);
  return [board?.name ?? p.boardId, src?.name ?? p.sourceId, t(`role.${p.role}`)].join(' · ');
}

function chip(p: Preset): HTMLElement {
  const s = store.get();
  const run = s.presetRun?.id === p.id ? s.presetRun : undefined;
  const busy = run?.status === 'loading' || run?.status === 'downloading';
  const active = presetMatches(p, s);
  const usable = presetUsable(p);
  const platform = boardById(p.boardId)?.platform;
  const locked = s.flash.phase === 'running' || (!!s.presetRun && (s.presetRun.status === 'loading' || s.presetRun.status === 'downloading'));
  const main = h(
    'button',
    {
      type: 'button',
      class: ['preset', active && 'is-active', !usable && 'is-broken'],
      disabled: locked || !usable || s.presetUi.editing,
      title: usable ? subline(p) : t('presets.broken'),
      'aria-pressed': active ? 'true' : 'false',
      onclick: () => void applyPreset(p.id),
    },
    h(
      'span',
      { class: 'preset-icon', 'aria-hidden': 'true' },
      busy ? h('span', { class: 'spinner' }) : icon(platform === 'esp32' ? 'wifi' : 'bluetooth', 16),
    ),
    h(
      'span',
      { class: 'preset-text' },
      h('span', { class: 'preset-name' }, p.name),
      h('span', { class: 'preset-sub' }, busy ? t(run!.status === 'loading' ? 'presets.loading' : 'presets.downloading') : usable ? subline(p) : t('presets.broken')),
    ),
  );
  if (!s.presetUi.editing) return h('li', null, main);
  return h(
    'li',
    { class: 'preset-edit' },
    main,
    h(
      'button',
      { type: 'button', class: 'btn small icon-only ghost danger', 'aria-label': t('presets.delete', { name: p.name }), onclick: () => deletePreset(p.id) },
      icon('trash', 16),
    ),
  );
}

function saveForm(): HTMLElement {
  const board = boardById(store.get().boardId);
  const input = h('input', {
    type: 'text',
    class: 'preset-input',
    maxlength: PRESET_NAME_MAX,
    value: board?.name ?? '',
    'aria-label': t('presets.nameLabel'),
    placeholder: t('presets.namePlaceholder'),
  }) as HTMLInputElement;
  const submit = (e: Event) => {
    e.preventDefault();
    savePreset(input.value);
  };
  queueMicrotask(() => {
    input.focus();
    input.select();
  });
  return h(
    'form',
    { class: 'preset-form', onsubmit: submit },
    h('p', { class: 'fineprint' }, t('presets.saveWhat', { what: currentSummary() })),
    h(
      'div',
      { class: 'preset-form-row' },
      input,
      h('button', { type: 'submit', class: 'btn small primary' }, t('presets.save')),
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => setPresetUi({ saving: false }) }, t('presets.cancel')),
    ),
  );
}

function currentSummary(): string {
  const s = store.get();
  return [boardById(s.boardId)?.name, sourceById(s.sourceId)?.name, t(`role.${s.role}`)].filter(Boolean).join(' · ');
}

function render(root: HTMLElement): void {
  const s = store.get();
  const ui = s.presetUi;
  const canSave = canSavePreset();
  const alreadySaved = s.presets.some((p) => presetMatches(p, s));
  const run = s.presetRun;
  const runPreset = run ? s.presets.find((p) => p.id === run.id) : undefined;
  const parts: (HTMLElement | null)[] = [
    h(
      'div',
      { class: 'presets-head' },
      h('h2', { class: 'presets-title', id: 'presets-title' }, icon('star', 18), t('presets.title')),
      h(
        'div',
        { class: 'presets-actions' },
        s.presets.length > 0
          ? h(
              'button',
              { type: 'button', class: 'link', onclick: () => setPresetUi({ editing: !ui.editing, saving: false }) },
              ui.editing ? t('presets.done') : t('presets.edit'),
            )
          : null,
        !ui.saving && !ui.editing
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn small',
                disabled: !canSave || alreadySaved || s.flash.phase === 'running',
                title: !canSave ? t('presets.saveHint') : alreadySaved ? t('presets.alreadySaved') : undefined,
                onclick: () => setPresetUi({ saving: true }),
              },
              icon('plus', 16),
              t('presets.add'),
            )
          : null,
      ),
    ),
    ui.saving ? saveForm() : null,
    s.presets.length > 0 ? h('ul', { class: 'preset-list' }, s.presets.map(chip)) : !ui.saving ? h('p', { class: 'fineprint' }, t('presets.empty')) : null,
    run?.status === 'error'
      ? h(
          'div',
          { class: 'callout error' },
          icon('alert'),
          h('div', null, h('p', null, t('presets.failed', { name: runPreset?.name ?? '' })), ...errorExplanation(run.error)),
          h('button', { type: 'button', class: 'btn small ghost icon-only', 'aria-label': t('common.close'), onclick: dismissPresetError }, icon('x', 16)),
        )
      : null,
  ];
  root.replaceChildren(...parts.filter((x): x is HTMLElement => x !== null));
}

export function renderPresets(root: HTMLElement): void {
  store.select(
    (s) => [s.locale, s.presets, s.presetRun, s.presetUi, s.boardId, s.sourceId, s.role, s.flash.phase],
    () => render(root),
  );
}
