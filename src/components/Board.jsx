import FitText from './FitText.jsx';
import { tileKey, tileValue, rowCount } from '../lib/game.js';

// The category/point-value grid. Interactive when onTileClick is given.
export default function Board({ game, played, teams, onTileClick, onTileContextMenu, showOwners = false, className = '' }) {
  const rows = rowCount(game);
  return (
    <div
      className={`board ${className}`}
      style={{
        gridTemplateColumns: `repeat(${game.categories.length}, 1fr)`,
        gridTemplateRows: `1.25fr repeat(${rows}, 1fr)`,
      }}
    >
      {game.categories.map((cat, c) => (
        <div key={`h${c}`} className="board-header" style={{ gridColumn: c + 1, gridRow: 1 }}>
          <FitText text={cat.name || ' '} max={64} min={9} />
        </div>
      ))}
      {game.categories.map((cat, c) =>
        cat.tiles.map((_, r) => {
          const entry = played[tileKey(c, r)];
          const owner = entry && entry.awardedTo !== null ? teams[entry.awardedTo]?.name : null;
          const Tag = onTileClick ? 'button' : 'div';
          return (
            <Tag
              key={`${c}:${r}`}
              type={onTileClick ? 'button' : undefined}
              className={`board-tile ${entry ? 'played' : ''}`}
              style={{ gridColumn: c + 1, gridRow: r + 2 }}
              disabled={onTileClick && entry && !onTileContextMenu ? true : undefined}
              onClick={onTileClick && !entry ? () => onTileClick(c, r) : undefined}
              onContextMenu={
                onTileContextMenu
                  ? (e) => {
                      e.preventDefault();
                      if (entry) onTileContextMenu(c, r, e);
                    }
                  : undefined
              }
              title={onTileContextMenu && entry ? 'Right-click to reset this tile' : undefined}
            >
              {!entry && <span className="tile-value">{tileValue(r)}</span>}
              {entry && showOwners && <span className="tile-owner">{owner ?? '—'}</span>}
            </Tag>
          );
        })
      )}
    </div>
  );
}
