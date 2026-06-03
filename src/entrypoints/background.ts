import { defineBackground } from 'wxt/sandbox';

export default defineBackground(() => {
  console.log('JSON Linker Background Script Initialized');

  // Configure extension to open the side panel when the action button (icon) is clicked.
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error('Error setting panel behavior:', error));
});
