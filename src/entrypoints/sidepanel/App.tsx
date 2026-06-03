import React, { useState, useEffect } from 'react';
import { JsonSidebar } from '@/components/JsonSidebar';
import { JsonViewer } from '@/components/JsonViewer';
import { useJsonFiles } from '@/hooks/useJsonFiles';
import { FileCode, UploadCloud, Clipboard, RefreshCw, Folder } from 'lucide-react';
import { cn } from '@/utils/cn';

export default function App() {
  const { files, addFile, updateFileData, deleteFile, clearAll, loaded } = useJsonFiles();
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [isDragOver, setIsDragOver] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const selectedFile = files.find((f) => f.id === selectedId);

  // Auto-select first file on initial load if files exist
  useEffect(() => {
    if (loaded && files.length > 0 && !selectedId) {
      setSelectedId(files[0].id);
    }
  }, [loaded, files, selectedId]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      alert('Only JSON files are supported.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        const newFile = addFile(file.name, data, file.size);
        setSelectedId(newFile.id);
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  if (!loaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-white font-sans">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-10 h-10 border-4 border-sky-100 border-t-sky-600 rounded-full animate-spin" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Initializing...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="h-screen flex flex-col bg-white overflow-hidden font-sans select-none relative"
    >
      {/* Extension Header */}
      <header className="h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-2.5">
          {/* Logo Icon */}
          <div className="w-8 h-8 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-slate-200">
            <FileCode size={18} className="text-sky-400" />
          </div>
          <div>
            <h1 className="text-xs font-extrabold text-slate-900 leading-none">JSON Linker</h1>
            <span className="text-[9px] font-bold text-sky-500 uppercase tracking-widest mt-0.5 block">
              Universal JSON & URL Portal
            </span>
          </div>
        </div>

        {/* Global Reset */}
        {files.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Are you sure you want to clear all uploaded files?')) {
                clearAll();
                setSelectedId(undefined);
              }
            }}
            className="text-[9px] font-bold text-rose-500 uppercase tracking-wider hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-rose-100 transition-colors"
          >
            Clear All
          </button>
        )}
      </header>

      {/* Main App Container */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Backdrop overlay when sidebar drawer is open */}
        {showSidebar && (
          <div
            onClick={() => setShowSidebar(false)}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px] z-30 animate-fade-in transition-opacity"
          />
        )}

        {/* Drag and Drop File Hover Screen */}
        {isDragOver && (
          <div className="absolute inset-0 bg-sky-500/10 backdrop-blur-[2px] border-2 border-dashed border-sky-500 z-50 flex items-center justify-center p-6 animate-fade-in pointer-events-none">
            <div className="bg-white/90 border border-sky-100 rounded-2xl p-6 shadow-xl text-center space-y-2 flex flex-col items-center">
              <UploadCloud size={36} className="text-sky-500 animate-bounce" />
              <h3 className="font-bold text-slate-800 text-xs">Drop JSON File Here</h3>
              <p className="text-[10px] text-slate-400">Release to import and parse instantly</p>
            </div>
          </div>
        )}

        {/* Drawer Style Sidebar (w-[240px]) */}
        <aside
          className={cn(
            "absolute inset-y-0 left-0 w-[240px] bg-white z-40 border-r border-slate-200 shadow-xl transition-transform duration-300 ease-in-out transform",
            showSidebar ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <JsonSidebar
            files={files}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onUpload={(name, data, size) => {
              const newFile = addFile(name, data, size);
              setSelectedId(newFile.id);
            }}
            onDelete={(id) => {
              deleteFile(id);
              if (selectedId === id) {
                const remaining = files.filter((f) => f.id !== id);
                setSelectedId(remaining.length > 0 ? remaining[0].id : undefined);
              }
            }}
            onClose={() => setShowSidebar(false)}
          />
        </aside>

        {/* Workspace Viewer Container */}
        <main className="flex-1 bg-slate-50 relative overflow-hidden flex">
          {selectedFile ? (
            <JsonViewer
              file={selectedFile}
              onDelete={(id) => {
                deleteFile(id);
                const remaining = files.filter((f) => f.id !== id);
                setSelectedId(remaining.length > 0 ? remaining[0].id : undefined);
              }}
              onUpdate={(newData) => updateFileData(selectedFile.id, newData)}
              onOpenMenu={() => setShowSidebar(true)}
            />
          ) : (
            /* Upload & Drag-and-Drop Landing Area */
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-50">
              {/* Menu Button when empty so users can find the sidebar panel */}
              <button
                onClick={() => setShowSidebar(true)}
                className="absolute top-4 left-4 p-1.5 bg-white border border-slate-200 rounded-lg text-slate-500 hover:text-sky-600 transition-colors shadow-sm flex items-center gap-1.5 text-xs font-semibold"
              >
                <Folder size={16} />
                Manage Files
              </button>

              <div className="w-14 h-14 bg-white rounded-2xl shadow-md border border-slate-100 flex items-center justify-center text-slate-300 mb-5">
                <FileCode size={24} className="text-slate-400" />
              </div>
              <h2 className="text-xs font-extrabold text-slate-800 mb-2">No JSON File Loaded</h2>
              <p className="text-[10px] text-slate-400 max-w-[200px] leading-relaxed mb-5 font-medium">
                Drag and drop any JSON file here, or click to upload or paste raw text.
              </p>
              
              <div className="flex flex-col gap-2 w-full max-w-[180px]">
                <button
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.json';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        try {
                          const data = JSON.parse(event.target?.result as string);
                          const newFile = addFile(file.name, data, file.size);
                          setSelectedId(newFile.id);
                        } catch (err) {
                          alert('Invalid JSON file format.');
                        }
                      };
                      reader.readAsText(file);
                    };
                    input.click();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-sky-600 text-white text-[11px] font-bold rounded-xl hover:bg-sky-700 transition-colors shadow-md shadow-sky-500/10 active:scale-95"
                >
                  <UploadCloud size={14} />
                  Upload JSON File
                </button>
              </div>

              {/* Core features guidelines cards */}
              <div className="mt-8 space-y-3 w-full max-w-[240px]">
                <div className="bg-white border border-slate-100 rounded-xl p-3 flex gap-3 text-left shadow-sm">
                  <div className="w-6 h-6 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                    <Clipboard size={12} className="text-sky-500" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide">Interactive Trees</h4>
                    <p className="text-[9px] text-slate-400 leading-normal mt-0.5 font-medium">
                      Expand, search, and navigate through JSON nodes with syntax highlighting.
                    </p>
                  </div>
                </div>
                <div className="bg-white border border-slate-100 rounded-xl p-3 flex gap-3 text-left shadow-sm">
                  <div className="w-6 h-6 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                    <RefreshCw size={12} className="text-sky-500" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide">Auto-Nav URL Links</h4>
                    <p className="text-[9px] text-slate-400 leading-normal mt-0.5 font-medium">
                      Click any detected URL inside the JSON tree to load it in the active Chrome tab instantly.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
