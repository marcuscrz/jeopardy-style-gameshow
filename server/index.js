import express from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseGameJson, validateGame, GameFileError } from './validate.js';
import { SERVER_PORT, MAX_IMAGE_MB, ALLOWED_IMAGE_EXTENSIONS } from '../config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAMES_DIR = path.join(ROOT, 'games');
const IMAGES_DIR = path.join(ROOT, 'images');

await fs.mkdir(GAMES_DIR, { recursive: true });
await fs.mkdir(IMAGES_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '5mb' }));

// ---------- helpers ----------

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,79}$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function gamePath(id) {
  if (!ID_RE.test(id) || id.includes('..')) throw new HttpError(400, `Invalid game name "${id}".`);
  return path.join(GAMES_DIR, `${id}.json`);
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function slugify(title) {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'game';
}

async function uniqueId(base) {
  let id = base;
  for (let n = 2; await exists(path.join(GAMES_DIR, `${id}.json`)); n++) id = `${base}-${n}`;
  return id;
}

async function readGame(id) {
  const file = gamePath(id);
  let text;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch {
    throw new HttpError(404, `Game "${id}" was not found in /games.`);
  }
  return validateGame(parseGameJson(text, `${id}.json`), `${id}.json`);
}

// Validates, backs up the previous version to <id>.json.bak, then writes atomically.
async function writeGame(id, game) {
  const file = gamePath(id);
  const valid = validateGame(game, `${id}.json`);
  if (await exists(file)) await fs.copyFile(file, `${file}.bak`);
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(valid, null, 2) + '\n', 'utf8');
  await fs.rename(tmp, file);
  return valid;
}

function blankGame(title) {
  const tile = () => ({ question: '', answer: '', questionImage: null, answerImage: null });
  return {
    title,
    categories: Array.from({ length: 5 }, (_, i) => ({
      name: `Category ${i + 1}`,
      tiles: Array.from({ length: 5 }, tile),
    })),
  };
}

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

// ---------- games API ----------

app.get('/api/games', wrap(async (req, res) => {
  const files = (await fs.readdir(GAMES_DIR)).filter((f) => f.endsWith('.json')).sort();
  const games = await Promise.all(files.map(async (f) => {
    const id = f.slice(0, -5);
    try {
      const game = await readGame(id);
      return { id, title: game.title, categories: game.categories.length, rows: game.categories[0].tiles.length };
    } catch (err) {
      return { id, title: id, error: err.message };
    }
  }));
  res.json(games);
}));

app.get('/api/games/:id', wrap(async (req, res) => {
  res.json(await readGame(req.params.id));
}));

app.post('/api/games', wrap(async (req, res) => {
  const title = String(req.body?.title || '').trim() || 'New Game';
  const id = await uniqueId(slugify(title));
  await writeGame(id, blankGame(title));
  res.status(201).json({ id });
}));

app.put('/api/games/:id', wrap(async (req, res) => {
  if (!(await exists(gamePath(req.params.id)))) throw new HttpError(404, `Game "${req.params.id}" no longer exists.`);
  res.json(await writeGame(req.params.id, req.body));
}));

app.post('/api/games/:id/duplicate', wrap(async (req, res) => {
  const game = await readGame(req.params.id);
  game.title = `${game.title} (copy)`;
  const id = await uniqueId(`${req.params.id}-copy`);
  await writeGame(id, game);
  res.status(201).json({ id });
}));

app.post('/api/games/:id/rename', wrap(async (req, res) => {
  const oldId = req.params.id;
  const title = String(req.body?.title || '').trim();
  if (!title) throw new HttpError(400, 'Please enter a name.');
  const game = await readGame(oldId);
  game.title = title;
  let id = slugify(title);
  if (id !== oldId) {
    id = await uniqueId(id);
    await fs.rename(gamePath(oldId), gamePath(id));
    if (await exists(`${gamePath(oldId)}.bak`)) await fs.rename(`${gamePath(oldId)}.bak`, `${gamePath(id)}.bak`);
  }
  await writeGame(id, game);
  res.json({ id });
}));

app.delete('/api/games/:id', wrap(async (req, res) => {
  const file = gamePath(req.params.id);
  if (!(await exists(file))) throw new HttpError(404, `Game "${req.params.id}" was not found.`);
  // The deleted file becomes the .bak, so an accidental delete can be recovered by renaming it.
  await fs.rename(file, `${file}.bak`);
  res.json({ ok: true });
}));

// ---------- images ----------

const upload = multer({
  storage: multer.diskStorage({
    destination: IMAGES_DIR,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = slugify(path.basename(file.originalname, ext)).slice(0, 40);
      cb(null, `${base}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_IMAGE_EXTENSIONS.includes(ext) && file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new HttpError(400, `Unsupported file type. Allowed: ${ALLOWED_IMAGE_EXTENSIONS.join(', ')}.`));
  },
});

app.post('/api/images', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, `Image is larger than ${MAX_IMAGE_MB} MB.`));
    if (err) return next(err);
    if (!req.file) return next(new HttpError(400, 'No image was uploaded.'));
    res.status(201).json({ path: `images/${req.file.filename}` });
  });
});

app.use('/images', express.static(IMAGES_DIR));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err instanceof HttpError ? err.status : err instanceof GameFileError ? 422 : err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message || 'Something went wrong.' });
});

app.listen(SERVER_PORT, '127.0.0.1', () => {
  console.log(`Gameshow API listening on http://127.0.0.1:${SERVER_PORT}`);
});
