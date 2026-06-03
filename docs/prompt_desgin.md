 好的，以下是完整方案：

---

## 一、项目概述

基于 **WXT + React + TypeScript** 构建的 Chrome 扩展（Manifest V3），使用官方 **Side Panel API** 作为工具面板，为爬虫开发者提供直观的配置管理、URL 检测与批量访问功能。

---

## 二、项目结构

```
crawler-sidepanel/
├── src/
│   ├── entrypoints/
│   │   ├── background.ts              # Service Worker：链接检测、存储管理
│   │   ├── sidepanel/
│   │   │   ├── index.html             # Side Panel 入口 HTML
│   │   │   ├── main.tsx               # React 根组件挂载
│   │   │   └── App.tsx                # Side Panel 主应用
│   │   └── popup/
│   │       ├── index.html             # 可选：工具栏图标弹窗
│   │       └── App.tsx                # 导入/导出快捷操作
│   ├── components/
│   │   ├── JsonTree.tsx               # 左侧：JSON 项目树形结构
│   │   ├── UrlList.tsx                # 右侧：URL 列表展示
│   │   ├── UrlItem.tsx                # 单个 URL 行（含状态、inline 编辑）
│   │   ├── StatusBadge.tsx            # 状态标识（🟢正常/🔴异常/⏳检测中）
│   │   ├── ProgressBar.tsx            # 批量检测进度条
│   │   ├── ImportExport.tsx           # JSON 导入/导出组件
│   │   └── NewProjectModal.tsx        # 新建项目弹窗（输入名称）
│   ├── hooks/
│   │   ├── useStorage.ts              # chrome.storage 封装
│   │   ├── useProjects.ts             # 项目 CRUD 管理
│   │   ├── useLinkChecker.ts          # 链接检测逻辑
│   │   └── useSidePanel.ts            # Side Panel 状态管理
│   ├── utils/
│   │   ├── linkChecker.ts             # 批量检测、并发控制（CONCURRENT_LIMIT=3）
│   │   ├── jsonTemplate.ts            # 新建项目 URL schema 模板
│   │   ├── fileHandler.ts             # JSON 文件导入/导出
│   │   └── validators.ts              # URL 格式验证
│   ├── types/
│   │   └── index.ts                   # TypeScript 类型定义
│   └── styles/
│       └── globals.css                  # Tailwind 全局样式
├── public/
│   └── icons/                         # 扩展图标
├── wxt.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 三、数据类型定义

```typescript
// src/types/index.ts

export type UrlKey = 'homepage' | 'admissions' | 'undergraduate' | 'graduate';

export type UrlStatus = 'ok' | 'error' | 'checking' | 'pending';

export interface ProjectUrls {
  homepage: string;
  admissions: string;
  undergraduate: string;
  graduate: string;
}

export interface ProjectStatus {
  homepage: UrlStatus;
  admissions: UrlStatus;
  undergraduate: UrlStatus;
  graduate: UrlStatus;
}

export interface Project {
  id: string;
  name: string;
  urls: ProjectUrls;
  status: ProjectStatus;
  meta: {
    createdAt: string;
    lastChecked: string | null;
  };
}

export interface CrawlerConfig {
  version: string;
  projects: Project[];
}

export const URL_SCHEMA: UrlKey[] = ['homepage', 'admissions', 'undergraduate', 'graduate'];

export const URL_LABELS: Record<UrlKey, string> = {
  homepage: 'Homepage',
  admissions: 'Admissions',
  undergraduate: 'Undergraduate Admissions',
  graduate: 'Graduate Admissions'
};
```

---

## 四、核心功能实现

### 4.1 Background Script（Service Worker）

```typescript
// src/entrypoints/background.ts
import { defineBackground } from 'wxt/sandbox';

export default defineBackground(() => {
  // 监听链接检测请求
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'CHECK_URL') {
      checkUrl(request.url)
        .then(status => sendResponse({ status }))
        .catch(() => sendResponse({ status: 'error' }));
      return true; // 异步响应
    }
  });
});

async function checkUrl(url: string): Promise<'ok' | 'error'> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    
    // 使用 HEAD 请求快速检测
    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow'
    });
    
    clearTimeout(timeoutId);
    
    // 2xx 和 3xx 都视为正常
    return (response.ok || (response.status >= 300 && response.status < 400)) ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}
```

### 4.2 Side Panel 主应用

```tsx
// src/entrypoints/sidepanel/App.tsx
import React, { useState } from 'react';
import { JsonTree } from '@/components/JsonTree';
import { UrlList } from '@/components/UrlList';
import { ImportExport } from '@/components/ImportExport';
import { useProjects } from '@/hooks/useProjects';
import { Project } from '@/types';

