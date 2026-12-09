// Sthamly: right-click menu. Selected text clipboard par copy karke Sthamly chat kholta hai.
const CHAT_URL = "https://www.sthamly.com/chat";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "sthamly-ask",
    title: "Sthamly se poochhein",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "sthamly-ask" || !tab?.id) return;
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (text) => navigator.clipboard.writeText(text).catch(() => {}),
    args: [info.selectionText || ""],
  });
  chrome.tabs.create({ url: CHAT_URL });
});
