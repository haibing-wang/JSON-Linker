# JSON Linker 开发者文档 (Dev README)

本文件旨在为后续接手的开发者或 AI Agent 提供项目架构、数据设计及开发规范的深度总结。

---

## 1. 项目概览
**JSON Linker** 是一款基于 [WXT](https://wxt.dev/) 框架开发的 Chrome 侧边栏扩展。它的核心功能是为用户提供通用的 JSON 文件查看器，自动识别其中的 URL 字段，并支持点击该 URL 直接在 Chrome 浏览器当前活动标签页（或新标签页）中打开，适用于需要快速核对、查阅 JSON 中链接数据的场景。

---

## 2. 核心架构设计

### 2.1 技术栈
- **框架**: React 18 + WXT (Web Extension Toolbox)
- **样式**: TailwindCSS (原子化 CSS)
- **图标**: Lucide-React
- **构建工具**: Vite (由 WXT 集成)
- **存储**: `chrome.storage.local`

### 2.2 状态管理逻辑
项目采用了基于自定义 Hook 的分层状态管理模式，以应对 Chrome Extension 环境下的异步存储特性：
1. **`useStorage` (底层)**: 处理与 `chrome.storage.local` 的原始同步。
   - **版本隔离**: 使用 `STORAGE_KEY = 'json_linker_config_v1'` 隔离旧版 `crawler-sidepanel` 的数据结构。
2. **`useJsonFiles` (业务层)**: 封装了 JSON 文件的 CRUD（添加/粘贴、删除、清除所有数据）等业务逻辑。
3. **组件通信**:
   - `App.tsx` 充当总容器，协调侧边栏抽屉的状态与当前选中的 JSON 文件。
   - `JsonSidebar` 负责文件上传、粘贴及文件库管理。
   - `JsonViewer` 负责加载选中的 JSON 树。

---

## 3. 数据模型 (Schema v1)

系统采用通用化设计，不再依赖特定业务的标签。

### 3.1 JsonFile 对象
```typescript
interface JsonFile {
  id: string;          // 唯一标识 (格式: file_171738...)
  name: string;        // 文件名 (例如: config.json)
  data: any;           // 解析后的 JSON 数据 (支持任意 Object/Array/Primitive 结构)
  size: number;        // 文件大小 (字节)
  urlCount: number;    // 包含的有效 URL 数量
  uploadedAt: string;  // ISO 格式的上传时间
}
```

### 3.2 JsonLinkerConfig 根配置
```typescript
interface JsonLinkerConfig {
  version: string;     // 配置版本 (默认: '1.0')
  files: JsonFile[];   // 用户上传的所有 JSON 文件列表
}
```

---

## 4. 关键组件说明

- **`JsonTreeNode.tsx`**:
  - **核心渲染单元**: 递归式树状组件。可针对 Object、Array 进行折叠/展开，并为 Primitive 类型应用不同的语法高亮。
  - **URL 自动识别**: 调用 `isUrl` 辅助函数检测字符串是否以 `http://` 或 `https://` 开头。若是，则渲染为带有专属徽标的超链接芯片。
  - **点击跳转**: 点击超链接芯片主体会在当前窗口的活动标签页加载此 URL (`chrome.tabs.update`)；点击芯片右侧的小图标会在新标签页打开该链接 (`chrome.tabs.create`)。

- **`JsonViewer.tsx`**:
  - 核心工作区容器。
  - 提供 “Expand All” 和 “Collapse All” 的全局控制（通过重置 `treeKey` 强制重绘子树）。
  - 集成关键字高亮过滤框 (`searchTerm`)，高亮匹配的 Key 及 Value。
  - 提供一键复制原始 JSON 至剪贴板的功能。

- **`JsonSidebar.tsx`**:
  - 侧边栏文件库抽屉。支持本地 JSON 文件拖拽/上传，以及弹窗中直接粘贴 Raw JSON 数据并保存为虚拟文件。

---

## 5. 导航与权限规范

1. **当前窗口导航**: 
   - 依据用户要求，点击 URL 默认在 Chrome 当前窗口的当前标签页中显示。
   - 实现方式为：先调用 `chrome.tabs.query({ active: true, currentWindow: true })` 获取活动 Tab ID，再调用 `chrome.tabs.update(tabId, { url })`。
2. **安全与权限**:
   - `manifest` 声明了 `tabs` 和 `storage` 权限。
   - `host_permissions` 包含 `<all_urls>` 以确保跨域正常。

---

## 6. 常用命令
- `pnpm dev`: 启动开发监听（默认会打开测试浏览器）
- `pnpm build`: 构建生产版本，并进行 TypeScript 检查
