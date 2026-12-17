// Generated from board-game-center/games/hangman/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { randomWord } from './words';
export const MAX_MISSES = 6;
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export function normalizeSecret(raw) {
    return raw.toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function createSolo(category, rng = Math.random) {
    const pick = randomWord(category, rng);
    return {
        mode: 'solo',
        category: pick.category,
        secret: pick.word.toUpperCase(),
        hint: '',
        guesses: [],
        phase: 'play',
    };
}
export function createPass(secret, hint) {
    const clean = normalizeSecret(secret);
    if (!/[A-Z]/.test(clean))
        return null;
    return { mode: 'pass', category: 'Custom', secret: clean, hint: hint.trim(), guesses: [], phase: 'play' };
}
export function misses(state) {
    return state.guesses.filter((letter) => !state.secret.includes(letter)).length;
}
export function revealed(state) {
    return state.secret.split('').map((char) => {
        if (char === ' ')
            return ' ';
        return state.guesses.includes(char) || state.phase !== 'play' ? char : '_';
    });
}
export function guessLetter(state, letter) {
    const mark = letter.toUpperCase();
    if (state.phase !== 'play' || mark.length !== 1 || state.guesses.includes(mark))
        return state;
    const guesses = [...state.guesses, mark];
    const next = { ...state, guesses };
    const missCount = misses(next);
    const solved = next.secret.split('').every((char) => char === ' ' || guesses.includes(char));
    if (solved)
        return { ...next, phase: 'won' };
    if (missCount >= MAX_MISSES)
        return { ...next, phase: 'lost' };
    return next;
}
