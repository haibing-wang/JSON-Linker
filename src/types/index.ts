// Represent an uploaded JSON file in local storage.
export interface JsonFile {
  id: string;
  name: string;
  data: any; // The parsed JSON content (can be an object, array, etc.)
  size: number; // File size in bytes
  urlCount: number; // Number of URLs found in the JSON file
  uploadedAt: string; // ISO timestamp when uploaded
}

// Global state config for the JSON Linker extension.
export interface JsonLinkerConfig {
  version: string;
  files: JsonFile[];
}
