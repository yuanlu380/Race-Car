import { useEffect, useCallback } from 'react';
import { useRaceGame } from './hooks/useRaceGame';
import { useSound } from './hooks/useSound';
import { RaceTrack } from './components/RaceTrack';
import { StartButton } from './components/StartButton';
import { Countdown } from './components/Countdown';
import { ResultsOverlay } from './components/ResultsOverlay';
import engineLoopSrc from './assets/sounds/engine-loop.mp3';
import cheeringSrc from './assets/sounds/cheering.wav';
import './App.css';

function App() {
  const { gameState, startRace, resetRace } = useRaceGame();
  const { phase, cars, winner } = gameState;

  const engineSound = useSound(engineLoopSrc, { loop: true, volume: 0.4 });
  const cheeringSound = useSound(cheeringSrc, { volume: 0.7 });

  // Start race and begin engine sound on user click (user gesture unlocks audio)
  const handleStart = useCallback(() => {
    engineSound.play();
    startRace();
  }, [engineSound, startRace]);

  // Stop engine when race finishes or resets
  useEffect(() => {
    if (phase === 'finished' || phase === 'idle') {
      engineSound.stop();
    }
  }, [phase, engineSound]);

  // Play cheering when finished
  useEffect(() => {
    if (phase === 'finished') {
      cheeringSound.play();
    }
  }, [phase, cheeringSound]);

  const handleCountdownComplete = useCallback(() => {
    // The useRaceGame hook handles the countdown -> racing transition internally
  }, []);

  const handleReset = useCallback(() => {
    cheeringSound.stop();
    resetRace();
  }, [cheeringSound, resetRace]);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">🏎️ Yuan's Race Car</h1>
        <p className="app-subtitle">Pick your favorite and watch them race!</p>
      </header>

      <main className="app-main">
        <RaceTrack cars={cars} phase={phase} winner={winner} />

        <div className="app-controls">
          <StartButton phase={phase} onStart={handleStart} onReset={handleReset} />
        </div>
      </main>

      {phase === 'countdown' && (
        <Countdown onComplete={handleCountdownComplete} />
      )}

      {phase === 'finished' && winner && (
        <ResultsOverlay winner={winner} onClose={handleReset} />
      )}
    </div>
  );
}

export default App;
