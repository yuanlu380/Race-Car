import type { Car, GamePhase } from '../types/game';
import { RaceCar } from './RaceCar';
import './RaceTrack.css';

interface RaceTrackProps {
  cars: Car[];
  phase: GamePhase;
  winner: string | null;
}

export function RaceTrack({ cars, phase, winner }: RaceTrackProps) {
  return (
    <div className={`race-track ${phase === 'finished' ? 'race-track--finished' : ''}`}>
      <div className="race-track__start-line" />
      <div className="race-track__finish-line" />
      {cars.map((car) => (
        <div key={car.color} className="race-track__lane">
          <span className="race-track__lane-label">{car.color}</span>
          <RaceCar
            color={car.color}
            position={car.position}
            isWinner={phase === 'finished' && car.color === winner}
          />
        </div>
      ))}
    </div>
  );
}
