export type CarColor = 'blue' | 'green' | 'red';

export interface Car {
  color: CarColor;
  position: number;
  lane: number;
}

export type GamePhase = 'idle' | 'countdown' | 'racing' | 'finished';

export interface GameState {
  phase: GamePhase;
  cars: Car[];
  winner: CarColor | null;
}
