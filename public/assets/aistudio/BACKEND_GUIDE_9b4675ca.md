# Kredo Backend, Firebase, Auth & Math Extraction

This bundle contains **only** the backend server, Firebase configuration/rules, authentication/login context, Bio-Code generation, platform verification engines, and engagement/readiness math extracted from your uploaded project—with **zero** legacy frontend pages or UI components.

## Included Files
- `server.ts` — Express server with `/api/gemini/generate` proxy endpoint.
- `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `.env.example`, `package.json` — Complete Firebase config, Firestore schema & strict owner/public security rules, and Storage 5MB image rules.
- `src/lib/firebase.ts` & `src/lib/appCheck.ts` — Firebase App, Auth, Firestore, Storage, and App Check initialization.
- `src/context/AuthContext.tsx` — Full Firebase Login (`signInWithEmail`, `signUpWithEmail`, `signInWithGoogle`, account conflict linking via `resolveAccountConflict`, `sendPasswordReset`, rate limiting, and `users/{uid}` provisioning).
- `src/context/KitfolioContext.tsx` & `src/types.ts` — Firestore read/write state layer (`creator_private/{uid}`, `creator_public/{uid}`, `inquiries/{inquiryId}`, and verified handle lock persistence).
- `src/lib/readinessScore.ts` — Deterministic 8-char Bio-Code generator (`generate8CharBioCode` using FNV-1a + Murmur-style dual hash on `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` → `KR-XXXXXXXX`) + 0–100% `calculateShareReadiness()` & Discovery Gate (`>= 70%`).
- `src/lib/youtubeIntegration.ts` — YouTube Data API v3 OAuth + API Key stats fetch, private Firestore token/connection storage, and engagement rate formula:
  - `avgViews = round(totalViewCount / videoCount)`
  - `engagementRate = clamp(((avgViews * 0.08) / subscriberCount) * 100, 2.1, 18.5)`
- `src/lib/verificationService.ts` — Clean, UI-free module extracted from the old modals containing:
  - `verifyYouTubeChannel()` (YouTube Data API v3 + Bio-Code scan in channel description)
  - `verifyInstagramAccount()` (3-step RapidAPI fallback with 1100ms retries + Bio-Code scan + `engagement_rate` extraction)
  - `verifyDiscordInvite()` (`discord.com/api/v9/invites/{code}?with_counts=true` + Bio-Code scan in guild name/description + online active rate)
- `src/lib/publicKitUtils.ts` — `parseMetricCount`, `formatCompactCount`, INR ↔ USD `convertCurrencyPriceText`, `formatExactLastSynced`, `resolveTopPlatformSummary`.
- `src/lib/storage.ts`, `src/lib/cleanPayload.ts`, `src/lib/telemetry.ts` — Storage uploads, Firestore payload sanitizer, and client rate-limiting/telemetry helpers.
