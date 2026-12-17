from fastapi import APIRouter, HTTPException, Query

from lib.chords import (
    TUNING, ChordParseError, degree_map, display_name, generate_voicings, note_names, parse_chord, transpose,
)
from models.chord import Barre, ChordResult, Voicing

router = APIRouter()


@router.get("/chords", response_model=ChordResult)
async def get_chord(name: str = Query(..., min_length=1, max_length=20), shift: int = Query(0, ge=-24, le=24)):
    try:
        original = parse_chord(name)
    except ChordParseError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    chord = transpose(original, shift)
    names = note_names(chord)
    degrees = degree_map(chord)
    tones = [(chord.root_pc + iv) % 12 for iv in chord.intervals]

    voicings = []
    for v in generate_voicings(chord):
        fretted = [f for f in v.frets if f > 0]
        maxf = max(fretted) if fretted else 0
        pcs = [(TUNING[i] + f) % 12 if f >= 0 else None for i, f in enumerate(v.frets)]
        voicings.append(Voicing(
            frets=v.frets,
            fingers=v.fingers,
            barre=Barre(fret=v.barre[0], from_string=v.barre[1], to_string=v.barre[2]) if v.barre else None,
            base_fret=1 if maxf <= 4 else v.position,
            position=v.position,
            string_notes=[names[pc] if pc is not None else None for pc in pcs],
            string_degrees=[degrees.get(pc) if pc is not None else None for pc in pcs],
        ))

    return ChordResult(
        query=name,
        shift=shift,
        name=display_name(chord),
        original_name=display_name(original),
        root=chord.root_name,
        suffix=chord.suffix,
        bass=chord.bass_name,
        quality_name=chord.quality_name,
        notes=[names[pc] for pc in tones],
        degrees=[degrees[pc] for pc in tones],
        voicings=voicings,
    )
