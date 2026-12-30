// Generated from board-game-center/components/ModeToggle.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { cn } from '../lib/cn';
export function ModeToggle({ value, options, onChange, }) {
    return (<div className="bgc:inline-flex bgc:rounded-full bgc:bg-white/10 bgc:p-1">
      {options.map(([id, label]) => (<button key={id} type="button" onClick={() => onChange(id)} className={cn('bgc:min-h-11 bgc:rounded-full bgc:px-4 bgc:text-sm bgc:font-semibold', value === id ? 'bgc:bg-cream bgc:text-ink' : 'bgc:text-cream-dim')}>
          {label}
        </button>))}
    </div>);
}
