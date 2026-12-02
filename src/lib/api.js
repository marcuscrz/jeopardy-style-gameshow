const OFFLINE = 'Could not reach the gameshow server. Is `npm start` (or start.bat) still running?';

async function request(method, url, body) {
  const opts = { method, headers: {} };
  if (body instanceof FormData) {
    opts.body = body;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, opts);
  } catch {
    throw new Error(OFFLINE);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || (res.status >= 500 ? OFFLINE : `Request failed (${res.status}).`));
  return data;
}

const enc = encodeURIComponent;

export const api = {
  listGames: () => request('GET', '/api/games'),
  getGame: (id) => request('GET', `/api/games/${enc(id)}`),
  createGame: (title) => request('POST', '/api/games', { title }),
  saveGame: (id, game) => request('PUT', `/api/games/${enc(id)}`, game),
  duplicateGame: (id) => request('POST', `/api/games/${enc(id)}/duplicate`),
  renameGame: (id, title) => request('POST', `/api/games/${enc(id)}/rename`, { title }),
  deleteGame: (id) => request('DELETE', `/api/games/${enc(id)}`),
  uploadImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return request('POST', '/api/images', form);
  },
};

// Game files store images as relative paths like "images/whale.png".
export function imageSrc(path) {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return '/' + path.replace(/^[./\\]+/, '').replace(/\\/g, '/');
}
