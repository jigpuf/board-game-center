// Generated from board-game-center/lib/cn.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
const twMerge = extendTailwindMerge({ prefix: 'bgc' });
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
