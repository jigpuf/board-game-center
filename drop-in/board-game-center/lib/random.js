// Generated from board-game-center/lib/random.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export function shuffle(items, rng) {
    const next = [...items];
    for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const swap = next[i];
        next[i] = next[j];
        next[j] = swap;
    }
    return next;
}
export function rollDie(rng) {
    return 1 + Math.floor(rng() * 6);
}
export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
