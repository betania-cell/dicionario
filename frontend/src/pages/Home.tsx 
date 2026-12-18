import { useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ChordDiagram from "@/components/ChordDiagram";
import { ChordParseError } from "@/lib/chordEngine";
import { ROOTS, TYPES, useChord } from "@/lib/chords";
import { cn } from "@/lib/utils";

const chip =
  "h-9 min-w-9 px-3 rounded-md border text-sm font-mono transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-black active:scale-[0.97]";

function errorMessage(error: unknown): string {
  if (error instanceof ChordParseError) return error.message;
  return "Não foi possível calcular este acorde.";
}

export default function Home() {
  const [input, setInput] = useState("C");
  const [query, setQuery] = useState("C");
  const [shift, setShift] = useState(0);
  const [selected, setSelected] = useState(0);

  const { data, error } = useChord(query, shift);
  const chord = error ? undefined : data;
  const voicings = chord?.voicings ?? [];
  const idx = Math.min(selected, Math.max(voicings.length - 1, 0));
  const current = voicings[idx];

  const search = (name: string) => {
    const n = name.trim();
    if (!n) return;
    setInput(n);
    setQuery(n);
    setShift(0);
    setSelected(0);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    search(input);
  };

  const transposeBy = (d: number) => {
    setShift((s) => {
      const next = s + d;
      return next > 11 ? next - 12 : next < -11 ? next + 12 : next;
    });
    setSelected(0);
  };

  // Root/type chips compose from the currently displayed chord (after transposition).
  const currentRoot = chord?.root ?? "C";
  const currentSuffix = chord?.suffix ?? "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (!voicings.length) return;
      if (e.key === "ArrowRight") setSelected((s) => Math.min(s + 1, voicings.length - 1));
      if (e.key === "ArrowLeft") setSelected((s) => Math.max(s - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [voicings.length]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-5 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight" data-testid="app-title">
              Acordes<span className="text-muted-foreground">/</span>Violão
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Digite um acorde e veja todas as formas de montá-lo no braço.</p>
          </div>
          <div className="hidden sm:block text-right" data-testid="tuning-indicator">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Afinação padrão</div>
            <div className="font-mono text-sm font-semibold tracking-[0.3em]">E A D G B E</div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8 py-8 space-y-8">
        {/* Search + transpose */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <form onSubmit={onSubmit} className="lg:col-span-8 flex gap-2" data-testid="chord-search-form">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ex.: C, Am7, F#m7(b5), G/B, Bb9, Dsus4…"
                className="h-14 pl-12 text-xl font-mono bg-white border-black/20 focus-visible:border-black"
                autoComplete="off"
                spellCheck={false}
                data-testid="chord-search-input"
              />
            </div>
            <Button type="submit" className="h-14 px-6 text-base" data-testid="chord-search-button">
              Buscar
            </Button>
          </form>

          <div className="lg:col-span-4 flex items-center gap-2 rounded-lg border bg-white px-3 h-14" data-testid="transpose-controls">
            <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground mr-auto">Tom</span>
            <Button variant="outline" size="icon" onClick={() => transposeBy(-1)} aria-label="Descer meio tom" data-testid="transpose-down-button">
              <Minus />
            </Button>
            <span className="w-12 text-center font-mono text-lg font-bold tabular-nums" data-testid="transpose-shift-value">
              {shift > 0 ? `+${shift}` : shift}
            </span>
            <Button variant="outline" size="icon" onClick={() => transposeBy(1)} aria-label="Subir meio tom" data-testid="transpose-up-button">
              <Plus />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShift(0);
                setSelected(0);
              }}
              disabled={shift === 0}
              aria-label="Voltar ao tom original"
              data-testid="transpose-reset-button"
            >
              <RotateCcw />
            </Button>
          </div>
        </section>

        {/* Quick chips */}
        <section className="space-y-3">
          <div className="flex flex-wrap gap-1.5" data-testid="root-chips">
            {ROOTS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => search(r + currentSuffix)}
                className={cn(chip, r === currentRoot ? "bg-black text-white border-black" : "bg-white")}
                data-testid={`root-chip-${r.replace("#", "sharp")}`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="type-chips">
            {TYPES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => search(currentRoot + t.suffix)}
                className={cn(chip, t.suffix === currentSuffix ? "bg-black text-white border-black" : "bg-[#F5F5F5] border-transparent")}
                data-testid={`type-chip-${t.label.replace(/[^a-zA-Z0-9]/g, "") || "dim"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-[#B91C1C]/30 bg-white px-4 py-3 text-sm text-[#B91C1C]" data-testid="chord-error-message">
            {errorMessage(error)}
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main chord */}
          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <div className="rounded-lg border bg-white shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-6" data-testid="main-chord-card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div
                    key={chord?.name}
                    className="font-heading text-5xl font-bold tracking-tight animate-rise break-words"
                    data-testid="main-chord-name"
                  >
                    {chord?.name ?? "—"}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1" data-testid="main-chord-quality">
                    {chord?.quality_name ?? ""}
                  </div>
                </div>
                {chord && shift !== 0 && (
                  <div className="shrink-0 rounded-md bg-[#F5F5F5] px-2.5 py-1.5 text-xs text-right" data-testid="original-chord-label">
                    <div className="text-muted-foreground">Original</div>
                    <div className="font-mono font-semibold">{chord.original_name}</div>
                  </div>
                )}
              </div>

              {chord && (
                <div className="mt-4 flex flex-wrap gap-1.5" data-testid="chord-notes">
                  {chord.notes.map((n, i) => (
                    <span
                      key={`${n}-${i}`}
                      className={cn(
                        "inline-flex items-baseline gap-1.5 rounded-md px-2.5 py-1 font-mono text-sm",
                        i === 0 ? "bg-black text-white" : "bg-[#F5F5F5] text-black",
                      )}
                      data-testid={`chord-note-${i}`}
                    >
                      <b>{n}</b>
                      <span className={cn("text-[11px]", i === 0 ? "text-white/70" : "text-muted-foreground")}>
                        {chord.degrees[i]}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex justify-center">
                {current ? (
                  <ChordDiagram
                    key={`${chord?.name}-${idx}`}
                    voicing={current}
                    showLabels
                    className="w-full max-w-[300px] animate-rise"
                    testId="main-chord-diagram"
                  />
                ) : (
                  <div className="h-[300px] w-full grid place-items-center text-sm text-muted-foreground" data-testid="main-chord-empty">
                    {chord ? "Nenhuma forma encontrada para este acorde." : "Digite um acorde para ver o diagrama."}
                  </div>
                )}
              </div>

              {voicings.length > 0 && (
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setSelected(Math.max(idx - 1, 0))}
                    disabled={idx === 0}
                    aria-label="Forma anterior"
                    data-testid="prev-voicing-button"
                  >
                    <ChevronLeft />
                  </Button>
                  <div className="text-center">
                    <div className="font-mono text-sm font-semibold" data-testid="voicing-counter">
                      Forma {idx + 1} de {voicings.length}
                    </div>
                    <div className="text-xs text-muted-foreground" data-testid="voicing-position">
                      {current && (current.frets.includes(0) || current.position === 0 ? "Posição aberta" : `${current.position}ª casa`)}
                      {current?.barre ? " · com pestana" : ""}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setSelected(Math.min(idx + 1, voicings.length - 1))}
                    disabled={idx >= voicings.length - 1}
                    aria-label="Próxima forma"
                    data-testid="next-voicing-button"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Alternatives */}
          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-heading text-xl font-bold tracking-tight">Outras formas de montar</h2>
              <span className="text-xs text-muted-foreground font-mono" data-testid="voicings-count">
                {voicings.length} formas
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" data-testid="voicings-grid">
              {voicings.map((v, i) => (
                <button
                  key={`${chord?.name}-${v.frets.join(",")}`}
                  type="button"
                  onClick={() => setSelected(i)}
                  className={cn(
                    "group rounded-lg border bg-white p-3 text-left transition-[border-color,box-shadow,transform] duration-150 ease-out hover:border-black active:scale-[0.98] animate-rise",
                    i === idx && "border-black ring-1 ring-black",
                  )}
                  style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}
                  data-testid={`voicing-card-${i}`}
                  aria-pressed={i === idx}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-semibold">#{i + 1}</span>
                    <span className="text-muted-foreground">
                      {v.frets.includes(0) || v.position === 0 ? "aberta" : `${v.position}ª casa`}
                    </span>
                  </div>
                  <ChordDiagram voicing={v} className="w-full" testId={`voicing-diagram-${i}`} />
                </button>
              ))}
            </div>
          </div>
        </section>

        <footer className="pt-6 pb-10 text-xs text-muted-foreground border-t">
          Dedos: 1 indicador · 2 médio · 3 anelar · 4 mínimo · O corda solta · X corda abafada · Use ← → para navegar entre as formas.
        </footer>
      </main>
    </div>
  );
}
