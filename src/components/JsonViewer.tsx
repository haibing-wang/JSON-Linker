import React, { useState } from 'react';
import { JsonFile } from '@/types';
import { JsonTreeNode } from './JsonTreeNode';
import { Search, ChevronDown, ChevronUp, Copy, Check, Trash2, Menu } from 'lucide-react';
import {
  updateJsonAtPath,
  deleteJsonAtPath,
  addJsonAtPath,
  renameJsonKey
} from '@/utils/jsonHelper';

interface Props {
  file: JsonFile;
  onDelete: (id: string) => void;
  onUpdate: (newData: any) => void; // Updates the file contents in storage
  onOpenMenu: () => void;
}

// Workspace component that displays JSON details and coordinates CRUD path updates.
export function JsonViewer({ file, onDelete, onUpdate, onOpenMenu }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [treeKey, setTreeKey] = useState(0);
  const [defaultExpanded, setDefaultExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleExpandAll = () => {
    setDefaultExpanded(true);
    setTreeKey((prev) => prev + 1);
  };

  const handleCollapseAll = () => {
    setDefaultExpanded(false);
    setTreeKey((prev) => prev + 1);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(file.data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUrlClick = async (url: string) => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.update(tab.id, { url });
      } else {
        await chrome.tabs.create({ url });
      }
    } catch (err) {
      console.error('Failed to open URL in active tab:', err);
    }
  };

  // Node CRUD callbacks
  const handleUpdateNode = (path: (string | number)[], newValue: any) => {
    const updatedData = updateJsonAtPath(file.data, path, newValue);
    onUpdate(updatedData);
  };

  const handleDeleteNode = (path: (string | number)[]) => {
    const updatedData = deleteJsonAtPath(file.data, path);
    onUpdate(updatedData);
  };

  const handleAddNode = (path: (string | number)[], keyOrIndex: string | number, value: any) => {
    const updatedData = addJsonAtPath(file.data, path, keyOrIndex, value);
    onUpdate(updatedData);
  };

  const handleRenameKey = (path: (string | number)[], newKey: string) => {
    const updatedData = renameJsonKey(file.data, path, newKey);
    onUpdate(updatedData);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 animate-fade-in w-full">
      {/* Active File Header */}
      <div className="p-4 bg-white border-b border-slate-200 flex flex-col gap-3 shrink-0 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onOpenMenu}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-sky-600 transition-colors"
              title="Open File List"
            >
              <Menu size={18} />
            </button>
            <h2 className="text-xs font-bold text-slate-800 truncate" title={file.name}>
              {file.name}
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={handleCopy}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-700 transition-colors"
              title="Copy Raw JSON"
            >
              {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
            </button>
            <button
              onClick={() => {
                if (confirm(`Are you sure you want to delete file "${file.name}"?`)) {
                  onDelete(file.id);
                }
              }}
              className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
              title="Delete File"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* File Metadata Info */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
          <span>{(file.size / 1024).toFixed(2)} KB</span>
          <span className="w-1 h-1 bg-slate-300 rounded-full" />
          <span className="text-sky-600 font-extrabold">{file.urlCount} URLs found</span>
          <span className="w-1 h-1 bg-slate-300 rounded-full animate-pulse" />
          <span className="truncate">
            Uploaded {new Date(file.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* Tree Control Toolbar */}
        <div className="flex gap-2 items-center">
          <div className="relative flex-1 min-w-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search keys or values..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-100 border-none rounded-lg text-xs focus:ring-2 focus:ring-sky-500/20 transition-all font-sans font-medium"
            />
          </div>
          <button
            onClick={handleExpandAll}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-slate-700 text-[10px] font-bold rounded-lg border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm shrink-0 uppercase tracking-wider"
            title="Expand All Nodes"
          >
            <ChevronDown size={14} />
            Expand
          </button>
          <button
            onClick={handleCollapseAll}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-slate-700 text-[10px] font-bold rounded-lg border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm shrink-0 uppercase tracking-wider"
            title="Collapse All Nodes"
          >
            <ChevronUp size={14} />
            Collapse
          </button>
        </div>
      </div>

      {/* Interactive JSON Display Area */}
      <div className="flex-1 overflow-auto p-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm min-h-full">
          <JsonTreeNode
            key={treeKey}
            path={[]} // Root path
            value={file.data}
            level={0}
            isLast={true}
            onUrlClick={handleUrlClick}
            searchTerm={searchTerm}
            defaultExpanded={defaultExpanded}
            onUpdateNode={handleUpdateNode}
            onDeleteNode={handleDeleteNode}
            onAddNode={handleAddNode}
            onRenameKey={handleRenameKey}
          />
        </div>
      </div>
    </div>
  );
}
