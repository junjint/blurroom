import "./Header.css";

interface HeaderProps {
  hasImage: boolean;
  onReplace: () => void;
  onResetAll: () => void;
}

export function Header({ hasImage, onReplace, onResetAll }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header__brand">
        <span className="app-header__mark" aria-hidden>
          <span className="app-header__mark-inner" />
        </span>
        <div className="app-header__title">
          <span className="app-header__name">Blurroom</span>
          <span className="app-header__tag">Motion · Tones · Tune</span>
        </div>
      </div>
      {hasImage ? (
        <div className="app-header__actions">
          <button
            type="button"
            className="ghost-button"
            onClick={onResetAll}
            aria-label="Reset all edits"
          >
            Reset
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={onReplace}
            aria-label="Replace image"
          >
            Replace
          </button>
        </div>
      ) : null}
    </header>
  );
}
