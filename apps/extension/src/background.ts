// Verdict Chrome Extension - Service Worker (MV3)

chrome.runtime.onInstalled.addListener(() => {
  console.log('Verdict extension installed');

  // 1. Right-click context menu on images
  chrome.contextMenus.create({
    id: 'find-with-verdict',
    title: 'Find with Verdict',
    contexts: ['image'],
  });

  // 2. Set up periodic alarm for price-drop check (every 30 mins)
  chrome.alarms.create('check-price-drops', {
    periodInMinutes: 30,
  });
});

// Context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'find-with-verdict' && info.srcUrl && tab?.id) {
    // Store image URL in local storage for side panel to pick up
    await chrome.storage.local.set({
      pendingImageSearch: {
        imageUrl: info.srcUrl,
        pageUrl: tab.url,
        timestamp: Date.now(),
      },
    });

    // Open side panel
    if (chrome.sidePanel && typeof chrome.sidePanel.open === 'function') {
      await chrome.sidePanel.open({ tabId: tab.id });
    }
  }
});

// In-page badge click -> open side panel
chrome.runtime.onMessage.addListener(async (message, sender) => {
  if (message.action === 'OPEN_VERDICT_SIDE_PANEL') {
    if (message.product) {
      await chrome.storage.local.set({
        activePageProduct: message.product,
      });
    }

    if (sender.tab?.id && chrome.sidePanel && typeof chrome.sidePanel.open === 'function') {
      await chrome.sidePanel.open({ tabId: sender.tab.id });
    }
  }
});

// Periodic price-drop alarm
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'check-price-drops') {
    // Check stored price changed count
    const data = await chrome.storage.local.get(['priceDropCount']);
    const count = data.priceDropCount || 0;
    if (count > 0) {
      chrome.action.setBadgeText({ text: String(count) });
      chrome.action.setBadgeBackgroundColor({ color: '#34A853' }); // Green
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  }
});
