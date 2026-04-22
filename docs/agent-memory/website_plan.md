# Race Car Website — React Application Plan

## Overview

Build a React + TypeScript single-page application that hosts a race car game. Three cars (blue, green, red) race across the screen when the user clicks **Start**. A random winner is selected each race. Sound effects play during the race and cheering plays at the finish. Winner and loser illustrations are displayed at the end.

All source files live under `src/website`.

---

## 1. Project Scaffolding

### 1.1 Initialize the React App

- Use **Vite** with the `react-ts` template to scaffold the project inside `src/website`.
  ```
  npm create vite@latest src/website -- --template react-ts
  ```
- Resulting folder layout:
  ```
  src/website/
    index.html
    package.json
    tsconfig.json
    vite.config.ts
    public/
    src/
      main.tsx
      App.tsx
      App.css
      index.css
  ```

### 1.2 Dependencies

| Package | Purpose |
|---------|---------|
| `react`, `react-dom` | Core UI framework |
| `typescript` | Type safety |
| `vite` | Build tool & dev server |

No additional third-party libraries are required. Audio playback uses the built-in `HTMLAudioElement` API.

---

## 2. Folder & File Structure

```
src/website/src/
  main.tsx                  # Entry point — renders <App />
  App.tsx                   # Root component — manages game state machine
  App.css                   # Global / root styles

  components/
    RaceTrack.tsx           # Renders the track with all 3 cars
    RaceTrack.css
    RaceCar.tsx             # Single car component (accepts color + position props)
    RaceCar.css
    StartButton.tsx         # Start / Reset button
    StartButton.css
    ResultsOverlay.tsx      # End-of-race overlay showing winner/loser drawings
    ResultsOverlay.css
    Countdown.tsx           # Optional 3-2-1 countdown before race begins
    Countdown.css

  hooks/
    useRaceGame.ts          # Custom hook encapsulating all race logic & state
    useSound.ts             # Custom hook for loading and playing audio

  assets/
    sounds/
      engine-loop.mp3       # Engine / racing sound effect (loops during race)
      cheering.mp3          # Crowd cheering sound (plays on finish)
      countdown-beep.mp3    # Optional beep for countdown
    images/
      car-blue.svg          # Blue car illustration (SVG for crisp scaling)
      car-green.svg         # Green car illustration
      car-red.svg           # Red car illustration
      trophy.svg            # Winner trophy / celebration graphic
      sad-face.svg          # Loser graphic

  types/
    game.ts                 # Shared TypeScript types & enums
```

---

## 3. TypeScript Types (`types/game.ts`)

```ts
export type CarColor = 'blue' | 'green' | 'red';

export interface Car {
  color: CarColor;
  position: number;    // 0–100 representing % of track completed
  lane: number;        // 0, 1, 2
}

export type GamePhase = 'idle' | 'countdown' | 'racing' | 'finished';

export interface GameState {
  phase: GamePhase;
  cars: Car[];
  winner: CarColor | null;
}
```

---

## 4. Component Specifications

### 4.1 `App.tsx`

- Renders the page title / header.
- Renders `<StartButton />`, `<RaceTrack />`, and conditionally `<ResultsOverlay />`.
- Delegates all game logic to the `useRaceGame` hook.
- Passes game state down to children via props (no global state library needed).

### 4.2 `StartButton.tsx`

| Prop | Type | Description |
|------|------|-------------|
| `phase` | `GamePhase` | Current game phase |
| `onStart` | `() => void` | Callback to begin the race |
| `onReset` | `() => void` | Callback to reset after a race |

- When `phase === 'idle'` → show **"Start Race"** button (calls `onStart`).
- When `phase === 'racing'` or `'countdown'` → button is disabled.
- When `phase === 'finished'` → show **"Race Again"** button (calls `onReset`).

### 4.3 `RaceTrack.tsx`

| Prop | Type | Description |
|------|------|-------------|
| `cars` | `Car[]` | Array of 3 car objects with current positions |
| `phase` | `GamePhase` | For conditional styling (e.g., finish-line flash) |

