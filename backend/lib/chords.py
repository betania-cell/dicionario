"""Algorithmic guitar chord engine — standard tuning EADGBE (string 0 = low E)."""

import itertools
import re
from dataclasses import dataclass

SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
# Spelling used when a root is produced by transposition
TRANSPOSE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
LETTER_PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
TUNING = [4, 9, 2, 7, 11, 4]  # E A D G B E
MAX_VOICINGS = 14

# canonical suffix -> (intervals in semitones, Portuguese name)
QUALITIES: dict[str, tuple[list[int], str]] = {
    "": ([0, 4, 7], "Maior"),
    "m": ([0, 3, 7], "Menor"),
    "5": ([0, 7], "Power chord (quinta)"),
    "7": ([0, 4, 7, 10], "Sétima dominante"),
    "7M": ([0, 4, 7, 11], "Sétima maior"),
    "m7": ([0, 3, 7, 10], "Menor com sétima"),
    "m7M": ([0, 3, 7, 11], "Menor com sétima maior"),
    "6": ([0, 4, 7, 9], "Maior com sexta"),
    "m6": ([0, 3, 7, 9], "Menor com sexta"),
    "dim": ([0, 3, 6], "Diminuto (tríade)"),
    "°": ([0, 3, 6, 9], "Diminuto com sétima"),
    "m7(b5)": ([0, 3, 6, 10], "Meio-diminuto"),
    "aug": ([0, 4, 8], "Aumentado"),
    "7(#5)": ([0, 4, 8, 10], "Sétima com quinta aumentada"),
    "sus2": ([0, 2, 7], "Suspenso com segunda"),
    "sus4": ([0, 5, 7], "Suspenso com quarta"),
    "7sus4": ([0, 5, 7, 10], "Sétima com quarta suspensa"),
    "add9": ([0, 4, 7, 14], "Maior com nona adicionada"),
    "m(add9)": ([0, 3, 7, 14], "Menor com nona adicionada"),
    "9": ([0, 4, 7, 10, 14], "Sétima com nona"),
    "m9": ([0, 3, 7, 10, 14], "Menor com sétima e nona"),
    "7M(9)": ([0, 4, 7, 11, 14], "Sétima maior com nona"),
    "6/9": ([0, 4, 7, 9, 14], "Sexta com nona"),
    "7(b9)": ([0, 4, 7, 10, 13], "Sétima com nona menor"),
    "7(#9)": ([0, 4, 7, 10, 15], "Sétima com nona aumentada"),
    "11": ([0, 7, 10, 14, 17], "Décima primeira"),
    "m11": ([0, 3, 7, 10, 17], "Menor com décima primeira"),
    "13": ([0, 4, 7, 10, 21], "Sétima com décima terceira"),
}

# Raw aliases (parentheses kept) checked first, then aliases with parentheses removed.
_RAW_ALIASES = {
    "(9)": "add9", "(add9)": "add9", "m(9)": "m(add9)", "m(add9)": "m(add9)",
    "7(9)": "9", "m7(9)": "m9", "7M(9)": "7M(9)", "maj7(9)": "7M(9)", "6(9)": "6/9",
    "7(4)": "7sus4", "7(11)": "11", "m7(11)": "m11", "7(13)": "13",
}
_ALIASES = {
    "": "", "M": "", "maj": "", "major": "",
    "m": "m", "min": "m", "mi": "m", "-": "m",
    "5": "5",
    "7": "7", "dom7": "7",
    "7M": "7M", "maj7": "7M", "Maj7": "7M", "M7": "7M", "ma7": "7M", "7+": "7M", "Δ": "7M", "Δ7": "7M",
    "m7": "m7", "min7": "m7", "mi7": "m7", "-7": "m7",
    "m7M": "m7M", "mM7": "m7M", "mmaj7": "m7M", "mMaj7": "m7M", "m7+": "m7M",
    "6": "6", "m6": "m6", "min6": "m6",
    "dim": "dim", "°": "°", "º": "°", "o": "°", "dim7": "°", "°7": "°", "º7": "°", "o7": "°",
    "m7b5": "m7(b5)", "m7-5": "m7(b5)", "ø": "m7(b5)", "ø7": "m7(b5)", "m75-": "m7(b5)",
    "aug": "aug", "+": "aug", "5+": "aug", "#5": "aug",
    "7#5": "7(#5)", "7+5": "7(#5)", "aug7": "7(#5)", "+7": "7(#5)", "75+": "7(#5)",
    "sus2": "sus2", "sus4": "sus4", "sus": "sus4", "4": "sus4",
    "7sus4": "7sus4", "7sus": "7sus4", "74": "7sus4",
    "add9": "add9", "add2": "add9", "madd9": "m(add9)",
    "9": "9", "79": "9", "m9": "m9", "m79": "m9", "min9": "m9",
    "7M9": "7M(9)", "maj9": "7M(9)", "M9": "7M(9)",
    "6/9": "6/9", "69": "6/9",
    "7b9": "7(b9)", "7-9": "7(b9)", "7#9": "7(#9)", "7+9": "7(#9)",
    "11": "11", "711": "11", "m11": "m11", "m711": "m11",
    "13": "13", "713": "13",
}