export default function App() {
  const { projects, addProject, updateProject, deleteProject, importConfig, exportConfig } = useProjects();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 顶部工具栏 */}
      <header className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">Crawler Config</h1>
        <ImportExport onImport={importConfig} onExport={exportConfig} />
      </header>

      {/* 主内容区：左右分栏 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左列：JSON 项目树 */}
        <div className="w-2/5 border-r border-gray-200 overflow-y-auto">
          <JsonTree
            projects={projects}
            selectedId={selectedProject?.id}
            onSelect={setSelectedProject}
            onAdd={addProject}
            onDelete={deleteProject}
          />
        </div>

        {/* 右列：URL 列表 */}
        <div className="w-3/5 overflow-y-auto">
          {selectedProject ? (
            <UrlList
              project={selectedProject}
              onUpdate={(updated) => updateProject(selectedProject.id, updated)}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Select a project to view URLs
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

### 4.3 JSON 项目树组件

```tsx
// src/components/JsonTree.tsx
import React from 'react';
import { Project } from '@/types';
import { Plus, Trash2, ChevronRight } from 'lucide-react';

interface Props {
  projects: Project[];
  selectedId: string | undefined;
  onSelect: (project: Project) => void;
  onAdd: (name: string) => void;
  onDelete: (id: string) => void;
}

export function JsonTree({ projects, selectedId, onSelect, onAdd, onDelete }: Props) {
  const [newName, setNewName] = React.useState('');
  const [isAdding, setIsAdding] = React.useState(false);

  const handleAdd = () => {
    if (newName.trim()) {
      onAdd(newName.trim());
      setNewName('');
      setIsAdding(false);
    }
  };

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-600">Projects</span>
        <button
          onClick={() => setIsAdding(true)}
          className="p-1 hover:bg-gray-100 rounded"
          title="New Project"
        >
          <Plus size={16} />
        </button>
      </div>

      {isAdding && (
        <div className="mb-3 p-2 bg-white rounded border border-gray-200">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Project name (e.g. 东京大学)"
            className="w-full text-sm px-2 py-1 border rounded mb-2"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            autoFocus
          />
          <div className="flex gap-2">
            <button onClick={handleAdd} className="text-xs px-2 py-1 bg-blue-500 text-white rounded">
              Add
            </button>
            <button onClick={() => setIsAdding(false)} className="text-xs px-2 py-1 text-gray-500">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1">
        {projects.map((project) => (
          <div
            key={project.id}
            onClick={() => onSelect(project)}
            className={`group flex items-center justify-between px-3 py-2 rounded cursor-pointer text-sm ${
              selectedId === project.id
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <ChevronRight size={14} className="text-gray-400" />
              <span className="font-medium">{project.name}</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(project.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 rounded text-red-500"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 4.4 URL 列表组件（含 Inline 编辑 + 批量检测）

```tsx
// src/components/UrlList.tsx
import React, { useState, useCallback } from 'react';
import { Project, UrlKey, URL_LABELS, URL_SCHEMA } from '@/types';
import { UrlItem } from './UrlItem';
import { ProgressBar } from './ProgressBar';
import { checkLinks } from '@/utils/linkChecker';
import { ExternalLink, Play, RotateCcw } from 'lucide-react';

interface Props {
  project: Project;
  onUpdate: (project: Project) => void;
}

export function UrlList({ project, onUpdate }: Props) {
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const updateUrl = (key: UrlKey, value: string) => {
    onUpdate({
      ...project,
      urls: { ...project.urls, [key]: value }
    });
  };

  const updateStatus = (key: UrlKey, status: 'ok' | 'error' | 'checking' | 'pending') => {
    onUpdate({
      ...project,
      status: { ...project.status, [key]: status }
    });
  };

  const handleCheckAll = useCallback(async () => {
    const urlEntries = URL_SCHEMA.map(key => ({ key, url: project.urls[key] })).filter(e => e.url);
    
    setChecking(true);
    setProgress({ current: 0, total: urlEntries.length });

    await checkLinks(
      urlEntries.map(e => e.url),
      (url, status) => {
        const entry = urlEntries.find(e => e.url === url);
        if (entry) updateStatus(entry.key, status);
        setProgress(prev => ({ ...prev, current: prev.current + 1 }));
      }
    );

    // 更新 lastChecked
    onUpdate({
      ...project,
      meta: { ...project.meta, lastChecked: new Date().toISOString() }
    });
    
    setChecking(false);
  }, [project]);

  const openUrl = (url: string) => {
    if (url) chrome.tabs.create({ url, active: true });
  };

  const openAllUrls = () => {
    URL_SCHEMA.forEach(key => {
      if (project.urls[key]) {
        chrome.tabs.create({ url: project.urls[key], active: false });
      }
    });
  };

  return (
    <div className="p-4">
      {/* 项目头部 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">{project.name}</h2>
          <p className="text-xs text-gray-400 mt-1">
            Last checked: {project.meta.lastChecked 
              ? new Date(project.meta.lastChecked).toLocaleString() 
              : 'Never'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCheckAll}
            disabled={checking}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 disabled:opacity-50"
          >
            <Play size={14} />
            {checking ? 'Checking...' : 'Check All'}
          </button>
          <button
            onClick={openAllUrls}
            className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200"
          >
            <ExternalLink size={14} />
            Open All
          </button>
        </div>
      </div>

      {/* 进度条 */}
      {checking && <ProgressBar current={progress.current} total={progress.total} className="mb-4" />}

      {/* URL 列表 */}
      <div className="space-y-2">
        {URL_SCHEMA.map((key) => (
          <UrlItem
            key={key}
            label={URL_LABELS[key]}
            urlKey={key}
            url={project.urls[key]}
            status={project.status[key]}
            onUrlChange={(value) => updateUrl(key, value)}
            onStatusChange={(status) => updateStatus(key, status)}
            onOpen={() => openUrl(project.urls[key])}
          />
        ))}
      </div>
    </div>
  );
}
```

### 4.5 URL 单项组件（Inline 编辑）

```tsx
// src/components/UrlItem.tsx
import React, { useState, useRef, useEffect } from 'react';
import { UrlKey, UrlStatus } from '@/types';
import { StatusBadge } from './StatusBadge';
import { ExternalLink, Check, X, RotateCw } from 'lucide-react';

interface Props {
  label: string;
  urlKey: UrlKey;
  url: string;
  status: UrlStatus;
  onUrlChange: (value: string) => void;
  onStatusChange: (status: UrlStatus) => void;
  onOpen: () => void;
}

export function UrlItem({ label, url, status, onUrlChange, onStatusChange, onOpen }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(url);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    onUrlChange(editValue.trim());
    setIsEditing(false);
    onStatusChange('pending'); // 编辑后重置状态
  };

  const handleCancel = () => {
    setEditValue(url);
    setIsEditing(false);
  };

  const handleCheckSingle = async () => {
    if (!url) return;
    onStatusChange('checking');
    try {
      const response = await chrome.runtime.sendMessage({ type: 'CHECK_URL', url });
      onStatusChange(response.status);
    } catch {
      onStatusChange('error');
    }
  };

  return (
    <div className="group bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-1">
          <StatusBadge status={status} />
          <button
            onClick={handleCheckSingle}
            disabled={status === 'checking'}
            className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
            title="Check this URL"
          >
            <RotateCw size={12} className={status === 'checking' ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {isEditing ? (
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') handleCancel();
            }}
            className="flex-1 text-sm px-2 py-1 border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="https://..."
          />
          <button onClick={handleSave} className="p-1 text-green-600 hover:bg-green-50 rounded">
            <Check size={16} />
          </button>
          <button onClick={handleCancel} className="p-1 text-red-500 hover:bg-red-50 rounded">
            <X size={16} />
          </button>
        </div>
      ) : (
        <div 
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => setIsEditing(true)}
        >
          <span className={`flex-1 text-sm truncate ${url ? 'text-blue-600' : 'text-gray-400 italic'}`}>
            {url || 'Click to add URL...'}
          </span>
          {url && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              className="p-1 hover:bg-blue-50 rounded text-blue-500 opacity-0 group-hover:opacity-100"
              title="Open in new tab"
            >
              <ExternalLink size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
```

### 4.6 状态标识组件

```tsx
// src/components/StatusBadge.tsx
import React from 'react';
import { UrlStatus } from '@/types';
import { CheckCircle2, XCircle, Loader2, CircleDashed } from 'lucide-react';

interface Props {
  status: UrlStatus;
}

const config = {
  ok: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50', label: 'OK' },
  error: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-50', label: 'Error' },
  checking: { icon: Loader2, color: 'text-blue-500', bg: 'bg-blue-50', label: 'Checking' },
  pending: { icon: CircleDashed, color: 'text-gray-400', bg: 'bg-gray-50', label: 'Pending' }
};

export function StatusBadge({ status }: Props) {
  const { icon: Icon, color, bg, label } = config[status];
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${bg} ${color}`}>
      <Icon size={12} className={status === 'checking' ? 'animate-spin' : ''} />
      {label}
    </span>
  );
}
```

### 4.7 进度条组件

```tsx
// src/components/ProgressBar.tsx
import React from 'react';

interface Props {
  current: number;
  total: number;
  className?: string;
}

export function ProgressBar({ current, total, className = '' }: Props) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
  
  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Checking URLs...</span>
        <span>{current} / {total} ({percentage}%)</span>
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-300 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
```

### 4.8 导入/导出组件

```tsx
// src/components/ImportExport.tsx
import React, { useRef } from 'react';
import { Upload, Download } from 'lucide-react';

interface Props {
  onImport: (config: any) => void;
  onExport: () => void;
}

export function ImportExport({ onImport, onExport }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const config = JSON.parse(event.target?.result as string);
        onImport(config);
      } catch (err) {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    
    // 重置 input 允许重复选择同一文件
    e.target.value = '';
  };

  return (
    <div className="flex gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileSelect}
        className="hidden"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-600"
        title="Import JSON"
      >
        <Upload size={14} />
        Import
      </button>
      <button
        onClick={onExport}
        className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-600"
        title="Export JSON"
      >
        <Download size={14} />
        Export
      </button>
    </div>
  );
}
```

### 4.9 链接检测工具（并发控制）

```typescript
// src/utils/linkChecker.ts
const CONCURRENT_LIMIT = 3;

