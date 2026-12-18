import { useMemo } from "react";
import { getChord } from "@/lib/chordEngine";

// Mirrors backend/models/chord.py (GET /api/chords) — keep in sync.
export interface Barre {
  fret: number;
  from_string: number; // 0 = low E
  to_string: number;
}

export interface Voicing {
  frets: number[]; // -1 muted, 0 open; low E -> high E
  fingers: number[];
  barre: Barre | null;
  base_fret: number;
  position: number;
  string_notes: (string | null)[];
  string_degrees: (string | null)[];
}

export interface ChordResult {
  query: string;
  shift: number;
  name: string;
  original_name: string;
  root: string;
  suffix: string;
  bass: string | null;
  quality_name: string;
  notes: string[];
  degrees: string[];
  voicings: Voicing[];
}

// Computed on-device (no network) so the app works offline as a PWA / Android app.
export function useChord(name: string, shift: number): { data?: ChordResult; error?: Error } {
  return useMemo(() => {
    if (!name.trim()) return {};
    try {
      return { data: getChord(name, shift) };
    } catch (e) {
      return { error: e instanceof Error ? e : new Error(String(e)) };
    }
  }, [name, shift]);
}

export const ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

export const TYPES: { suffix: string; label: string }[] = [
  { suffix: "", label: "Maior" },
  { suffix: "m", label: "m" },
  { suffix: "7", label: "7" },
  { suffix: "7M", label: "7M" },
  { suffix: "m7", label: "m7" },
  { suffix: "6", label: "6" },
  { suffix: "sus4", label: "sus4" },
  { suffix: "sus2", label: "sus2" },
  { suffix: "add9", label: "add9" },
  { suffix: "9", label: "9" },
  { suffix: "°", label: "°" },
  { suffix: "m7(b5)", label: "m7(b5)" },
  { suffix: "aug", label: "aug" },
  { suffix: "5", label: "5" },
];

export const STRING_NAMES = ["E", "A", "D", "G", "B", "E"];
