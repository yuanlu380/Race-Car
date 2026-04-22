import type { CarColor } from '../types/game';
import trophySvg from '../assets/images/trophy.svg';
import sadFaceSvg from '../assets/images/sad-face.svg';
import './ResultsOverlay.css';

const ALL_COLORS: CarColor[] = ['blue', 'green', 'red'];

const COLOR_LABELS: Record<CarColor, string> = {
  blue: 'Blue',
  green: 'Green',
  red: 'Red',
};

interface ResultsOverlayProps {
  winner: CarColor;
  onClose: () => void;
}

export function ResultsOverlay({ winner, onClose }: ResultsOverlayProps) {
  const losers = ALL_COLORS.filter((c) => c !== winner);

  return (
    <div className="results-overlay">
      <div className="results-card">
        <div className="results-winner">
          <img src={trophySvg} alt="Trophy" className="results-trophy" />
          <h2 className="results-winner-text">
            🏆 {COLOR_LABELS[winner]} Car Wins!
          </h2>
        </div>

        <div className="results-losers">
          {losers.map((color) => (
            <div key={color} className="results-loser">
              <img src={sadFaceSvg} alt="Sad face" className="results-sad" />
              <span>{COLOR_LABELS[color]} car lost</span>
            </div>
          ))}
        </div>

        <button className="results-btn" onClick={onClose}>
          🔄 Race Again
        </button>
      </div>

      {/* Confetti particles */}
      <div className="confetti-container" aria-hidden="true">
        {Array.from({ length: 30 }).map((_, i) => (
          <span
            key={i}
            className="confetti-piece"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              backgroundColor: ['#FFD700', '#FF6F00', '#4CAF50', '#2196F3', '#F44336', '#E040FB'][i % 6],
            }}
          />
        ))}
      </div>
    </div>
  );
}
