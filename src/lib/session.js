// Game-in-progress state. The host window owns it, persists it to localStorage
// (survives refreshes) and broadcasts every change to the audience window.

const STORAGE_KEY = 'gdgoc-gameshow.session';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gdgoc-gameshow') : null;

export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage full or blocked: the game still works, it just won't survive a refresh.
  }
  channel?.postMessage({ type: 'state', session });
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  channel?.postMessage({ type: 'state', session: null });
}

export function onChannelMessage(handler) {
  if (!channel) return () => {};
  const listener = (e) => handler(e.data);
  channel.addEventListener('message', listener);
  return () => channel.removeEventListener('message', listener);
}

export function postChannelMessage(msg) {
  channel?.postMessage(msg);
}

// Fires when another tab/window changes the session in localStorage.
export function onSessionStorageChange(handler) {
  const listener = (e) => {
    if (e.key === STORAGE_KEY || e.key === null) handler(loadSession());
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
