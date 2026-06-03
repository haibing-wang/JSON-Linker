# JSON Linker

A sleek, premium, and local-first Chrome Side Panel extension designed to parse, interact with, edit, and navigate through JSON documents. By automatically identifying URL strings and transforming them into clickable link badges, **JSON Linker** acts as a generic portal to quickly verify, audit, and browse sites declared inside your structured data.

---

## 🌟 Key Features

*   **Interactive Tree Viewer**: View nested JSON files with visual nesting guides and collapsing controls.
*   **Rich Syntax Highlighting**: Color-coded rendering for all JSON value types (Keys, Strings, Numbers, Booleans, and Nulls) for instant readability.
*   **Auto-Nav URL Chips**: Any string starting with `http://` or `https://` is automatically transformed into an interactive badge:
    *   **Direct Click**: Instantly navigates the **active tab** in the current window to the target URL.
    *   **External Icon Click**: Opens the URL in a **new background tab** so your active workspace remains intact.
*   **Real-time Node CRUD**: Modify keys, values, append child fields, add array elements, or delete nodes directly within the interactive tree. Edited strings that match the URL format are dynamically re-rendered as interactive chips in real-time.
*   **Local-First Storage**: Built on `chrome.storage.local`—all JSON files and edits stay on your machine.
*   **File Library & Metadata**: Drag-and-drop or upload multiple JSON files, view size metrics, track URL counts, search through files, or paste raw JSON directly in the sidebar drawer.
*   **Search & Highlight**: Instant filter highlighting matching keys and values in yellow as you type.

---

## 🛠️ Technology Stack

*   **Runtime/Packaging**: [WXT (Web Extension Toolbox)](https://wxt.dev/) — Manifest V3 compliant.
*   **Bundler**: Vite 5
*   **Frontend Core**: React 18 & TypeScript
*   **Styling**: TailwindCSS & Custom CSS
*   **Icons**: Lucide React
*   **Fonts**: *Plus Jakarta Sans* (UI) and *JetBrains Mono* (JSON Tree) loaded via Google Fonts.

---

## 📂 Directory Structure

```text
├── docs/                      # Technical manuals and developer guides (Chinese)
├── src/
│   ├── components/            # Interactive React UI Components
│   │   ├── JsonSidebar.tsx    # Slide-out file drawer (Ingestion, Pasting, and File management)
│   │   ├── JsonTreeNode.tsx   # Recursive tree node rendering with CRUD form fields
│   │   └── JsonViewer.tsx     # Main workspace containing search, action bars, and root node
│   ├── entrypoints/
│   │   ├── background.ts      # Extension entrypoint for launching side-panel
│   │   └── sidepanel/         # Side Panel HTML & main App wrapper
│   │       ├── App.tsx        # Main container coordinating sidebar drawer and tree views
│   │       └── index.html     # HTML template loading Google Fonts and app styles
│   ├── hooks/                 # Custom React hooks
│   │   ├── useJsonFiles.ts    # Operations for file uploads, size tracking, and CRUD saves
│   │   └── useStorage.ts      # Wrapper around local storage v1
│   ├── public/                # Static assets (Icon images registered in manifest)
│   ├── styles/                # Stylesheets (globals.css containing font rules)
│   ├── types/                 # TypeScript models and configurations
│   └── utils/                 # Utilities (immutable path update & deletion helpers)
├── tsconfig.json              # TypeScript Configuration
├── wxt.config.ts              # WXT build config, permissions, & manifest declarations
└── package.json               # Scripts and project dependencies
```

---

## 💾 Data Schema (Storage v1)

All files are structured inside `chrome.storage.local` under the key `json_linker_config_v1` using the following schemas:

```typescript
export interface JsonFile {
  id: string;          // Unique identifier (format: file_171738...)
  name: string;        // Ingested file name (e.g., "products.json")
  data: any;           // Decoded JSON contents (arbitrary Object, Array, or Primitive)
  size: number;        // File size in bytes
  urlCount: number;    // Pre-calculated occurrences of URL strings
  uploadedAt: string;  // ISO string timestamp
}

export interface JsonLinkerConfig {
  version: string;     // Schema version (currently '1.0')
  files: JsonFile[];   // Ingested JSON collection
}
```

---

## 🚀 Getting Started for Developers

### Prerequisites

*   Make sure you have Node.js installed.
*   We use `pnpm` as the package manager. If you don't have it, install it globally via:
    ```bash
    npm install -g pnpm
    ```

### Development Setup

1.  **Clone the repository** and navigate to the project directory.
2.  **Install dependencies**:
    ```bash
    pnpm install
    ```
3.  **Start the development server**:
    ```bash
    pnpm dev
    ```
    *WXT will boot up a development-mode Chrome browser with the extension pre-loaded. It supports Hot Module Replacement (HMR) for file updates.*

4.  **Load the extension manually (if needed)**:
    *   Open Chrome and go to `chrome://extensions/`.
    *   Enable **Developer mode** in the top right.
    *   Click **Load unpacked** and select the `.output/chrome-mv3` folder inside the project root.

---

## 📦 Building and Packaging

*   **Production Build**: Runs type-checking and compiles the optimized extension bundle:
    ```bash
    pnpm build
    ```
    *The production extension files will be output to `.output/chrome-mv3/`.*

*   **Zip for Distribution**: Package the built folder into a zip file for deployment or publishing:
    ```bash
    pnpm zip
    ```

---

## 🤝 Development & Contributions

*   **CRUD Utilities**: All mutations to the JSON tree are immutable. They utilize path arrays `(string | number)[]` mapped through recursive helpers in [utils/jsonHelper.ts](file:///Users/wanghaibing/code/chrome/crawler-sidepanel/src/utils/jsonHelper.ts). Any updates to helper functions should be tested accordingly.
*   **Adding Styles**: Component styling utilizes standard Tailwind CSS classes. Ensure responsiveness for narrow screen widths as the Chrome side panel is designed to run alongside standard browser tabs.
