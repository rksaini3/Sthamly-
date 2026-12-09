// Sthamly: popup ke buttons. Page ka text copy karta hai, ya chat kholta hai.
const CHAT_URL = "https://www.sthamly.com/chat";
const msg = document.getElementById("msg");

document.getElementById("open").addEventListener("click", () => {
  chrome.tabs.create({ url: CHAT_URL });
});

document.getElementById("summarize").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => (document.body?.innerText || "").slice(0, 6000),
  });
  const text = result?.result || "";
  await navigator.clipboard.writeText(
    "इस पेज का छोटा सारांश बनाओ:\n\n" + text
  );
  msg.textContent = "Text copy ho gaya. Chat mein paste karein.";
  chrome.tabs.create({ url: CHAT_URL });
});
