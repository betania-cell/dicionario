import type { Voicing } from "@/lib/chords";

const W = 220;
const PAD_L = 38;
const PAD_R = 20;
const TOP = 44;
const FRET_H = 40;
const FRETS = 5;
const SX = (W - PAD_L - PAD_R) / 5;
const BOARD_BOTTOM = TOP + FRET_H * FRETS;
const GAUGE = [2.4, 2.0, 1.7, 1.4, 1.2, 1.0];
const R = 12;

interface Props {
  voicing: Voicing;
  showLabels?: boolean;
  className?: string;
  testId: string;
}

const sx = (i: number) => PAD_L + i * SX;
const fy = (fret: number, base: number) => TOP + (fret - base + 0.5) * FRET_H;

export default function ChordDiagram({ voicing, showLabels = false, className, testId }: Props) {
  const { frets, fingers, barre, base_fret: base } = voicing;
  const H = BOARD_BOTTOM + (showLabels ? 54 : 26);
  const desc = frets
    .map((f, i) => `corda ${6 - i}: ${f < 0 ? "abafada" : f === 0 ? "solta" : `casa ${f}, dedo ${fingers[i]}`}`)
    .join("; ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label={desc}
      data-testid={testId}
      data-frets={frets.join(",")}
    >
      {/* frets */}
      {Array.from({ length: FRETS + 1 }, (_, k) => (
        <line
          key={`f${k}`}
          x1={sx(0)}
          x2={sx(5)}
          y1={TOP + k * FRET_H}
          y2={TOP + k * FRET_H}
          stroke="#000"
          strokeWidth={k === 0 && base === 1 ? 6 : 1.5}
          strokeLinecap={k === 0 && base === 1 ? "square" : "butt"}
        />
      ))}
      {/* strings */}
      {GAUGE.map((g, i) => (
        <line key={`s${i}`} x1={sx(i)} x2={sx(i)} y1={TOP} y2={BOARD_BOTTOM} stroke="#000" strokeWidth={g} />
      ))}
      {/* base fret label */}
      {base > 1 && (
        <text
          x={PAD_L - 12}
          y={fy(base, base) + 5}
          textAnchor="end"
          fontSize="15"
          fontWeight="700"
          fill="#000"
          fontFamily="'JetBrains Mono Variable', monospace"
          data-testid={`${testId}-base-fret`}
        >
          {base}ª
        </text>
      )}
      {/* open / muted markers */}
      {frets.map((f, i) =>
        f < 0 ? (
          <g key={`m${i}`} stroke="#000" strokeWidth={2} strokeLinecap="round">
            <line x1={sx(i) - 6} x2={sx(i) + 6} y1={TOP - 26} y2={TOP - 14} />
            <line x1={sx(i) + 6} x2={sx(i) - 6} y1={TOP - 26} y2={TOP - 14} />
          </g>
        ) : f === 0 ? (
          <circle key={`o${i}`} cx={sx(i)} cy={TOP - 20} r={7} fill="#fff" stroke="#000" strokeWidth={2} />
        ) : null,
      )}
      {/* barre */}
      {barre && (
        <g>
          <rect
            x={sx(barre.from_string) - R}
            y={fy(barre.fret, base) - R}
            width={sx(barre.to_string) - sx(barre.from_string) + 2 * R}
            height={2 * R}
            rx={R}
            fill="#000"
          />
          <text
            x={(sx(barre.from_string) + sx(barre.to_string)) / 2}
            y={fy(barre.fret, base) + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#fff"
            fontFamily="'JetBrains Mono Variable', monospace"
          >
            1
          </text>
        </g>
      )}
      {/* finger dots */}
      {frets.map((f, i) => {
        if (f <= 0) return null;
        if (barre && f === barre.fret && i >= barre.from_string && i <= barre.to_string && fingers[i] === 1)
          return null;
        return (
          <g key={`d${i}`}>
            <circle cx={sx(i)} cy={fy(f, base)} r={R} fill="#000" />
            <text
              x={sx(i)}
              y={fy(f, base) + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill="#fff"
              fontFamily="'JetBrains Mono Variable', monospace"
            >
              {fingers[i] || ""}
            </text>
          </g>
        );
      })}
      {/* bottom labels */}
      {voicing.string_notes.map((n, i) => (
        <text
          key={`n${i}`}
          x={sx(i)}
          y={BOARD_BOTTOM + 20}
          textAnchor="middle"
          fontSize="13"
          fontWeight="600"
          fill={n ? "#000" : "#A3A3A3"}
          fontFamily="'JetBrains Mono Variable', monospace"
        >
          {n ?? "·"}
        </text>
      ))}
      {showLabels &&
        voicing.string_degrees.map((d, i) => (
          <text
            key={`g${i}`}
            x={sx(i)}
            y={BOARD_BOTTOM + 42}
            textAnchor="middle"
            fontSize="11"
            fill="#525252"
            fontFamily="'JetBrains Mono Variable', monospace"
          >
            {d ?? ""}
          </text>
        ))}
    </svg>
  );
}
