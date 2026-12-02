import { Fragment, useCallback, useEffect, useState } from 'react';
import ImageField from '../components/ImageField.jsx';
import { api, imageSrc } from '../lib/api.js';
import { navigate } from '../lib/nav.js';
import { loadSession, clearSession, onSessionStorageChange } from '../lib/session.js';
import { tileValue } from '../lib/game.js';
import { APP_NAME, MIN_CATEGORIES, MAX_CATEGORIES, MIN_ROWS, MAX_ROWS } from '../../config.js';

const blankTile = () => ({ question: '', answer: '', questionImage: null, answerImage: null });

export default function Editor({ gameId }) {
  const [active, setActive] = useState(loadSession);

  useEffect(() => onSessionStorageChange(setActive), []);

  if (active) {
    return (
      <div className="page center">
        <div className="panel locked-panel">
          <h2>Game in progress</h2>
          <p>
            The editor is locked while <strong>{active.game?.title}</strong> is being played.
          </p>
          <div className="row">
            <button className="btn" onClick={() => navigate('#/')}>
              Back to setup
            </button>
            <button
              className="btn danger"
              onClick={() => {
                if (!window.confirm('End the game in progress? Scores will be lost.')) return;
                clearSession();
                setActive(null);
              }}
            >
              End game
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <GameEditor gameId={gameId} />;
}

function GameEditor({ gameId }) {
  const [game, setGame] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [sel, setSel] = useState({ c: 0, r: 0 });

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setGame(await api.getGame(gameId));
      setDirty(false);
    } catch (err) {
      setLoadError(err.message);
    }
  }, [gameId]);

  useEffect(() => {
    document.title = `${APP_NAME} — Editor`;
    load();
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = useCallback(async () => {
    if (!game) return;
    setSaving(true);
    setStatus('');
    try {
      await api.saveGame(gameId, game);
      setDirty(false);
      setStatus('Saved');
    } catch (err) {
      setStatus(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }, [game, gameId]);

  // Ctrl+S saves. (Space/Esc have no special meaning here so typing works normally.)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  if (loadError) {
    return (
      <div className="page center">
        <div className="panel error-panel">
          <h2>Could not open this game</h2>
          <p>{loadError}</p>
          <div className="row">
            <button className="btn" onClick={() => navigate('#/')}>
              Back to setup
            </button>
            <button className="btn primary" onClick={load}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!game) return <div className="page center muted">Loading…</div>;

  const rows = game.categories[0].tiles.length;
  const change = (fn) => {
    setGame((g) => fn(structuredClone(g)));
    setDirty(true);
    setStatus('');
  };
  const selC = Math.min(sel.c, game.categories.length - 1);
  const selR = Math.min(sel.r, rows - 1);
  const selTile = game.categories[selC].tiles[selR];
  const setTileField = (field, value) =>
    change((g) => {
      g.categories[selC].tiles[selR][field] = value;
      return g;
    });

  const addCategory = () =>
    change((g) => {
      g.categories.push({ name: `Category ${g.categories.length + 1}`, tiles: Array.from({ length: rows }, blankTile) });
      return g;
    });
  const removeCategory = (c) => {
    const name = game.categories[c].name || `Category ${c + 1}`;
    if (!window.confirm(`Delete the category "${name}" and all ${rows} of its questions?`)) return;
    change((g) => {
      g.categories.splice(c, 1);
      return g;
    });
  };
  const addRow = () =>
    change((g) => {
      g.categories.forEach((cat) => cat.tiles.push(blankTile()));
      return g;
    });
  const removeRow = (r) => {
    if (!window.confirm(`Delete row ${r + 1} (${tileValue(r)} points) and its questions in every category?`)) return;
    change((g) => {
      g.categories.forEach((cat) => cat.tiles.splice(r, 1));
      return g;
    });
  };
  const leave = () => {
    if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) return;
    navigate('#/');
  };

  return (
    <div className="page editor">
      <header className="topbar">
        <button className="btn" onClick={leave}>
          ← Setup
        </button>
        <span className="brand">{APP_NAME}</span>
        <input
          className="input title-input"
          value={game.title}
          placeholder="Game title"
          onChange={(e) =>
            change((g) => {
              g.title = e.target.value;
              return g;
            })
          }
        />
        <div className="spacer" />
        <span className={`save-status ${status.startsWith('Save failed') ? 'bad' : ''}`}>
          {status || (dirty ? 'Unsaved changes' : 'All changes saved')}
        </span>
        <button className="btn primary" disabled={saving || !dirty} onClick={save}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </header>

      <div className="editor-body">
        <div className="editor-grid-wrap">
          <div
            className="editor-grid"
            style={{ gridTemplateColumns: `auto repeat(${game.categories.length}, minmax(140px, 1fr)) auto` }}
          >
            <div />
            {game.categories.map((cat, c) => (
              <div key={`h${c}`} className="editor-cat">
                <input
                  className="input cat-input"
                  value={cat.name}
                  placeholder={`Category ${c + 1}`}
                  onChange={(e) =>
                    change((g) => {
                      g.categories[c].name = e.target.value;
                      return g;
                    })
                  }
                />
                <button
                  className="icon-btn"
                  title="Delete category"
                  disabled={game.categories.length <= MIN_CATEGORIES}
                  onClick={() => removeCategory(c)}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              className="btn add-col"
              style={{ gridRow: `1 / span ${rows + 1}` }}
              disabled={game.categories.length >= MAX_CATEGORIES}
              onClick={addCategory}
              title={`Add category (max ${MAX_CATEGORIES})`}
            >
              + Category
            </button>

            {Array.from({ length: rows }, (_, r) => (
              renderRow(r)
            ))}

            <div />
            <button
              className="btn add-row"
              style={{ gridColumn: `2 / span ${game.categories.length}` }}
              disabled={rows >= MAX_ROWS}
              onClick={addRow}
              title={`Add row (max ${MAX_ROWS})`}
            >
              + Row
            </button>
          </div>
        </div>

        <aside className="panel tile-panel">
          <div className="clue-label">
            {game.categories[selC].name || `Category ${selC + 1}`} · <span className="gold">{tileValue(selR)}</span>
          </div>
          <label className="field">
            <span className="field-label">Question</span>
            <textarea
              className="input"
              rows={4}
              value={selTile.question}
              onChange={(e) => setTileField('question', e.target.value)}
            />
          </label>
          <ImageField label="Question image (optional)" value={selTile.questionImage} onChange={(v) => setTileField('questionImage', v)} />
          <label className="field">
            <span className="field-label">Answer</span>
            <textarea
              className="input"
              rows={3}
              value={selTile.answer}
              onChange={(e) => setTileField('answer', e.target.value)}
            />
          </label>
          <ImageField label="Answer image (optional)" value={selTile.answerImage} onChange={(v) => setTileField('answerImage', v)} />
        </aside>
      </div>
    </div>
  );

  function renderRow(r) {
    return (
      <Fragment key={r}>
        <div className="editor-row-label">
          <span className="gold">{tileValue(r)}</span>
          <button className="icon-btn" title="Delete row" disabled={rows <= MIN_ROWS} onClick={() => removeRow(r)}>
            ×
          </button>
        </div>
        {game.categories.map((cat, c) => {
          const t = cat.tiles[r];
          const empty = !t.question.trim() && !t.questionImage;
          return (
            <button
              key={c}
              className={`editor-tile ${c === selC && r === selR ? 'selected' : ''} ${empty ? 'empty' : ''}`}
              onClick={() => setSel({ c, r })}
            >
              <span className="editor-tile-q">{t.question || (t.questionImage ? '(image)' : 'Empty')}</span>
              <span className="editor-tile-meta">
                {t.questionImage && <img src={imageSrc(t.questionImage)} alt="" />}
                {!t.answer.trim() && !t.answerImage && !empty && <span className="warn">no answer</span>}
              </span>
            </button>
          );
        })}
      </Fragment>
    );
  }
}
