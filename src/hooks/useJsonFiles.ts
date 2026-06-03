import { useCallback } from 'react';
import { JsonFile } from '@/types';
import { useStorage } from './useStorage';
import { countUrlsInJson } from '@/utils/jsonHelper';

// Custom hook to manage the state and actions of uploaded JSON files.
export function useJsonFiles() {
  const { config, saveConfig, clearConfig, loaded } = useStorage();

  const files = config.files || [];

  // Add a newly uploaded or pasted JSON file
  const addFile = useCallback((name: string, data: any, size: number) => {
    const id = `file_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const urlCount = countUrlsInJson(data);
    
    const newFile: JsonFile = {
      id,
      name,
      data,
      size,
      urlCount,
      uploadedAt: new Date().toISOString()
    };

    saveConfig((prev) => ({
      ...prev,
      files: [...(prev.files || []), newFile]
    }));

    return newFile;
  }, [saveConfig]);

  // Delete a JSON file by its unique ID
  const deleteFile = useCallback((id: string) => {
    saveConfig((prev) => ({
      ...prev,
      files: (prev.files || []).filter((f) => f.id !== id)
    }));
  }, [saveConfig]);

  // Update file data and recalculate URL count
  const updateFileData = useCallback((id: string, newData: any) => {
    const urlCount = countUrlsInJson(newData);
    saveConfig((prev) => ({
      ...prev,
      files: (prev.files || []).map((f) => {
        if (f.id === id) {
          // Approximate size of data string
          const size = new Blob([JSON.stringify(newData)]).size;
          return {
            ...f,
            data: newData,
            urlCount,
            size
          };
        }
        return f;
      })
    }));
  }, [saveConfig]);

  // Clear all files
  const clearAll = useCallback(() => {
    clearConfig();
  }, [clearConfig]);

  return {
    files,
    addFile,
    updateFileData,
    deleteFile,
    clearAll,
    loaded
  };
}
