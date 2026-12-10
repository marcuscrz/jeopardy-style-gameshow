import { useCallback, useEffect, useRef, useState } from 'react';
import Board from '../components/Board.jsx';
import Stage, { EndView } from '../components/Stage.jsx';
import { imageSrc } from '../lib/api.js';
import { navigate, openAudienceWindow } from '../lib/nav.js';
import {
  loadSession,
  saveSession,
  clearSession,
  onChannelMessage,
  postChannelMessage,
  onSessionStorageChange,
} from '../lib/session.js';
import {
  openTile,
  revealAnswer,
  backToBoard,
  awardTile,
  adjustScore,
  resetTile,
  endGame,
  resumeBoard,
  currentTile,
  tileKey,
} from '../lib/game.js';
import { APP_NAME, SCORE_STEP } from '../../config.js';

const isTyping = (el) =>
  el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

export default function Host() {
  const [session, setSession] = useState(loadSession);
  const [menu, setMenu] = useState(null); // { x, y, c, r } for the "Reset tile" context menu
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const update = useCallback((fn) => setSession((s) => (s ? fn(s) : s)), []);

  useEffect(() => {
    if (!session) navigate('#/');
  }, [session]);

  // The host is the source of truth: persist and broadcast every change.
  useEffect(() => {
    if (session) saveSession(session);
  }, [session]);

  useEffect(() => {
    document.title = `${APP_NAME} — Host`;
    const offChannel = onChannelMessage((msg) => {
      if (msg?.type === 'hello' && sessionRef.current) {
        postChannelMessage({ type: 'state', session: sessionRef.current });
      }
    });
    // Game ended from another tab (e.g. the editor's "End game" button).
    const offStorage = onSessionStorageChange((s) => {
      if (!s) setSession(null);
    });
    return () => {
      offChannel();
      offStorage();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isTyping(e.target)) return;
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault(); // stop Space from also clicking a focused button
        if (!e.repeat) update(revealAnswer);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (menu) {
          setMenu(null);
        } else if (sessionRef.current?.view === 'end') {
          // Esc on the winner screen = "Back to setup".
          clearSession();
          setSession(null);
        } else {
          update(backToBoard);
        }
      }
    };
    const onKeyUp = (e) => {
      if (!isTyping(e.target) && (e.key === ' ' || e.code === 'Space')) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [update, menu]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('blur', close);
    };
  }, [menu]);

  if (!session) return null;

  const single = session.mode === 'single';
  const tile = currentTile(session);
  const awardedTo = tile ? session.played[tileKey(tile.c, tile.r)]?.awardedTo ?? null : null;

  const onTileClick = (c, r) => update((s) => openTile(s, c, r));
  const onTileContextMenu = (c, r, e) => setMenu({ x: e.clientX, y: e.clientY, c, r });

  const confirmEnd = () => {
    if (window.confirm('End the game now and show the final scores?')) update(endGame);
  };
  const backToSetup = () => {
    clearSession();
    setSession(null);
  };

  const endActions = (
    <>
      <button className="btn" onClick={() => update(resumeBoard)}>
        Back to board
      </button>
      <button className="btn primary" onClick={backToSetup}>
        Back to setup <kbd>Esc</kbd>
      </button>
    </>
  );

  return (
    <div className={`host ${single ? 'host-single' : 'host-two'}`}>
      <header className="topbar">
        <span className="brand">{APP_NAME}</span>
        <span className="topbar-title">{session.game.title}</span>
        <div className="spacer" />
        {!single && (
          <button className="btn" onClick={openAudienceWindow}>
            Open audience screen
          </button>
        )}
        <button className="btn danger" onClick={confirmEnd} disabled={session.view === 'end'}>
          End game
        </button>
      </header>

      {single ? (
        <main className="host-stage">
          <Stage
            session={session}
            onTileClick={onTileClick}
            onTileContextMenu={onTileContextMenu}
            endActions={endActions}
            footer={false}
          />
        </main>
      ) : session.view === 'end' ? (
        <main className="host-end">
          <EndView teams={session.teams} actions={endActions} />
        </main>
      ) : (
        <main className="host-main">
          <section className="host-board">
            <Board
              game={session.game}
              played={session.played}
              teams={session.teams}
              onTileClick={onTileClick}
              onTileContextMenu={onTileContextMenu}
              showOwners
            />
          </section>
          <section className="host-clue">
            {tile ? (
              <HostClue tile={tile} revealed={session.view === 'answer'} />
            ) : (
              <div className="host-idle">
                <p>Click a tile to open it on both screens.</p>
                <p className="muted">
                  <kbd>Space</kbd> reveals the answer · <kbd>Esc</kbd> returns to the board · click a played tile
                  to reopen it · right-click a played tile to reset it
                </p>
              </div>
            )}
          </section>
        </main>
      )}

      {session.view !== 'end' && (
        <footer className="host-controls">
          <div className="host-flow">
            <button className="btn primary" disabled={session.view !== 'question'} onClick={() => update(revealAnswer)}>
              Reveal answer <kbd>Space</kbd>
            </button>
            <button className="btn" disabled={!tile} onClick={() => update(backToBoard)}>
              Back to board <kbd>Esc</kbd>
            </button>
          </div>
          <div className="team-controls">
            {session.teams.map((team, i) => (
              <div key={i} className={`team-card ${awardedTo === i ? 'awarded' : ''}`}>
                <button
                  className="team-name"
                  disabled={!tile}
                  onClick={() => update((s) => awardTile(s, i))}
                  title={tile ? (awardedTo === i ? 'Click to take the points back' : `Award ${tile.value} points`) : 'Open a tile to award its points'}
                >
                  {team.name}
                  {tile && <span className="award-hint">{awardedTo === i ? `✓ ${tile.value}` : `+${tile.value}`}</span>}
                </button>
                <div className="team-score">{team.score}</div>
                <div className="team-adjust">
                  <button className="btn small" onClick={() => update((s) => adjustScore(s, i, -SCORE_STEP))}>
                    −{SCORE_STEP}
                  </button>
                  <button className="btn small" onClick={() => update((s) => adjustScore(s, i, SCORE_STEP))}>
                    +{SCORE_STEP}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </footer>
      )}

      {menu && (
        <div className="context-menu" style={{ left: menu.x, top: menu.y }} onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => {
              update((s) => resetTile(s, menu.c, menu.r));
              setMenu(null);
            }}
          >
            Reset tile
          </button>
        </div>
      )}
    </div>
  );
}

function HostClue({ tile, revealed }) {
  return (
    <div className="host-clue-inner">
      <div className="clue-label">
        {tile.category} · <span className="gold">{tile.value}</span>
        <span className={`pill ${revealed ? 'pill-on' : ''}`}>
          {revealed ? 'Answer shown to audience' : 'Audience sees the question'}
        </span>
      </div>
      <div className="host-clue-block">
        <h4>Question</h4>
        <p>{tile.question || <em className="muted">(no text)</em>}</p>
        {tile.questionImage && <img src={imageSrc(tile.questionImage)} alt="" />}
      </div>
      <div className={`host-clue-block answer ${revealed ? 'revealed' : ''}`}>
        <h4>Answer</h4>
        <p>{tile.answer || <em className="muted">(no text)</em>}</p>
        {tile.answerImage && <img src={imageSrc(tile.answerImage)} alt="" />}
      </div>
    </div>
  );
}
