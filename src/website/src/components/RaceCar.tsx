import type { CarColor } from '../types/game';
import carBlue from '../assets/images/car-blue.svg';
import carGreen from '../assets/images/car-green.svg';
import carRed from '../assets/images/car-red.svg';
import './RaceCar.css';

const carImages: Record<CarColor, string> = {
  blue: carBlue,
  green: carGreen,
  red: carRed,
};

interface RaceCarProps {
  color: CarColor;
  position: number;
  isWinner: boolean;
}

export function RaceCar({ color, position, isWinner }: RaceCarProps) {
  return (
    <div
      className={`race-car ${isWinner ? 'race-car--winner' : ''}`}
      style={{ left: `${position}%` }}
    >
      <img src={carImages[color]} alt={`${color} car`} className="race-car__img" />
    </div>
  );
}
