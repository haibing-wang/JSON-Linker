import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'JSON Linker',
    description: 'View JSON files and display embedded URLs in Chrome',
    permissions: ['sidePanel', 'storage', 'tabs'],
    host_permissions: ['<all_urls>'],
    icons: {
      "16": "icons/icon-16.png",
      "48": "icons/icon-48.png",
      "128": "icons/icon-128.png"
    },
    action: {
      default_title: 'Open JSON Linker',
      default_icon: 'icons/icon-48.png'
    },
    side_panel: {
      default_path: 'entrypoints/sidepanel/index.html',
    },
  },
});
