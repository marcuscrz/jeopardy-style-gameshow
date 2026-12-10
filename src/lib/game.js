// Pure game-state transitions. Each takes a session and returns a new one.
import { POINT_STEP } from '../../config.js';

export const tileKey = (c, r) => `${c}:${r}`;
export const tileValue = (r) => (r + 1) * POINT_STEP;

export function newSession({ gameId, game, teamNames, mode }) {
  return {
    startedAt: Date.now(),
    gameId,
    game,
    mode,
    teams: teamNames.map((name) => ({ name, score: 0 })),
    // tileKey -> { awardedTo: teamIndex | null }. Present = played.
    played: {},
    current: null,
    view: 'board',
  };
}

export function rowCount(game) {
  return game.categories[0]?.tiles.length ?? 0;
}

export function allPlayed(s) {
  return Object.keys(s.played).length >= s.game.categories.length * rowCount(s.game);
}

export function currentTile(s) {
  if (!s.current) return null;
  const { c, r } = s.current;
  const category = s.game.categories[c];
  return { ...category.tiles[r], category: category.name, value: tileValue(r), c, r };
}

function addScore(teams, index, delta) {
  return teams.map((t, i) => (i === index ? { ...t, score: Math.max(0, t.score + delta) } : t));
}

// Played tiles can be reopened (e.g. the host went back to the board too early);
// reopening keeps whichever team already has the tile's points.
export function openTile(s, c, r) {
  if (s.view === 'end') return s;
  const key = tileKey(c, r);
  return {
    ...s,
    played: s.played[key] ? s.played : { ...s.played, [key]: { awardedTo: null } },
    current: { c, r },
    view: 'question',
  };
}

export function revealAnswer(s) {
  return s.view === 'question' ? { ...s, view: 'answer' } : s;
}

export function backToBoard(s) {
  if (s.view !== 'question' && s.view !== 'answer') return s;
  return { ...s, current: null, view: allPlayed(s) ? 'end' : 'board' };
}

// A tile's points belong to one team. Clicking another team moves them;
// clicking the same team again takes them back (undo a misclick).
export function awardTile(s, teamIndex) {
  if (!s.current) return s;
  const key = tileKey(s.current.c, s.current.r);
  const value = tileValue(s.current.r);
  const prev = s.played[key]?.awardedTo ?? null;
  let teams = s.teams;
  if (prev !== null) teams = addScore(teams, prev, -value);
  const next = prev === teamIndex ? null : teamIndex;
  if (next !== null) teams = addScore(teams, next, value);
  return { ...s, teams, played: { ...s.played, [key]: { awardedTo: next } } };
}

export function adjustScore(s, teamIndex, delta) {
  return { ...s, teams: addScore(s.teams, teamIndex, delta) };
}

// Makes a played tile playable again, taking back any points it awarded.
export function resetTile(s, c, r) {
  const key = tileKey(c, r);
  const entry = s.played[key];
  if (!entry) return s;
  const played = { ...s.played };
  delete played[key];
  const teams = entry.awardedTo !== null ? addScore(s.teams, entry.awardedTo, -tileValue(r)) : s.teams;
  const isCurrent = s.current && s.current.c === c && s.current.r === r;
  return { ...s, teams, played, ...(isCurrent ? { current: null, view: 'board' } : {}) };
}

export function endGame(s) {
  return { ...s, current: null, view: 'end' };
}

export function resumeBoard(s) {
  return s.view === 'end' ? { ...s, view: 'board' } : s;
}

export function winnerText(teams) {
  const top = Math.max(...teams.map((t) => t.score));
  const names = teams.filter((t) => t.score === top).map((t) => t.name);
  if (names.length === 1) return `${names[0]} wins!`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} tie!`;
}
