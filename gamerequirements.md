Create a complete desktop airport landing game in Three.js + TypeScript using the existing Vite setup. The final game must be a single-page web app that loads instantly with ZERO loading screens or heavy asset downloads.

**Competition compliance (critical):**
- Must run instantly in any modern browser with no login/signup.
- Add a simple one-time username modal (HTML overlay) on first launch: "Enter your name" (default "LandrX", max 20 characters). Save to localStorage.
- Leaderboard is currently purely client-side (localStorage only) — no external APIs or backends in the initial build.
- Game must feel instantly playable the moment the page loads.

**Core game (same as before):**
- Large flat airport ground (1000x1000).
- One long runway + one circular helipad with white "H".
- Simple low-poly terminal/buildings in distance.
- Directional light + ambient + soft fog.
- Toggle between Top-down orthographic camera (path drawing only) and 3D perspective explore camera (WASD + mouse look) with "V" key. Smooth camera lerp on switch.
- Click-and-drag in top-down mode to draw path on ground (raycaster → CatmullRomCurve3, visible thick line).
- Planes and one helicopter: simple meshes that follow the path with banking/rotation, exhaust particles.
- Spawn buttons for Plane and Helicopter.
- Vehicles land/stop at runway/helipad end and eventually vanish
- when a plane lands we should see the brief smoke appear like when a real plane lands and thei wheels cause the smoke

**Game modes (main menu UI):**
- Practice (Easy): slower speed, crashes are alerterd but game doesnt stop, just feedback.
- Normal: normal speed, scoring (+100 per safe landing, bonuses for smooth paths, penalties for bad angles/crashes), multiple vehicles in air appear, and vehicles appear more and more from different angles as the game time goes on to get harder. Speed of the planes should also get faster as the game goes on.
- when in 3d mode, there should be a radar that displays the planes in the air that doesn't have a flight path assigned

**Leaderboard & scoring:**
- Only Normal mode records scores.
- After each landing or game-over, show score and save to localStorage under the current username.
- Dedicated Leaderboard button/tab that displays a clean HTML table: Rank | Name | Score (sorted descending).
- Show player's personal best prominently.

**UI (HTML overlay, clean and minimal):**
- Username modal only appears once. (can change name later)
- Top bar: Mode, Score, Username, Leaderboard button.
- Start screen with mode selection.
- Instructions clearly visible.
- All UI must be lightweight and load instantly.

**Performance & polish:**
- Keep bundle tiny: use built-in Three.js geometries, no large GLTFs.
- 60 fps target, full-screen responsive canvas.
- Clean modular code.
- No external dependencies beyond what's already in the template.

Build the full game on top of the existing Vite + Three.js template. it will be called Landr. it will be deployed via vercel.

---

**Future update — Global Leaderboard (not built yet, implement only when database is connected):**

The scoring system should be architected so it is easy to add a global leaderboard later. When that time comes, the approach will be:

- A lightweight Vercel API route (`/api/submit-score`) acts as the only writer to the database — the client never writes directly, keeping credentials secret and preventing trivial score manipulation via DevTools.
- On Normal mode game-over, the client POSTs `{ username, score, timestamp }` to the API route.
- The backend validates: score is a number, within a realistic cap based on actual game scoring limits, and only overwrites if the new score is higher than the existing personal best.
- The leaderboard read endpoint (`/api/leaderboard`) returns the global top scores, fetched only when the player opens the Leaderboard tab — never on page load.
- The leaderboard table displays global scores when online, falling back to localStorage scores when offline, with a small indicator ("🌐 Global" or "💾 Local").
- Firebase config and any service account credentials live in `.env` server-side only, never exposed to the client bundle. Document required variables in a `.env.example` file.
- The game must remain fully playable with localStorage-only scoring if the backend is unavailable.

**For now, build scoring with localStorage only.** The score save/load logic should be cleanly isolated in its own module (e.g. `src/leaderboard.ts`) so swapping in the API calls later is a minimal change.