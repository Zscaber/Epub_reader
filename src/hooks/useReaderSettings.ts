import { useState, useEffect, useCallback } from 'react';
import { ReaderSettings } from '../types';
import { getSettings, saveSettings, DEFAULT_READER_SETTINGS } from '../db/database';

const SETTINGS_KEY = 'reader';

export function useReaderSettings() {
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const saved = await getSettings<ReaderSettings & { key: string }>(SETTINGS_KEY);
        if (saved) {
          const { key: _, ...rest } = saved;
          setSettings({ ...DEFAULT_READER_SETTINGS, ...rest });
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const updateSettings = useCallback(async (updates: Partial<ReaderSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    await saveSettings({ ...newSettings, key: SETTINGS_KEY });
  }, [settings]);

  return { settings, loading, updateSettings };
}
