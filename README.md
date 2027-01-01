# PaperLab Live — Run My Sketch

PaperLab Live turns hand-drawn science and math sketches into live 60 FPS interactive 2D simulations with **Pip**, an original origami paper star-robot guide.

Built from scratch for the Google DeepMind & Cerebral Valley **"Build the future with the Gemini API: New Year Virtual Hackathon"**.

## Phase 1 Highlights

- **Validated Simulation Schema** (`src/types/simulation.ts`): Strict TypeScript discriminated unions paired with `validateSimulationSpec` and `parseSimulationSpecJSON` so untrusted AI JSON payloads in Phase 2 can never crash the app.
- **3 Interactive 60 FPS Simulation Engines** (`src/engines/`):
  1. **01 Broken Circuit**: 9V battery, expressive cartoon lightbulb, short-circuit bypass wire you can snip right on the canvas, sparks/smoke failure state, and warm radial glow + electron flow when fixed (`9.0V · CIRCUIT OK · 4.5W`).
  2. **02 Unbalanced Pulley**: Overhead rotating pulley, real Atwood gravity acceleration with floor bounce (`29.4N · UNBALANCED`), and chunky tactile `+/-` mass controls until balanced (`0.0N · BALANCED!`).
  3. **03 Projectile Arc**: Toy spring launcher (`15°–75°`, `10–22 m/s`), real kinematic parabola trail, cute `"BONK!"` miss bounce at `15.3m`, and confetti `"BULLSEYE!"` hit on the `24m` target hoop.
- **Original Tactile Vector Craft UI**:
  - Sunlit ivory `#FFFBF2` canvas with dot-grid `#E9E1D2`, bold `2px` ink borders, chunky 3D push buttons, and lightweight synthesized Web Audio SFX with mute toggle.
  - Spiral-bound Student Paper Sketch card with pulsing coral Misconception Pin(s) and non-overlapping detail banner.
  - Responsive desktop 50/50 Studio layout and mobile segmented view toggle (`Paper Sketch` | `Live Simulation`) plus compact `Pin 01` jump badge.
  - Animated SVG mascot **Pip** with 4 live moods (`curious`, `shocked`, `thinking`, `celebrating`).

## Tech Stack

- **Frontend**: Vite 6, React 19, TypeScript (strict), Tailwind CSS v4
- **Fonts**: Fredoka, Plus Jakarta Sans, JetBrains Mono
- **Audio**: Dependency-free Web Audio API synthesizer (`src/audio/soundEngine.ts`)
- **Deployment Ready**: `vercel.json` + relative `./` base path + Phase 2 serverless stubs under `/api/`

## Local Development

```bash
npm install
npm run dev
```

Build and typecheck:

```bash
npx tsc --noEmit && npm run build
```

## Phase 2 Roadmap

The Phase 2 endpoints are stubbed cleanly under `api/`:

- `api/analyze-sketch.ts`: Live Gemini Vision parsing from camera/upload sketches into the validated `SimulationSpec` schema.
- `api/socratic-hint.ts`: Live Gemini Socratic voice and hint guidance tailored to student repairs.

Copy `.env.example` to `.env.local` on the server (never commit real API keys).

---

Built by AGGADR LABS