_INTERVAL_LABELS = {
    0: "T", 2: "2", 3: "3m", 4: "3M", 5: "4", 6: "5b", 7: "5J", 8: "5#", 9: "6",
    10: "7m", 11: "7M", 13: "9b", 14: "9", 15: "9#", 17: "11", 21: "13",
}

_CHORD_RE = re.compile(r"^([A-G])([#b]?)(.*?)(?:/([A-G])([#b]?))?$")


class ChordParseError(ValueError):
    pass


@dataclass
class ParsedChord:
    root_pc: int
    root_name: str
    suffix: str  # canonical
    quality_name: str
    intervals: list[int]
    bass_pc: int | None
    bass_name: str | None


def _pc(letter: str, acc: str) -> int:
    return (LETTER_PC[letter] + (1 if acc == "#" else -1 if acc == "b" else 0)) % 12


def parse_chord(raw: str) -> ParsedChord:
    s = raw.strip().replace("♯", "#").replace("♭", "b").replace(" ", "")
    if not s:
        raise ChordParseError("Digite um acorde")
    s = s[0].upper() + s[1:]
    m = _CHORD_RE.match(s)
    if not m:
        raise ChordParseError(f"Acorde não reconhecido: {raw}")
    letter, acc, suffix_raw, bass_letter, bass_acc = m.groups()
    if bass_letter is None and "/" in suffix_raw and suffix_raw not in _ALIASES and suffix_raw not in _RAW_ALIASES:
        raise ChordParseError(f"Acorde não reconhecido: {raw}")
    key = _RAW_ALIASES.get(suffix_raw)
    if key is None:
        key = _ALIASES.get(suffix_raw.replace("(", "").replace(")", ""))
    if key is None:
        raise ChordParseError(f"Tipo de acorde não reconhecido: {suffix_raw}")
    intervals, qname = QUALITIES[key]
    bass_pc = _pc(bass_letter, bass_acc) if bass_letter else None
    return ParsedChord(
        root_pc=_pc(letter, acc), root_name=letter + acc, suffix=key, quality_name=qname,
        intervals=intervals, bass_pc=bass_pc, bass_name=(bass_letter + bass_acc) if bass_letter else None,
    )


def transpose(parsed: ParsedChord, shift: int) -> ParsedChord:
    shift %= 12
    if shift == 0:
        return parsed
    root_pc = (parsed.root_pc + shift) % 12
    bass_pc = (parsed.bass_pc + shift) % 12 if parsed.bass_pc is not None else None
    return ParsedChord(
        root_pc=root_pc, root_name=TRANSPOSE_NAMES[root_pc], suffix=parsed.suffix,
        quality_name=parsed.quality_name, intervals=parsed.intervals, bass_pc=bass_pc,
        bass_name=TRANSPOSE_NAMES[bass_pc] if bass_pc is not None else None,
    )


def display_name(p: ParsedChord) -> str:
    return p.root_name + p.suffix + (f"/{p.bass_name}" if p.bass_name else "")


def note_names(p: ParsedChord) -> list[str]:
    return FLATS if ("b" in p.root_name or p.root_name == "F") else SHARPS


def degree_map(p: ParsedChord) -> dict[int, str]:
    labels = {}
    for iv in p.intervals:
        label = _INTERVAL_LABELS.get(iv, str(iv))
        if p.suffix == "°" and iv == 9:
            label = "7°"
        labels[(p.root_pc + iv) % 12] = label
    if p.bass_pc is not None and p.bass_pc not in labels:
        labels[p.bass_pc] = "Baixo"
    return labels


@dataclass
class RawVoicing:
    frets: list[int]
    fingers: list[int]
    barre: tuple[int, int, int] | None  # (fret, from_string, to_string)
    score: float
    position: int


