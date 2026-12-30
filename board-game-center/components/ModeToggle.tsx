import { cn } from '../lib/cn'

export function ModeToggle<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (value: T) => void
}) {
  return (
    <div className="bgc:inline-flex bgc:rounded-full bgc:bg-white/10 bgc:p-1">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            'bgc:min-h-11 bgc:rounded-full bgc:px-4 bgc:text-sm bgc:font-semibold',
            value === id ? 'bgc:bg-cream bgc:text-ink' : 'bgc:text-cream-dim',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
