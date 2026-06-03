import React, { useState, useRef } from 'react';
import { JsonFile } from '@/types';
import { FileCode, Plus, Search, Trash2, ChevronRight, UploadCloud, Code, FileText, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface Props {
  files: JsonFile[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onUpload: (name: string, data: any, size: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void; // Support closing side panel drawer
}

export function JsonSidebar({ files, selectedId, onSelect, onUpload, onDelete, onClose }: Props) {
  const [search, setSearch] = useState('');
  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const [pasteName, setPasteName] = useState('');
  const [pasteContent, setPasteContent] = useState('');
  const [pasteError, setPasteError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        onUpload(file.name, data, file.size);
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteSubmit = () => {
    setPasteError('');
    if (!pasteName.trim()) {
      setPasteError('Please enter a file name.');
      return;
    }
    if (!pasteContent.trim()) {
      setPasteError('Please paste some JSON content.');
      return;
    }

    try {
      const data = JSON.parse(pasteContent);
      const name = pasteName.endsWith('.json') ? pasteName.trim() : `${pasteName.trim()}.json`;
      const size = new Blob([pasteContent]).size;
      onUpload(name, data, size);

      // Reset
      setPasteName('');
      setPasteContent('');
      setIsPasteOpen(false);
    } catch (err: any) {
      setPasteError(`Invalid JSON: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-full relative">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-sky-500/30">
              <FileCode size={18} />
            </div>
            <span className="font-bold text-slate-800 tracking-tight text-sm">JSON Repository</span>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Direct Upload Icon */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-sky-600 transition-colors"
              title="Upload JSON File"
            >
              <UploadCloud size={16} />
            </button>
            {/* Raw Code Paste Icon */}
            <button
              onClick={() => setIsPasteOpen(true)}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-sky-600 transition-colors"
              title="Paste Raw JSON"
            >
              <Code size={16} />
            </button>
            {/* Close Sidebar Toggle */}
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              title="Close Panel"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Local Search Input */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search JSON files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-100 border-none rounded-lg text-xs focus:ring-2 focus:ring-sky-500/20 transition-all font-sans font-medium"
          />
        </div>
      </div>

      {/* Files List Panel */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredFiles.length > 0 ? (
          filteredFiles.map((file) => (
            <div
              key={file.id}
              onClick={() => {
                onSelect(file.id);
                onClose(); // Automatically close side drawer when a file is selected
              }}
              className={cn(
                "group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 border border-transparent",
                selectedId === file.id
                  ? "bg-sky-50 text-sky-700 border-sky-100 shadow-sm"
                  : "hover:bg-slate-50 text-slate-600"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText
                  size={16}
                  className={cn(
                    "shrink-0 transition-colors",
                    selectedId === file.id ? "text-sky-500" : "text-slate-400 group-hover:text-slate-500"
                  )}
                />
                <div className="min-w-0 flex flex-col">
                  <span className="font-semibold text-xs truncate leading-snug">{file.name}</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                    {file.urlCount} {file.urlCount === 1 ? 'URL' : 'URLs'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Are you sure you want to delete file "${file.name}"?`)) {
                      onDelete(file.id);
                    }
                  }}
                  className="p-1 hover:bg-rose-100 rounded-md text-rose-500 transition-colors"
                  title="Delete File"
                >
                  <Trash2 size={12} />
                </button>
                <ChevronRight size={12} className={cn(
                  "transition-transform",
                  selectedId === file.id ? "rotate-90 text-sky-500" : "text-slate-300"
                )} />
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-2 opacity-40">
            <FileCode size={28} className="text-slate-300" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No JSON Files</p>
          </div>
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
        Total {files.length} {files.length === 1 ? 'file' : 'files'}
      </div>

      {/* Paste Dialog Modal Overlay */}
      {isPasteOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xs p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">Paste JSON Data</h3>
              <button
                onClick={() => { setIsPasteOpen(false); setPasteError(''); }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Virtual File Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. data.json"
                  value={pasteName}
                  onChange={(e) => setPasteName(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 font-sans font-medium"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  JSON Raw Content
                </label>
                <textarea
                  placeholder='{ "url": "https://example.com" }'
                  rows={5}
                  value={pasteContent}
                  onChange={(e) => setPasteContent(e.target.value)}
                  className="w-full text-xs font-json p-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 resize-none font-medium"
                />
              </div>
            </div>

            {pasteError && (
              <p className="text-xs text-rose-500 font-semibold bg-rose-50 border border-rose-100 px-3 py-2 rounded-lg leading-relaxed">
                {pasteError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={handlePasteSubmit}
                className="flex-1 py-2 bg-sky-600 text-white font-semibold rounded-lg hover:bg-sky-700 text-xs transition-colors shadow-md shadow-sky-500/10"
              >
                Save
              </button>
              <button
                onClick={() => { setIsPasteOpen(false); setPasteError(''); }}
                className="flex-1 py-2 text-slate-500 font-semibold hover:bg-slate-100 rounded-lg text-xs transition-colors border border-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