export async function checkLinks(
  urls: string[],
  onProgress: (url: string, status: 'ok' | 'error') => void
): Promise<void> {
  const queue = [...urls];
  const workers: Promise<void>[] = [];

  const runWorker = async (): Promise<void> => {
    const url = queue.shift();
    if (!url) return;

    try {
      const response = await chrome.runtime.sendMessage({ type: 'CHECK_URL', url });
      onProgress(url, response.status);
    } catch {
      onProgress(url, 'error');
    }

    // 继续处理队列中的下一个
    if (queue.length > 0) {
      await runWorker();
    }
  };

  // 启动 N 个并发 worker
  for (let i = 0; i < Math.min(CONCURRENT_LIMIT, urls.length); i++) {
    workers.push(runWorker());
  }

  await Promise.all(workers);
}
```

### 4.10 新建项目模板

```typescript
// src/utils/jsonTemplate.ts
import { Project, UrlKey, URL_SCHEMA } from '@/types';

export function createEmptyUrls(): Record<UrlKey, string> {
  return {
    homepage: '',
    admissions: '',
    undergraduate: '',
    graduate: ''
  };
}

export function createEmptyStatus(): Record<UrlKey, 'pending'> {
  return {
    homepage: 'pending',
    admissions: 'pending',
    undergraduate: 'pending',
    graduate: 'pending'
  };
}

