import type { GamePhase } from '../types/game';
import './StartButton.css';

interface StartButtonProps {
  phase: GamePhase;
  onStart: () => void;
  onReset: () => void;
}

export function StartButton({ phase, onStart, onReset }: StartButtonProps) {
  if (phase === 'finished') {
    return (
      <button className="start-btn start-btn--reset" onClick={onReset}>
        🔄 Race Again
      </button>
    );
  }

  return (
    <button
      className="start-btn"
      onClick={onStart}
      disabled={phase !== 'idle'}
    >
      {phase === 'idle' ? '🏁 Start Race' : '⏳ Racing...'}
    </button>
  );
}
