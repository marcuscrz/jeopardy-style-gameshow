import { MIN_CATEGORIES, MAX_CATEGORIES, MIN_ROWS, MAX_ROWS } from '../config.js';

export class GameFileError extends Error {}

// Parses a game file, turning a syntax error into a message that points at the line/column.
export function parseGameJson(text, fileName) {
  const clean = text.replace(/^﻿/, '');
  try {
    return JSON.parse(clean);
  } catch (err) {
    let where = '';
    const lineCol = /line (\d+) column (\d+)/.exec(err.message);
    const pos = /position (\d+)/.exec(err.message);
    if (lineCol) {
      where = ` near line ${lineCol[1]}, column ${lineCol[2]}`;
    } else if (pos) {
      const before = clean.slice(0, Number(pos[1]));
      const line = before.split('\n').length;
      const col = Number(pos[1]) - before.lastIndexOf('\n');
      where = ` near line ${line}, column ${col}`;
    }
    const detail = err.message.replace(/\s*\(line \d+ column \d+\)/, '');
    throw new GameFileError(
      `${fileName} is not valid JSON${where}. Common causes: a missing or extra comma, or an unclosed quote/bracket. (${detail})`
    );
  }
}

const isStr = (v) => typeof v === 'string';
const isImg = (v) => v === undefined || v === null || isStr(v);

// Returns a normalized copy of the game, or throws GameFileError describing the first problem found.
export function validateGame(game, fileName = 'Game file') {
  const fail = (msg) => {
    throw new GameFileError(`${fileName}: ${msg}`);
  };
  if (!game || typeof game !== 'object' || Array.isArray(game)) {
    fail('the top level must be an object like { "title": ..., "categories": [...] }.');
  }
  if (!isStr(game.title)) fail('"title" must be a string.');
  if (!Array.isArray(game.categories)) fail('"categories" must be an array.');
  const cats = game.categories;
  if (cats.length < MIN_CATEGORIES || cats.length > MAX_CATEGORIES) {
    fail(`must have ${MIN_CATEGORIES}–${MAX_CATEGORIES} categories (found ${cats.length}).`);
  }
  let rows = null;
  const categories = cats.map((cat, ci) => {
    const label = `category ${ci + 1}`;
    if (!cat || typeof cat !== 'object') fail(`${label} must be an object.`);
    if (!isStr(cat.name)) fail(`${label} needs a string "name".`);
    if (!Array.isArray(cat.tiles)) fail(`${label} ("${cat.name}") needs a "tiles" array.`);
    if (rows === null) rows = cat.tiles.length;
    if (cat.tiles.length !== rows) {
      fail(`${label} ("${cat.name}") has ${cat.tiles.length} rows but category 1 has ${rows}. All categories need the same number of rows.`);
    }
    if (rows < MIN_ROWS || rows > MAX_ROWS) fail(`must have ${MIN_ROWS}–${MAX_ROWS} rows (found ${rows}).`);
    return {
      name: cat.name,
      tiles: cat.tiles.map((t, ri) => {
        const tl = `${label} ("${cat.name}") row ${ri + 1}`;
        if (!t || typeof t !== 'object') fail(`${tl} must be an object.`);
        if (t.question !== undefined && !isStr(t.question)) fail(`${tl}: "question" must be a string.`);
        if (t.answer !== undefined && !isStr(t.answer)) fail(`${tl}: "answer" must be a string.`);
        if (!isImg(t.questionImage)) fail(`${tl}: "questionImage" must be a path string or null.`);
        if (!isImg(t.answerImage)) fail(`${tl}: "answerImage" must be a path string or null.`);
        return {
          question: t.question ?? '',
          answer: t.answer ?? '',
          questionImage: t.questionImage || null,
          answerImage: t.answerImage || null,
        };
      }),
    };
  });
  return { title: game.title, categories };
}