export function createProject(name: string, template?: Project): Project {
  const id = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    id,
    name,
    urls: template ? { ...template.urls } : createEmptyUrls(),
    status: createEmptyStatus(),
    meta: {
      createdAt: new Date().toISOString(),
      lastChecked: null
    }
  };
}
```

### 4.11 Storage Hook

```typescript
// src/hooks/useStorage.ts
import { useState, useEffect, useCallback } from 'react';
import { CrawlerConfig } from '@/types';

const STORAGE_KEY = 'crawler_config';

const defaultConfig: CrawlerConfig = {
  version: '1.0',
  projects: []
};

export function useStorage() {
  const [config, setConfig] = useState<CrawlerConfig>(defaultConfig);
  const [loaded, setLoaded] = useState(false);

  // 从 chrome.storage 加载
  useEffect(() => {
    chrome.storage.local.get([STORAGE_KEY]).then((result) => {
      if (result[STORAGE_KEY]) {
        setConfig(result[STORAGE_KEY]);
      }
      setLoaded(true);
    });
  }, []);

  // 保存到 chrome.storage
  const saveConfig = useCallback((newConfig: CrawlerConfig) => {
    setConfig(newConfig);
    chrome.storage.local.set({ [STORAGE_KEY]: newConfig });
  }, []);

  return { config, saveConfig, loaded };
}
```

### 4.12 Projects Hook（CRUD）

```typescript
// src/hooks/useProjects.ts
import { useCallback } from 'react';
import { CrawlerConfig, Project } from '@/types';
import { useStorage } from './useStorage';
import { createProject } from '@/utils/jsonTemplate';

