interface PresetPickerProps<P> {
  presets: P[]
  active: P
  onChoose: (preset: P) => void
}

/** Preset buttons, with a description of the chosen one. */
export function PresetPicker<P extends { id: string; label: string; description: string }>({
  presets, active, onChoose,
}: PresetPickerProps<P>) {
  return (
    <>
      <div role="group" aria-label="Presets" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-text-muted">Presets</span>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={preset.id === active.id}
            onClick={() => onChoose(preset)}
            className={`rounded-lg border px-3 py-1.5 text-xs ${preset.id === active.id
              ? 'border-accent bg-accent/15 text-text'
              : 'border-border text-text-muted hover:bg-surface-2 hover:text-text'}`}
          >{preset.label}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-muted">{active.description}</p>
    </>
  )
}
