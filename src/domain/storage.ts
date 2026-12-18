import { DEFAULT_SETTINGS, normalizeSettings } from './logic';
import type { CounterSettings } from './types';

/**
 * 設定（原稿用紙の字数）だけを localStorage に保存する。
 * 入力テキスト自体は保存せず、再読み込みで空に戻る（spec.md「保存仕様」参照）。
 */
export const SETTINGS_KEY = 'character-counter-settings';
export const SCHEMA_VERSION = 1;

interface StoredSettings {
  version: number;
  settings: CounterSettings;
}

export function loadSettings(): CounterSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    if (parsed.version !== SCHEMA_VERSION) return { ...DEFAULT_SETTINGS };
    if (typeof parsed.settings !== 'object' || parsed.settings === null) {
      return { ...DEFAULT_SETTINGS };
    }
    return normalizeSettings(parsed.settings);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: CounterSettings): void {
  const stored: StoredSettings = { version: SCHEMA_VERSION, settings: normalizeSettings(settings) };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(stored));
  } catch {
    // 保存できなくても集計自体は続けられるので握りつぶす
  }
}
