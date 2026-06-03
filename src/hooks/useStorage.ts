import { useState, useEffect, useCallback } from 'react';
import { JsonLinkerConfig } from '@/types';

const STORAGE_KEY = 'json_linker_config_v1';

const defaultConfig: JsonLinkerConfig = {
  version: '1.0',
  files: []
};

// Hook for loading and syncing JSON Linker state with chrome.storage.local.
export function useStorage() {
  const [config, setConfig] = useState<JsonLinkerConfig>(defaultConfig);
  const [loaded, setLoaded] = useState(false);

  // Load configuration from local storage
  useEffect(() => {
    chrome.storage.local.get([STORAGE_KEY]).then((result) => {
      if (result[STORAGE_KEY]) {
        setConfig(result[STORAGE_KEY]);
      }
      setLoaded(true);
    });
  }, []);

  // Save configuration change to local storage and sync local state
  const saveConfig = useCallback((update: JsonLinkerConfig | ((prev: JsonLinkerConfig) => JsonLinkerConfig)) => {
    setConfig((prev) => {
      const next = typeof update === 'function' ? update(prev) : update;
      chrome.storage.local.set({ [STORAGE_KEY]: next });
      return next;
    });
  }, []);

  // Reset/Clear configuration in local storage
  const clearConfig = useCallback(() => {
    setConfig(defaultConfig);
    chrome.storage.local.remove([STORAGE_KEY]);
  }, []);

  return { config, saveConfig, clearConfig, loaded };
}
