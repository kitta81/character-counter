import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from './logic';
import { SCHEMA_VERSION, SETTINGS_KEY, loadSettings, saveSettings } from './storage';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('保存した設定を読み戻せる', () => {
    saveSettings({ manuscriptSize: 200 });
    expect(loadSettings()).toEqual({ manuscriptSize: 200 });
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { version: number };
    expect(raw.version).toBe(SCHEMA_VERSION);
    expect(SETTINGS_KEY).toBe('character-counter-settings');
  });

  it('未保存なら既定値を返す', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('壊れたJSONは既定値を返す', () => {
    localStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('未知のバージョンは既定値を返す', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 999, settings: { manuscriptSize: 200 } }),
    );
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('settingsがオブジェクトでない場合は既定値を返す', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION, settings: null }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('未知の設定値は既定値に寄せて読む', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, settings: { manuscriptSize: 999 } }),
    );
    expect(loadSettings()).toEqual({ manuscriptSize: 400 });
  });

  it('保存に失敗しても例外を投げない', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => saveSettings({ manuscriptSize: 200 })).not.toThrow();
  });
});