- Renders 3 horizontal lanes.
- Each lane contains a `<RaceCar />` positioned according to its `position` value.
- Includes a start line (left) and finish line (right) visual.

### 4.4 `RaceCar.tsx`

| Prop | Type | Description |
|------|------|-------------|
| `color` | `CarColor` | Determines which car SVG to render |
| `position` | `number` | 0–100 % of track width |
| `isWinner` | `boolean` | Adds winner animation class when true |

- Renders the appropriate car SVG.
- Uses CSS `transform: translateX()` for smooth movement (GPU-accelerated).
- When `isWinner` is true, adds a bounce / glow animation.

### 4.5 `ResultsOverlay.tsx`

| Prop | Type | Description |
|------|------|-------------|
| `winner` | `CarColor` | The winning car color |
| `onClose` | `() => void` | Callback to dismiss / reset |

- Displays a semi-transparent overlay on top of the track.
- Shows the **winner**: trophy SVG + text "🏆 [Color] car wins!" with a celebration animation.
- Shows the **losers**: sad-face SVG + text "[Color] car lost" for each losing car.
- Includes a **"Race Again"** button (same as reset).

### 4.6 `Countdown.tsx` (Optional)

- Displays a large "3… 2… 1… GO!" overlay before the race begins.
- Auto-advances through numbers with 1-second intervals.
- Plays a beep sound on each number tick.

---

## 5. Game Logic (`hooks/useRaceGame.ts`)

### 5.1 State Machine

```
idle  →  countdown  →  racing  →  finished
  ↑                                    │
  └────────────── reset ───────────────┘
```

### 5.2 Race Mechanics

1. **Pre-race**: Randomly select the winner via `Math.random()` choosing one of the 3 `CarColor` values.
2. **Animation loop** (use `requestAnimationFrame`):
   - Each frame, advance each car's `position` by a random increment.
   - The predetermined winner receives slightly larger increments on average so it crosses the finish line first.
   - Non-winners have their speed capped so they cannot overtake the winner near the end.
3. **Finish condition**: When the winner's `position >= 100`, transition to `finished` phase.
4. **Reset**: Set all positions to 0, phase to `idle`, winner to `null`.

### 5.3 Randomness & Fairness Perception

- Even though the winner is predetermined, vary the random increments enough (e.g., base increment 0.3–0.8 per frame) so all cars appear to compete closely.
- The winner's average speed should only be ~10–15 % higher than the others to keep races exciting.
- Allow non-winners to temporarily lead during mid-race to build suspense.

### 5.4 Hook Return Value

```ts
{
  gameState: GameState;
  startRace: () => void;
  resetRace: () => void;
}
```

---

## 6. Audio (`hooks/useSound.ts`)

### 6.1 Hook API

```ts
function useSound(src: string, options?: { loop?: boolean; volume?: number }): {
  play: () => void;
  stop: () => void;
  isPlaying: boolean;
};
```

### 6.2 Sound Usage in the App

| Sound file | When to play | Loop? |
|------------|-------------|-------|
| `engine-loop.mp3` | During `racing` phase | Yes |
| `cheering.mp3` | When phase transitions to `finished` | No |
| `countdown-beep.mp3` | Each countdown tick (optional) | No |

### 6.3 Implementation Notes

- Use `HTMLAudioElement` (no external audio library).
- Preload audio files on component mount.
- Stop the engine loop when the race ends.
- Handle browsers blocking autoplay by tying the first `play()` call to a user interaction (the Start button click).

---

## 7. Assets to Create

### 7.1 Car SVGs

Create simple, stylized top-down or side-view race car SVGs in blue, green, and red. Keep them lightweight (inline SVG or small `.svg` files). Each car should:
- Be roughly the same shape/size.
- Use the car's color as the primary fill.
- Have basic details: wheels, windshield, a number (1, 2, 3).

### 7.2 Result Graphics

- **Trophy SVG**: A simple gold trophy icon for the winner.
- **Sad face SVG**: A small frowning face or broken trophy for losers.

### 7.3 Sound Files

