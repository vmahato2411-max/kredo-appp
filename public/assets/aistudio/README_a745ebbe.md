# Kredo

Frontend (vanilla JS + Vite) wired to the Firebase backend.

    npm install
    cp .env.example .env     # add GEMINI_API_KEY (+ optional VITE_YOUTUBE_API_KEY / VITE_RAPIDAPI_KEY)
    npm run dev              # tsx server.ts -> http://localhost:3000

- `src/service.js` – all Firebase calls (auth, public kits, discover, inquiries, Studio save, channel audit)
- `src/lib/*`, `src/types.ts`, `firestore.rules`, `storage.rules`, `server.ts` – your backend, unchanged
- `src/context/*` – your React contexts, unchanged and unused by this frontend
- `src/api.js` – demo data for the sample kit shown at "Sample kit"

Routes: `/` app, `/@handle` a published creator kit.

Before first use: in Firebase Console enable the Email link sign-in method and add your domain to Authorized domains; deploy `firestore.rules`.