def _assign(frets: list[int]) -> tuple[list[int], tuple[int, int, int] | None] | None:
    fretted = [(i, f) for i, f in enumerate(frets) if f > 0]
    fingers = [0] * 6
    if not fretted:
        return fingers, None
    minf = min(f for _, f in fretted)
    if len(fretted) <= 4:
        for n, (i, _) in enumerate(sorted(fretted, key=lambda x: (x[1], x[0]))):
            fingers[i] = n + 1
        return fingers, None
    min_strs = [i for i, f in fretted if f == minf]
    lo, hi = min(min_strs), max(min_strs)
    if len(min_strs) < 2 or any(frets[i] < minf for i in range(lo, hi + 1)):
        return None
    above = sorted([(i, f) for i, f in fretted if f > minf], key=lambda x: (x[1], x[0]))
    if 1 + len(above) > 4:
        return None
    for i in range(lo, hi + 1):
        if frets[i] == minf:
            fingers[i] = 1
    for n, (i, _) in enumerate(above):
        fingers[i] = n + 2
    return fingers, (minf, lo, hi)


def generate_voicings(p: ParsedChord) -> list[RawVoicing]:
    allowed = {(p.root_pc + iv) % 12 for iv in p.intervals}
    optional = {(p.root_pc + 7) % 12} if len(p.intervals) >= 4 and 7 in p.intervals else set()
    required = allowed - optional
    bass_pc = p.bass_pc if p.bass_pc is not None else p.root_pc
    allowed = allowed | {bass_pc}
    min_strings = 3 if len(p.intervals) <= 2 else 4

    seen: dict[tuple[int, ...], RawVoicing] = {}
    for start in range(1, 13):
        options = []
        for open_pc in TUNING:
            opts = [-1]
            if open_pc in allowed:
                opts.append(0)
            opts += [f for f in range(start, start + 4) if (open_pc + f) % 12 in allowed]
            options.append(opts)
        for combo in itertools.product(*options):
            frets = list(combo)
            if tuple(frets) in seen:
                continue
            played = [i for i, f in enumerate(frets) if f >= 0]
            if len(played) < min_strings:
                continue
            first = played[0]
            if (TUNING[first] + frets[first]) % 12 != bass_pc:
                continue
            gaps = sum(1 for i in range(first, 6) if frets[i] < 0)
            if gaps > 1:
                continue
            pcs = {(TUNING[i] + frets[i]) % 12 for i in played}
            if not required <= pcs:
                continue
            fretted = [f for f in frets if f > 0]
            has_open = any(f == 0 for f in frets)
            minf = min(fretted) if fretted else 0
            maxf = max(fretted) if fretted else 0
            if fretted and maxf - minf > 3:
                continue
            if has_open and maxf > 4:
                continue
            assigned = _assign(frets)
            if assigned is None:
                continue
            fingers, barre = assigned
            n_fingers = len({(fingers[i], frets[i]) for i in range(6) if fingers[i]}) if barre else len(fretted)
            interior_mute = gaps == 1 and frets[5] >= 0
            opens = sum(1 for f in frets if f == 0)
            last = played[-1]
            interior_opens = sum(1 for i in range(first + 1, last) if frets[i] == 0)
            score = (
                len(played) * 2
                - n_fingers
                - (1 if barre else 0)
                - minf * 0.6
                - (1 if fretted and maxf - minf == 3 else 0)
                + (opens * 1.5 if maxf <= 3 else 0)
                - (interior_opens * 2 if maxf >= 4 else 0)
                + (1 if ((p.root_pc + 7) % 12) in pcs else 0)
                - (3 if interior_mute else 0)
                - (1 if gaps == 1 and not interior_mute else 0)
            )
            seen[tuple(frets)] = RawVoicing(frets, fingers, barre, score, minf)

    voicings = list(seen.values())
    # drop voicings that are a subset (fewer strings) of another identical-fret voicing
    def is_subset(a: RawVoicing, b: RawVoicing) -> bool:
        return a is not b and all(fa < 0 or fa == fb for fa, fb in zip(a.frets, b.frets)) and \
            sum(f >= 0 for f in b.frets) > sum(f >= 0 for f in a.frets)

    voicings = [v for v in voicings if not any(is_subset(v, w) for w in voicings)]
    if not voicings:
        return []

    best = max(voicings, key=lambda v: v.score)
    groups: dict[int, list[RawVoicing]] = {}
    for v in voicings:
        groups.setdefault(v.position, []).append(v)
    picked: list[RawVoicing] = []
    for pos in sorted(groups):
        picked += sorted(groups[pos], key=lambda v: -v.score)[:2]
    picked = [v for v in picked if v is not best]
    picked.sort(key=lambda v: (v.position, -v.score))
    return [best] + picked[: MAX_VOICINGS - 1]