- Source royalty-free sound effects (or generate simple ones).
- Keep files small (< 200 KB each) for fast loading.
- Use `.mp3` format for broad browser compatibility.

---

## 8. Styling & Responsiveness

### 8.1 General Approach

- Use plain CSS (one `.css` file per component).
- Use CSS custom properties (variables) for the color palette and spacing.
- Mobile-first design; use media queries for larger screens.

### 8.2 Layout

| Viewport | Layout |
|----------|--------|
| Mobile (< 768px) | Track takes full width; cars are smaller; button is full-width below the track |
| Desktop (≥ 768px) | Track is centered with max-width ~900px; larger car graphics; button centered below track |

### 8.3 Key CSS Details

- **Track**: A bordered rectangle with 3 horizontal lanes separated by dashed lines. Background gradient to look like a road.
- **Cars**: Absolutely positioned inside their lane; use `transform: translateX(%)` for smooth animation.
- **Finish line**: A checkered-pattern border or SVG on the right edge of the track.
- **Results overlay**: Fixed position, full-screen, semi-transparent dark background, content centered.
- **Animations**:
  - Car bounce on winner announcement.
  - Confetti or sparkle CSS animation on the results overlay.
  - Button hover / active states.

### 8.4 Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| `--color-blue-car` | `#2196F3` | Blue car |
| `--color-green-car` | `#4CAF50` | Green car |
| `--color-red-car` | `#F44336` | Red car |
| `--color-track` | `#333` | Track background |
| `--color-lane-line` | `#FFF` | Lane dividers |
| `--color-bg` | `#1a1a2e` | Page background |
| `--color-text` | `#FFFFFF` | Primary text |

---

## 9. Build & Dev Scripts

Defined in `src/website/package.json`:

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `vite` | Local dev server with HMR |
| `build` | `tsc && vite build` | Production build to `dist/` |
| `preview` | `vite preview` | Preview production build locally |

---

## 10. Implementation Order

Follow this sequence to build incrementally and test at each step:

| Step | Task | Verify |
|------|------|--------|
| 1 | Scaffold the Vite + React + TS project in `src/website` | `npm run dev` serves the default page |
| 2 | Create the `types/game.ts` file with all shared types | TypeScript compiles cleanly |
| 3 | Build `useRaceGame` hook with the state machine (no animation yet — just phase transitions) | Unit-testable: start → countdown → racing → finished → reset |
| 4 | Build `StartButton` component | Button toggles between Start / Disabled / Race Again |
| 5 | Build `RaceCar` component with a static car SVG | Car renders at a given position |
| 6 | Build `RaceTrack` component composing 3 `RaceCar` instances | 3 cars visible in 3 lanes |
| 7 | Wire `useRaceGame` into `App.tsx` with `RaceTrack` + `StartButton` | Clicking Start moves cars across the track |
| 8 | Implement the `requestAnimationFrame` race animation loop in `useRaceGame` | Cars animate smoothly; winner finishes first |
| 9 | Build `ResultsOverlay` with winner/loser graphics | Overlay appears when race finishes |
| 10 | Implement `useSound` hook and wire up engine + cheering sounds | Audio plays during race and at finish |
| 11 | Add CSS animations (car bounce, confetti, countdown) | Visual polish |
| 12 | Responsive styling pass — test on mobile and desktop viewports | Layout adapts correctly |
| 13 | Final QA — cross-browser test (Chrome, Firefox, Safari, Edge) | No console errors; audio works; responsive |

---

## 11. Acceptance Criteria

- [ ] 3 race cars (blue, green, red) are displayed on a track.
- [ ] Clicking **Start** begins the race.
- [ ] A random car is selected as the winner each time.
- [ ] Cars animate across the track with varied speeds.
- [ ] Engine sound plays during the race (looped).
- [ ] Cheering sound plays when the race finishes.
- [ ] Winner is shown with a trophy / celebration graphic.
- [ ] Losers are shown with a losing graphic.
- [ ] A **Race Again** button resets and allows replaying.
- [ ] Layout is responsive on mobile and desktop.
- [ ] Application is built with React + TypeScript.
- [ ] All source code is in `src/website`.
