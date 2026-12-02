import Board from './Board.jsx';
import FitText from './FitText.jsx';
import { currentTile, winnerText } from '../lib/game.js';
import { imageSrc } from '../lib/api.js';

// The big projected display: board, question, answer or end screen.
export default function Stage({ session, onTileClick, onTileContextMenu, endActions, footer }) {
  const tile = currentTile(session);
  let body;
  if (session.view === 'end') {
    body = <EndView teams={session.teams} actions={endActions} />;
  } else if (tile && (session.view === 'question' || session.view === 'answer')) {
    const isAnswer = session.view === 'answer';
    body = (
      <div className={`clue ${isAnswer ? 'clue-answer' : ''}`}>
        <div className="clue-label">
          {tile.category} · <span className="gold">{tile.value}</span>
          {isAnswer && <span className="clue-tag">Answer</span>}
        </div>
        <ClueContent
          text={isAnswer ? tile.answer : tile.question}
          image={isAnswer ? tile.answerImage : tile.questionImage}
        />
      </div>
    );
  } else {
    body = (
      <Board
        game={session.game}
        played={session.played}
        teams={session.teams}
        onTileClick={onTileClick}
        onTileContextMenu={onTileContextMenu}
        className="stage-board"
      />
    );
  }

  return (
    <div className="stage">
      <div className="stage-body">{body}</div>
      {footer === undefined ? <ScoreStrip teams={session.teams} /> : footer}
    </div>
  );
}

export function ClueContent({ text, image, max = 120 }) {
  const src = imageSrc(image);
  return (
    <div className={`clue-content ${src ? 'has-image' : ''} ${text ? '' : 'no-text'}`}>
      {text && <FitText text={text} className="clue-text" max={max} min={12} />}
      {src && (
        <div className="clue-image">
          <img src={src} alt="" />
        </div>
      )}
    </div>
  );
}

export function ScoreStrip({ teams }) {
  return (
    <div className="score-strip">
      {teams.map((t, i) => (
        <div key={i} className="score-card">
          <div className="score-name">{t.name}</div>
          <div className="score-value">{t.score}</div>
        </div>
      ))}
    </div>
  );
}

export function EndView({ teams, actions }) {
  const ranked = teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score;
  return (
    <div className="end-view">
      <div className="end-title">
        <FitText text={winnerText(teams)} max={140} min={20} />
      </div>
      <ol className="end-scores">
        {ranked.map((t) => (
          <li key={t.i} className={t.score === top ? 'winner' : ''}>
            <span>{t.name}</span>
            <span className="gold">{t.score}</span>
          </li>
        ))}
      </ol>
      {actions && <div className="end-actions">{actions}</div>}
    </div>
  );
}