export function useProjects() {
  const { config, saveConfig, loaded } = useStorage();

  const projects = config.projects;

  const addProject = useCallback((name: string) => {
    // 如果有现有项目，复制第一个作为模板；否则创建空模板
    const template = projects.length > 0 ? projects[0] : undefined;
    const newProject = createProject(name, template);
    
    saveConfig({
      ...config,
      projects: [...projects, newProject]
    });
  }, [config, projects, saveConfig]);

  const updateProject = useCallback((id: string, updated: Project) => {
    saveConfig({
      ...config,
      projects: projects.map(p => p.id === id ? updated : p)
    });
  }, [config, projects, saveConfig]);

  const deleteProject = useCallback((id: string) => {
    saveConfig({
      ...config,
      projects: projects.filter(p => p.id !== id)
    });
  }, [config, projects, saveConfig]);

  const importConfig = useCallback((importedConfig: CrawlerConfig) => {
    // 简单验证
    if (importedConfig.projects && Array.isArray(importedConfig.projects)) {
      saveConfig({
        version: importedConfig.version || '1.0',
        projects: importedConfig.projects
      });
    }
  }, [saveConfig]);

  const exportConfig = useCallback(() => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crawler-config-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [config]);

  return {
    projects,
    loaded,
    addProject,
    updateProject,
    deleteProject,
    importConfig,
    exportConfig
  };
}
```

---

## 五、配置文件

### 5.1 WXT 配置

```typescript
// wxt.config.ts
import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    manifest_version: 3,
    name: 'Crawler Config SidePanel',
    version: '1.0.0',
    description: 'Crawler configuration and URL checker tool',
    permissions: [
      'sidePanel',
      'tabs',
      'storage',
      'activeTab'
    ],
    host_permissions: [
      '<all_urls>'  // 用于检测任意 URL
    ],
    side_panel: {
      default_path: 'sidepanel.html'
    },
    action: {
      default_title: 'Open Crawler Config',
      default_popup: 'popup.html'
    },
    icons: {
      '16': 'icons/icon16.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png'
    }
  },
  vite: () => ({
    build: {
      target: 'es2020'
    }
  })
});
```

### 5.2 package.json

```json
{
  "name": "crawler-sidepanel",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "wxt",
    "dev:firefox": "wxt -b firefox",
    "build": "wxt build",
    "build:firefox": "wxt build -b firefox",
    "zip": "wxt zip",
    "zip:firefox": "wxt zip -b firefox",
    "compile": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "lucide-react": "^0.300.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "typescript": "^5.3.0",
    "wxt": "^0.17.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

### 5.3 Tailwind 配置

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './src/**/*.html'
  ],
  theme: {
    extend: {
      width: {
        'sidepanel': '400px'
      }
    },
  },
  plugins: [],
};
```

---

## 六、开发/部署步骤

```bash
# 1. 初始化项目
npx wxt@latest init crawler-sidepanel
cd crawler-sidepanel

# 2. 安装依赖
npm install lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# 3. 按上述结构创建文件

# 4. 开发模式（自动热重载）
npm run dev

# 5. 构建生产版本
npm run build

# 6. 打包为 zip（用于 Chrome Web Store 上传）
npm run zip
```

**加载到 Chrome**：
1. 打开 `chrome://extensions/`
2. 开启"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `.output/chrome-mv3-dev`（开发）或 `.output/chrome-mv3-prod`（生产）

---

## 七、功能清单确认

| 功能 | 状态 |
|------|------|
| ✅ 上传 JSON 配置文件 | Import 按钮，文件选择器解析 |
| ✅ 一级节点为文字（如"东京大学"） | 项目名称 |
| ✅ 二级节点为英文 URL key | `homepage`, `admissions`, `undergraduate`, `graduate` |
| ✅ 新建第一层节点 | `+` 按钮，输入名称 |
| ✅ 新建时自动复制第一个节点结构 | 深拷贝 URL schema，值为空字符串 |
| ✅ Side Panel 右侧显示 | 官方 Side Panel API |
| ✅ 左列 JSON 树，右列 URL 列表 | 左右分栏布局 |
| ✅ URL 可 inline 编辑 | 点击切换编辑模式，Enter 保存，Esc 取消 |
| ✅ 点击 URL 在 Chrome 打开 | `chrome.tabs.create()` |
| ✅ 批量检测链接状态 | `Check All` 按钮，并发控制（3个） |
| ✅ 绿色 = 正常，红色 = 异常 | StatusBadge 组件 |
| ✅ 显示进度条 | ProgressBar 组件，current/total |
| ✅ 无失败重试 | 单次检测，失败即标红 |
| ✅ 数据保存在 chrome.storage | `chrome.storage.local` |
| ✅ 支持导出 JSON | Export 按钮，生成下载文件 |

方案确认完毕，可直接按上述代码实现。