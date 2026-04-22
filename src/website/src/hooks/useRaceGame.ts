import { useState, useRef, useCallback, useEffect } from 'react';
import type { GameState, CarColor, Car } from '../types/game';

const COLORS: CarColor[] = ['blue', 'green', 'red'];
const COUNTDOWN_SECONDS = 3;

function createCars(): Car[] {
  return COLORS.map((color, i) => ({ color, position: 0, lane: i }));
}

export function useRaceGame() {
  const [gameState, setGameState] = useState<GameState>({
    phase: 'idle',
    cars: createCars(),
    winner: null,
  });

  const animFrameRef = useRef<number>(0);
  const winnerRef = useRef<CarColor | null>(null);
  const countdownRef = useRef<number>(0);
  const countdownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startRace = useCallback(() => {
    // Pick a random winner
    const winner = COLORS[Math.floor(Math.random() * COLORS.length)];
    winnerRef.current = winner;

    setGameState({
      phase: 'countdown',
      cars: createCars(),
      winner: null,
    });

    // Countdown sequence
    countdownRef.current = COUNTDOWN_SECONDS;

    const tick = () => {
      countdownRef.current -= 1;
      if (countdownRef.current <= 0) {
        // Start racing
        setGameState((prev) => ({ ...prev, phase: 'racing' }));
      } else {
        countdownTimerRef.current = setTimeout(tick, 1000);
      }
    };

    countdownTimerRef.current = setTimeout(tick, 1000);
  }, []);

  // Animation loop
  useEffect(() => {
    if (gameState.phase !== 'racing') return;

    const winner = winnerRef.current!;
    let lastTime = 0;

    const animate = (timestamp: number) => {
      if (!lastTime) lastTime = timestamp;
      const delta = timestamp - lastTime;
      lastTime = timestamp;

      // ~60fps => delta ~16ms, normalize speed
      const factor = delta / 16;

      setGameState((prev) => {
        if (prev.phase !== 'racing') return prev;

        const newCars = prev.cars.map((car) => {
          const isWinner = car.color === winner;
          // Base speed + random jitter
          const baseSpeed = 0.4 + Math.random() * 0.5;
          const winnerBoost = isWinner ? 0.15 : 0;
          let speed = (baseSpeed + winnerBoost) * factor;

          // Near the end, cap non-winners so they can't pass the winner
          if (!isWinner && car.position > 80) {
            const winnerCar = prev.cars.find((c) => c.color === winner)!;
            if (car.position >= winnerCar.position - 2) {
              speed *= 0.3;
            }
          }

          return { ...car, position: Math.min(car.position + speed, isWinner ? 100 : 99) };
        });

        const winnerCar = newCars.find((c) => c.color === winner)!;
        if (winnerCar.position >= 100) {
          return { phase: 'finished', cars: newCars, winner };
        }

        return { ...prev, cars: newCars };
      });

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [gameState.phase]);

  const resetRace = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    if (countdownTimerRef.current) clearTimeout(countdownTimerRef.current);
    winnerRef.current = null;
    setGameState({ phase: 'idle', cars: createCars(), winner: null });
  }, []);

  return { gameState, startRace, resetRace, countdownValue: countdownRef.current };
}
