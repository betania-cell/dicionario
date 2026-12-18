// Algorithmic guitar chord engine — standard tuning EADGBE (string 0 = low E).
// Runs fully on-device so the app works offline (PWA / Android). Port of backend/lib/chords.py.
import type { ChordResult, Voicing } from "@/lib/chords";

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const TRANSPOSE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const TUNING = [4, 9, 2, 7, 11, 4];
const MAX_VOICINGS = 14;

const QUALITIES: Record<string, [number[], string]> = {
  "": [[0, 4, 7], "Maior"],
  m: [[0, 3, 7], "Menor"],
  "5": [[0, 7], "Power chord (quinta)"],
  "7": [[0, 4, 7, 10], "Sétima dominante"],
  "7M": [[0, 4, 7, 11], "Sétima maior"],
  m7: [[0, 3, 7, 10], "Menor com sétima"],
  m7M: [[0, 3, 7, 11], "Menor com sétima maior"],
  "6": [[0, 4, 7, 9], "Maior com sexta"],
  m6: [[0, 3, 7, 9], "Menor com sexta"],
  dim: [[0, 3, 6], "Diminuto (tríade)"],
  "°": [[0, 3, 6, 9], "Diminuto com sétima"],
  "m7(b5)": [[0, 3, 6, 10], "Meio-diminuto"],
  aug: [[0, 4, 8], "Aumentado"],
  "7(#5)": [[0, 4, 8, 10], "Sétima com quinta aumentada"],
  sus2: [[0, 2, 7], "Suspenso com segunda"],
  sus4: [[0, 5, 7], "Suspenso com quarta"],
  "7sus4": [[0, 5, 7, 10], "Sétima com quarta suspensa"],
  add9: [[0, 4, 7, 14], "Maior com nona adicionada"],
  "m(add9)": [[0, 3, 7, 14], "Menor com nona adicionada"],
  "9": [[0, 4, 7, 10, 14], "Sétima com nona"],
  m9: [[0, 3, 7, 10, 14], "Menor com sétima e nona"],
  "7M(9)": [[0, 4, 7, 11, 14], "Sétima maior com nona"],
  "6/9": [[0, 4, 7, 9, 14], "Sexta com nona"],
  "7(b9)": [[0, 4, 7, 10, 13], "Sétima com nona menor"],
  "7(#9)": [[0, 4, 7, 10, 15], "Sétima com nona aumentada"],
  "11": [[0, 7, 10, 14, 17], "Décima primeira"],
  m11: [[0, 3, 7, 10, 17], "Menor com décima primeira"],
  "13": [[0, 4, 7, 10, 21], "Sétima com décima terceira"],
};

const RAW_ALIASES: Record<string, string> = {
  "(9)": "add9", "(add9)": "add9", "m(9)": "m(add9)", "m(add9)": "m(add9)",
  "7(9)": "9", "m7(9)": "m9", "7M(9)": "7M(9)", "maj7(9)": "7M(9)", "6(9)": "6/9",
  "7(4)": "7sus4", "7(11)": "11", "m7(11)": "m11", "7(13)": "13",
};
const ALIASES: Record<string, string> = {
  "": "", M: "", maj: "", major: "",
  m: "m", min: "m", mi: "m", "-": "m",
  "5": "5",
  "7": "7", dom7: "7",
  "7M": "7M", maj7: "7M", Maj7: "7M", M7: "7M", ma7: "7M", "7+": "7M", "Δ": "7M", "Δ7": "7M",
  m7: "m7", min7: "m7", mi7: "m7", "-7": "m7",
  m7M: "m7M", mM7: "m7M", mmaj7: "m7M", mMaj7: "m7M", "m7+": "m7M",
  "6": "6", m6: "m6", min6: "m6",
  dim: "dim", "°": "°", "º": "°", o: "°", dim7: "°", "°7": "°", "º7": "°", o7: "°",
  m7b5: "m7(b5)", "m7-5": "m7(b5)", "ø": "m7(b5)", "ø7": "m7(b5)", "m75-": "m7(b5)",
  aug: "aug", "+": "aug", "5+": "aug", "#5": "aug",
  "7#5": "7(#5)", "7+5": "7(#5)", aug7: "7(#5)", "+7": "7(#5)", "75+": "7(#5)",
  sus2: "sus2", sus4: "sus4", sus: "sus4", "4": "sus4",
  "7sus4": "7sus4", "7sus": "7sus4", "74": "7sus4",
  add9: "add9", add2: "add9", madd9: "m(add9)",
  "9": "9", "79": "9", m9: "m9", m79: "m9", min9: "m9",
  "7M9": "7M(9)", maj9: "7M(9)", M9: "7M(9)",
  "6/9": "6/9", "69": "6/9",
  "7b9": "7(b9)", "7-9": "7(b9)", "7#9": "7(#9)", "7+9": "7(#9)",
  "11": "11", "711": "11", m11: "m11", m711: "m11",
  "13": "13", "713": "13",
};

