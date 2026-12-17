# SPEC — Acordes de Violão

Single-page chord dictionary for guitar (standard tuning EADGBE), UI in Portuguese. No auth, no DB writes.

## Flow
- Type a chord name (e.g. C, Am7, F#m7(b5), G/B, Bb9, Dsus4, C7M, A°) → submit → main SVG diagram + list of all alternative voicings along the neck.
- Click a voicing card (or ← → keys / prev-next buttons) to show it as the main diagram.
- Transpose −/+ semitone (shift −11..+11), reset button; shows "Original" chord name when shifted.
- Root chips (C..B) and type chips (Maior, m, 7, 7M, ...) compose a chord with the current root/suffix.
- Unknown chord → 404 → red error message.

## API
- `GET /api/chords?name=<str>&shift=<int>` → ChordResult (name, original_name, root, suffix, bass, quality_name, notes, degrees, voicings[]). 404 when not parseable.
- Voicing: frets[6] (-1 muted, 0 open, low E first), fingers[6], barre{fret,from_string,to_string}|null, base_fret, position, string_notes, string_degrees.

## Engine
Chords are computed ON-DEVICE in frontend/src/lib/chordEngine.ts (TS port of backend/lib/chords.py) so the app works offline; the frontend no longer calls the API. `GET /api/chords` remains as an equivalent backend endpoint — keep both engines in sync if logic changes.
backend/lib/chords.py — parses root/suffix aliases (Brazilian notation: 7M, m7(b5), °, (9)...), generates voicings by enumerating 4-fret windows, filters (root in bass, required tones, ≤4 fingers w/ barre detection, mute rules), scores, returns best + up to 13 more grouped by position.
Frontend: src/lib/chords.ts (types + useChord → local engine), src/components/ChordDiagram.tsx (SVG), src/pages/Home.tsx.

## Android / PWA
- PWA: public/manifest.webmanifest, public/sw.js (network-first, cache fallback → offline), icons icon-192/512/maskable; SW registered in main.tsx (skipped inside Capacitor).
- Native: Capacitor 8, frontend/capacitor.config.ts (appId com.acordes.violao, webDir dist), project in frontend/android/. `yarn android:sync` rebuilds + copies. Build guide: frontend/ANDROID.md. APK must be built locally with Android Studio (no Android SDK in the pod).
