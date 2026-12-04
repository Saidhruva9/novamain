# NOVA games portal
React + Vite + TypeScript. Requires Node 18+.

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # outputs dist/ (static; serve with `npm run preview` or any static host)

Data access lives in src/services/ (localStorage now; see src/services/supabase.ts and .env.example for the Supabase plan).
Playable game: public/games/impossible-trophy/index.html (embedded via iframe on the Play page).