const INTERVAL_LABELS: Record<number, string> = {
  0: "T", 2: "2", 3: "3m", 4: "3M", 5: "4", 6: "5b", 7: "5J", 8: "5#", 9: "6",
  10: "7m", 11: "7M", 13: "9b", 14: "9", 15: "9#", 17: "11", 21: "13",
};

const CHORD_RE = /^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/;

export class ChordParseError extends Error {}

interface Parsed {
  rootPc: number;
  rootName: string;
  suffix: string;
  qualityName: string;
  intervals: number[];
  bassPc: number | null;
  bassName: string | null;
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const pcOf = (letter: string, acc: string) =>
  mod12(LETTER_PC[letter] + (acc === "#" ? 1 : acc === "b" ? -1 : 0));
const has = (o: Record<string, string>, k: string) => Object.prototype.hasOwnProperty.call(o, k);

export function parseChord(raw: string): Parsed {
  let s = raw.trim().replace(/♯/g, "#").replace(/♭/g, "b").replace(/\s+/g, "");
  if (!s) throw new ChordParseError("Digite um acorde");
  s = s[0].toUpperCase() + s.slice(1);
  const m = CHORD_RE.exec(s);
  if (!m) throw new ChordParseError(`Acorde não reconhecido: ${raw}`);
  const [, letter, acc, suffixRaw, bassLetter, bassAcc = ""] = m;
  let key: string | undefined;
  if (has(RAW_ALIASES, suffixRaw)) key = RAW_ALIASES[suffixRaw];
  else {
    const stripped = suffixRaw.replace(/[()]/g, "");
    if (has(ALIASES, stripped)) key = ALIASES[stripped];
  }
  if (key === undefined) {
    throw new ChordParseError(
      bassLetter === undefined && suffixRaw.includes("/")
        ? `Acorde não reconhecido: ${raw}`
        : `Tipo de acorde não reconhecido: ${suffixRaw}`,
    );
  }
  const [intervals, qualityName] = QUALITIES[key];
  return {
    rootPc: pcOf(letter, acc),
    rootName: letter + acc,
    suffix: key,
    qualityName,
    intervals,
    bassPc: bassLetter ? pcOf(bassLetter, bassAcc) : null,
    bassName: bassLetter ? bassLetter + bassAcc : null,
  };
}

function transpose(p: Parsed, shift: number): Parsed {
  const sh = mod12(shift);
  if (sh === 0) return p;
  const rootPc = mod12(p.rootPc + sh);
  const bassPc = p.bassPc !== null ? mod12(p.bassPc + sh) : null;
  return {
    ...p,
    rootPc,
    rootName: TRANSPOSE_NAMES[rootPc],
    bassPc,
    bassName: bassPc !== null ? TRANSPOSE_NAMES[bassPc] : null,
  };
}

const displayName = (p: Parsed) => p.rootName + p.suffix + (p.bassName ? `/${p.bassName}` : "");
const noteNames = (p: Parsed) => (p.rootName.includes("b") || p.rootName === "F" ? FLATS : SHARPS);

function degreeMap(p: Parsed): Map<number, string> {
  const labels = new Map<number, string>();
  for (const iv of p.intervals) {
    let label = INTERVAL_LABELS[iv] ?? String(iv);
    if (p.suffix === "°" && iv === 9) label = "7°";
    labels.set(mod12(p.rootPc + iv), label);
  }
  if (p.bassPc !== null && !labels.has(p.bassPc)) labels.set(p.bassPc, "Baixo");
  return labels;
}

interface RawVoicing {
  frets: number[];
  fingers: number[];
  barre: [number, number, number] | null; // fret, from, to
  score: number;
  position: number;
}

function assign(frets: number[]): { fingers: number[]; barre: [number, number, number] | null } | null {
  const fretted = frets.map((f, i) => [i, f] as const).filter(([, f]) => f > 0);
  const fingers = [0, 0, 0, 0, 0, 0];
  if (!fretted.length) return { fingers, barre: null };
  const byFret = (a: readonly [number, number], b: readonly [number, number]) => a[1] - b[1] || a[0] - b[0];
  const minf = Math.min(...fretted.map(([, f]) => f));
  if (fretted.length <= 4) {
    [...fretted].sort(byFret).forEach(([i], n) => (fingers[i] = n + 1));
    return { fingers, barre: null };
  }
  const minStrs = fretted.filter(([, f]) => f === minf).map(([i]) => i);
  const lo = Math.min(...minStrs);
  const hi = Math.max(...minStrs);
  if (minStrs.length < 2) return null;
  for (let i = lo; i <= hi; i++) if (frets[i] < minf) return null;
  const above = fretted.filter(([, f]) => f > minf).sort(byFret);
  if (1 + above.length > 4) return null;
  for (let i = lo; i <= hi; i++) if (frets[i] === minf) fingers[i] = 1;
  above.forEach(([i], n) => (fingers[i] = n + 2));
  return { fingers, barre: [minf, lo, hi] };
}

function* product(options: number[][], idx = 0, acc: number[] = []): Generator<number[]> {
  if (idx === options.length) {
    yield acc.slice();
    return;
  }
  for (const o of options[idx]) {
    acc.push(o);
    yield* product(options, idx + 1, acc);
    acc.pop();
  }
}

function generateVoicings(p: Parsed): RawVoicing[] {
  const tones = new Set(p.intervals.map((iv) => mod12(p.rootPc + iv)));
  const fifth = mod12(p.rootPc + 7);
  const optional = p.intervals.length >= 4 && p.intervals.includes(7) ? fifth : -1;
  const required = [...tones].filter((pc) => pc !== optional);
  const bassPc = p.bassPc ?? p.rootPc;
  const allowed = new Set([...tones, bassPc]);
  const minStrings = p.intervals.length <= 2 ? 3 : 4;

  const seen = new Map<string, RawVoicing>();
  for (let start = 1; start <= 12; start++) {
    const options = TUNING.map((openPc) => {
      const opts = [-1];
      if (allowed.has(openPc)) opts.push(0);
      for (let f = start; f < start + 4; f++) if (allowed.has(mod12(openPc + f))) opts.push(f);
      return opts;
    });
    for (const frets of product(options)) {
      const key = frets.join(",");
      if (seen.has(key)) continue;
      const played = frets.map((f, i) => (f >= 0 ? i : -1)).filter((i) => i >= 0);
      if (played.length < minStrings) continue;
      const first = played[0];
      if (mod12(TUNING[first] + frets[first]) !== bassPc) continue;
      let gaps = 0;
      for (let i = first; i < 6; i++) if (frets[i] < 0) gaps++;
      if (gaps > 1) continue;
      const pcs = new Set(played.map((i) => mod12(TUNING[i] + frets[i])));
      if (!required.every((pc) => pcs.has(pc))) continue;
      const fretted = frets.filter((f) => f > 0);
      const hasOpen = frets.includes(0);
      const minf = fretted.length ? Math.min(...fretted) : 0;
      const maxf = fretted.length ? Math.max(...fretted) : 0;
      if (fretted.length && maxf - minf > 3) continue;
      if (hasOpen && maxf > 4) continue;
      const a = assign(frets);
      if (!a) continue;
      const nFingers = a.barre ? new Set(a.fingers.filter((f) => f)).size : fretted.length;
      const interiorMute = gaps === 1 && frets[5] >= 0;
      const opens = frets.filter((f) => f === 0).length;
      const last = played[played.length - 1];
      let interiorOpens = 0;
      for (let i = first + 1; i < last; i++) if (frets[i] === 0) interiorOpens++;
      const score =
        played.length * 2 -
        nFingers -
        (a.barre ? 1 : 0) -
        minf * 0.6 -
        (fretted.length && maxf - minf === 3 ? 1 : 0) +
        (maxf <= 3 ? opens * 1.5 : 0) -
        (maxf >= 4 ? interiorOpens * 2 : 0) +
        (pcs.has(fifth) ? 1 : 0) -
        (interiorMute ? 3 : 0) -
        (gaps === 1 && !interiorMute ? 1 : 0);
      seen.set(key, { frets, fingers: a.fingers, barre: a.barre, score, position: minf });
    }
  }

  const all = [...seen.values()];
  const playedCount = (v: RawVoicing) => v.frets.filter((f) => f >= 0).length;
  const isSubset = (a: RawVoicing, b: RawVoicing) =>
    a !== b && a.frets.every((fa, i) => fa < 0 || fa === b.frets[i]) && playedCount(b) > playedCount(a);
  const voicings = all.filter((v) => !all.some((w) => isSubset(v, w)));
  if (!voicings.length) return [];

  const best = voicings.reduce((m, v) => (v.score > m.score ? v : m));
  const groups = new Map<number, RawVoicing[]>();
  for (const v of voicings) groups.set(v.position, [...(groups.get(v.position) ?? []), v]);
  let picked: RawVoicing[] = [];
  for (const pos of [...groups.keys()].sort((x, y) => x - y)) {
    picked.push(...groups.get(pos)!.sort((x, y) => y.score - x.score).slice(0, 2));
  }
  picked = picked.filter((v) => v !== best).sort((x, y) => x.position - y.position || y.score - x.score);
  return [best, ...picked.slice(0, MAX_VOICINGS - 1)];
}

export function getChord(name: string, shift: number): ChordResult {
  const original = parseChord(name);
  const chord = transpose(original, shift);
  const names = noteNames(chord);
  const degrees = degreeMap(chord);
  const tones = chord.intervals.map((iv) => mod12(chord.rootPc + iv));

  const voicings: Voicing[] = generateVoicings(chord).map((v) => {
    const fretted = v.frets.filter((f) => f > 0);
    const maxf = fretted.length ? Math.max(...fretted) : 0;
    const pcs = v.frets.map((f, i) => (f >= 0 ? mod12(TUNING[i] + f) : null));
    return {
      frets: v.frets,
      fingers: v.fingers,
      barre: v.barre ? { fret: v.barre[0], from_string: v.barre[1], to_string: v.barre[2] } : null,
      base_fret: maxf <= 4 ? 1 : v.position,
      position: v.position,
      string_notes: pcs.map((pc) => (pc !== null ? names[pc] : null)),
      string_degrees: pcs.map((pc) => (pc !== null ? (degrees.get(pc) ?? null) : null)),
    };
  });

  return {
    query: name,
    shift,
    name: displayName(chord),
    original_name: displayName(original),
    root: chord.rootName,
    suffix: chord.suffix,
    bass: chord.bassName,
    quality_name: chord.qualityName,
    notes: tones.map((pc) => names[pc]),
    degrees: tones.map((pc) => degrees.get(pc)!),
    voicings,
  };
}
