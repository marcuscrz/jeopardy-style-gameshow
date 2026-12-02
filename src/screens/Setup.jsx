import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { navigate, openAudienceWindow } from '../lib/nav.js';
import { loadSession, saveSession, clearSession, onSessionStorageChange } from '../lib/session.js';
import { newSession } from '../lib/game.js';
import { APP_NAME, MIN_TEAMS, MAX_TEAMS } from '../../config.js';

const PREFS_KEY = 'gdgoc-gameshow.setup';

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY)) || {};
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export default function Setup() {
  const [prefs] = useState(loadPrefs);
  const [games, setGames] = useState(null);
  const [listError, setListError] = useState('');
  const [selected, setSelected] = useState(prefs.gameId || '');
  const [teamCount, setTeamCount] = useState(
    Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, prefs.teamCount || MIN_TEAMS))
  );
  const [teamNames, setTeamNames] = useState(() =>
    Array.from({ length: MAX_TEAMS }, (_, i) => prefs.teamNames?.[i] || `Team ${i + 1}`)
  );
  const [mode, setMode] = useState(prefs.mode === 'single' ? 'single' : 'two');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(loadSession);

  const refresh = useCallback(async (selectId) => {
    try {
      const list = await api.listGames();
      setGames(list);
      setListError('');
      setSelected((cur) => {
        const want = selectId ?? cur;
        if (list.some((g) => g.id === want)) return want;
        return (list.find((g) => !g.error) || list[0])?.id || '';
      });
    } catch (err) {
      setListError(err.message);
      setGames([]);
    }
  }, []);

  useEffect(() => {
    document.title = APP_NAME;
    refresh();
    return onSessionStorageChange(setActive);
  }, [refresh]);

  useEffect(() => {
    savePrefs({ gameId: selected, teamCount, teamNames, mode });
  }, [selected, teamCount, teamNames, mode]);

  const game = games?.find((g) => g.id === selected);

  async function run(fn) {
    setBusy(true);
    setMessage('');
    try {
      await fn();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  const createGame = () =>
    run(async () => {
      const title = window.prompt('Name for the new game:', 'New Game');
      if (title === null) return;
      const { id } = await api.createGame(title);
      navigate(`#/editor/${encodeURIComponent(id)}`);
    });

  const duplicateGame = () =>
    run(async () => {
      const { id } = await api.duplicateGame(selected);
      await refresh(id);
    });

  const renameGame = () =>
    run(async () => {
      const title = window.prompt('New name for this game:', game.title);
      if (title === null || !title.trim()) return;
      const { id } = await api.renameGame(selected, title);
      await refresh(id);
    });

  const deleteGame = () =>
    run(async () => {
      if (!window.confirm(`Delete "${game.title}"? (A backup is kept as games/${selected}.json.bak)`)) return;
      await api.deleteGame(selected);
      await refresh();
    });

  const startGame = () =>
    run(async () => {
      const data = await api.getGame(selected);
      const names = teamNames.slice(0, teamCount).map((n, i) => n.trim() || `Team ${i + 1}`);
      saveSession(newSession({ gameId: selected, game: data, teamNames: names, mode }));
      navigate('#/host');
    });

  const endActive = () => {
    if (!window.confirm('End the game in progress? Scores will be lost.')) return;
    clearSession();
    setActive(null);
  };

  return (
    <div className="page setup">
      <header className="topbar">
        <span className="brand">{APP_NAME}</span>
        <div className="spacer" />
        <button className="btn" onClick={openAudienceWindow}>
          Open audience screen
        </button>
      </header>

      <div className="setup-body">
        {active && (
          <div className="panel banner">
            <span>
              A game is in progress: <strong>{active.game?.title}</strong>
            </span>
            <div className="spacer" />
            <button className="btn primary" onClick={() => navigate('#/host')}>
              Resume game
            </button>
            <button className="btn danger" onClick={endActive}>
              End game
            </button>
          </div>
        )}

        <section className="panel">
          <h2>1. Choose a game</h2>
          {listError && <div className="error-box">{listError}</div>}
          {games === null ? (
            <p className="muted">Loading games…</p>
          ) : games.length === 0 && !listError ? (
            <p className="muted">No games yet in /games. Create one to get started.</p>
          ) : (
            <ul className="game-list">
              {games.map((g) => (
                <li key={g.id}>
                  <label className={`game-item ${g.id === selected ? 'selected' : ''} ${g.error ? 'broken' : ''}`}>
                    <input type="radio" name="game" checked={g.id === selected} onChange={() => setSelected(g.id)} />
                    <span className="game-item-title">{g.error ? `⚠ ${g.id}.json` : g.title}</span>
                    <span className="muted">
                      {g.error ? 'Cannot be loaded' : `${g.categories} categories × ${g.rows} rows`}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {game?.error && (
            <div className="error-box">
              <strong>This game file has a problem:</strong> {game.error}
              <div className="muted">Fix it in VS Code, then click Refresh.</div>
            </div>
          )}
          <div className="row wrap">
            <button className="btn" disabled={busy} onClick={createGame}>
              New game
            </button>
            <button
              className="btn"
              disabled={!!(busy || !game || game.error || active)}
              title={active ? 'End the game in progress to edit' : undefined}
              onClick={() => navigate(`#/editor/${encodeURIComponent(selected)}`)}
            >
              Edit
            </button>
            <button className="btn" disabled={!!(busy || !game || game.error)} onClick={duplicateGame}>
              Duplicate
            </button>
            <button className="btn" disabled={!!(busy || !game || game.error)} onClick={renameGame}>
              Rename
            </button>
            <button className="btn danger" disabled={!!(busy || !game)} onClick={deleteGame}>
              Delete
            </button>
            <div className="spacer" />
            <button className="btn" disabled={busy} onClick={() => refresh()}>
              Refresh
            </button>
          </div>
        </section>

        <section className="panel">
          <h2>2. Teams</h2>
          <div className="row">
            <span className="muted">Number of teams:</span>
            {Array.from({ length: MAX_TEAMS - MIN_TEAMS + 1 }, (_, i) => MIN_TEAMS + i).map((n) => (
              <button key={n} className={`btn small ${n === teamCount ? 'primary' : ''}`} onClick={() => setTeamCount(n)}>
                {n}
              </button>
            ))}
          </div>
          <div className="team-inputs">
            {teamNames.slice(0, teamCount).map((name, i) => (
              <input
                key={i}
                className="input"
                value={name}
                maxLength={40}
                placeholder={`Team ${i + 1}`}
                onChange={(e) => setTeamNames((all) => all.map((n, j) => (j === i ? e.target.value : n)))}
              />
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>3. Mode</h2>
          <div className="mode-options">
            <label className={`mode-option ${mode === 'two' ? 'selected' : ''}`}>
              <input type="radio" name="mode" checked={mode === 'two'} onChange={() => setMode('two')} />
              <strong>Two-screen</strong>
              <span className="muted">Host controls on the laptop, audience screen on the projector.</span>
            </label>
            <label className={`mode-option ${mode === 'single' ? 'selected' : ''}`}>
              <input type="radio" name="mode" checked={mode === 'single'} onChange={() => setMode('single')} />
              <strong>Single-screen</strong>
              <span className="muted">One window shows the board and the host controls.</span>
            </label>
          </div>
        </section>

        {message && <div className="error-box">{message}</div>}

        <div className="row">
          <div className="spacer" />
          {active && <span className="muted">End the game in progress to start a new one.</span>}
          <button className="btn primary big" disabled={!!(busy || !game || game.error || active)} onClick={startGame}>
            Start game
          </button>
        </div>
      </div>
    </div>
  );
}
