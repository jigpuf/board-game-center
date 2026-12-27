// Generated from board-game-center/games/tank-artillery/animation.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
/** Visual playback only. Physics in logic.ts stays at full simulation speed. */
export const ANIMATION_TIME_SCALE = 0.2;
export const EXPLOSION_TIME_SCALE = 0.28;
export const FRAME_MS = 16;
export const FULL_SPEED_TRAIL_STEPS_PER_FRAME = 5;
export const FULL_SPEED_EXPLOSION_MS = 420;
export function trailProgressPerMs(timeScale = ANIMATION_TIME_SCALE) {
    return (FULL_SPEED_TRAIL_STEPS_PER_FRAME / FRAME_MS) * timeScale;
}
export function trailPlaybackMs(trailLength, timeScale = ANIMATION_TIME_SCALE) {
    if (trailLength <= 1)
        return 0;
    return (trailLength - 1) / trailProgressPerMs(timeScale);
}
export function explosionDurationMs(timeScale = EXPLOSION_TIME_SCALE) {
    return FULL_SPEED_EXPLOSION_MS / timeScale;
}
export function sampleTrail(trail, progress) {
    if (trail.length === 0)
        return null;
    if (progress <= 0)
        return trail[0];
    const last = trail.length - 1;
    if (progress >= last)
        return trail[last];
    const index = Math.floor(progress);
    const t = progress - index;
    const from = trail[index];
    const to = trail[index + 1];
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}
export function smokeUntil(trail, progress) {
    if (trail.length === 0)
        return [];
    const end = Math.min(trail.length, Math.max(1, Math.floor(progress) + 1));
    const smoke = trail.slice(0, end);
    const tip = sampleTrail(trail, progress);
    if (tip && (smoke.length === 0 || smoke[smoke.length - 1].x !== tip.x || smoke[smoke.length - 1].y !== tip.y)) {
        smoke.push(tip);
    }
    return smoke;
}
export function explosionEase(progress) {
    const t = Math.max(0, Math.min(1, progress));
    return 1 - (1 - t) * (1 - t);
}
