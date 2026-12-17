from pydantic import BaseModel


class Barre(BaseModel):
    fret: int
    from_string: int  # 0 = low E
    to_string: int


class Voicing(BaseModel):
    frets: list[int]  # per string, low E -> high E; -1 = muted, 0 = open
    fingers: list[int]  # 0 = no finger
    barre: Barre | None
    base_fret: int  # first fret drawn in the diagram (1 = nut visible)
    position: int  # lowest fretted fret (0 = only open strings)
    string_notes: list[str | None]
    string_degrees: list[str | None]


class ChordResult(BaseModel):
    query: str
    shift: int
    name: str
    original_name: str
    root: str
    suffix: str
    bass: str | None
    quality_name: str
    notes: list[str]
    degrees: list[str]
    voicings: list[Voicing]
o