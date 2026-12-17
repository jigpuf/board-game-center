// Generated from board-game-center/games/wordle/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { ANSWERS } from './answers';
export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;
let guessSet = null;
export function installGuesses(text) {
    const next = new Set();
    for (let i = 0; i < text.length; i += WORD_LENGTH)
        next.add(text.slice(i, i + WORD_LENGTH));
    guessSet = next;
}
export function guessesReady() {
    return guessSet !== null;
}
export async function loadGuesses() {
    if (guessSet)
        return;
    const mod = await import('./guesses');
    installGuesses(mod.GUESS_TEXT);
}
export function isGuess(word) {
    return guessSet?.has(word) ?? false;
}
export function scoreGuess(guess, answer) {
    const result = Array(WORD_LENGTH).fill('gray');
    const remain = {};
    for (let i = 0; i < WORD_LENGTH; i += 1) {
        if (guess[i] === answer[i])
            result[i] = 'green';
        else
            remain[answer[i]] = (remain[answer[i]] ?? 0) + 1;
    }
    for (let i = 0; i < WORD_LENGTH; i += 1) {
        if (result[i] !== 'gray')
            continue;
        const letter = guess[i];
        if ((remain[letter] ?? 0) > 0) {
            result[i] = 'yellow';
            remain[letter] = (remain[letter] ?? 0) - 1;
        }
    }
    return result;
}
export function dateKey(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}
export function dailyIndex(key) {
    let hash = 0;
    for (let i = 0; i < key.length; i += 1)
        hash = (hash * 33 + key.charCodeAt(i)) >>> 0;
    return hash % ANSWERS.length;
}
export function dailyAnswer(date = new Date()) {
    return ANSWERS[dailyIndex(dateKey(date))];
}
export function createWordle(mode, answer, hard = false) {
    return { mode, answer: answer.toUpperCase(), rows: [], draft: '', hard, phase: 'play', note: '' };
}
function hardViolation(state, guess) {
    if (!state.hard || state.rows.length === 0)
        return '';
    const greens = Array(WORD_LENGTH).fill('');
    const yellows = new Set();
    for (const row of state.rows) {
        row.marks.forEach((mark, index) => {
            if (mark === 'green')
                greens[index] = row.guess[index];
            if (mark === 'yellow')
                yellows.add(row.guess[index]);
        });
    }
    for (let i = 0; i < WORD_LENGTH; i += 1) {
        if (greens[i] && guess[i] !== greens[i])
            return `${greens[i]} stays in place`;
    }
    for (const letter of yellows) {
        if (!guess.includes(letter))
            return `Use ${letter}`;
    }
    return '';
}
export function typeLetter(state, letter) {
    if (state.phase !== 'play')
        return state;
    const mark = letter.toUpperCase();
    if (!/^[A-Z]$/.test(mark) || state.draft.length >= WORD_LENGTH)
        return state;
    return { ...state, draft: state.draft + mark, note: '' };
}
export function backspace(state) {
    if (state.phase !== 'play')
        return state;
    return { ...state, draft: state.draft.slice(0, -1), note: '' };
}
export function submitGuess(state) {
    if (state.phase !== 'play')
        return state;
    if (state.draft.length < WORD_LENGTH)
        return { ...state, note: 'Not enough letters' };
    if (!isGuess(state.draft) && state.draft !== state.answer)
        return { ...state, note: 'Not in the word list' };
    const hard = hardViolation(state, state.draft);
    if (hard)
        return { ...state, note: hard };
    const marks = scoreGuess(state.draft, state.answer);
    const rows = [...state.rows, { guess: state.draft, marks }];
    const won = marks.every((mark) => mark === 'green');
    const lost = !won && rows.length >= MAX_GUESSES;
    return { ...state, rows, draft: '', note: '', phase: won ? 'won' : lost ? 'lost' : 'play' };
}
export function keyboardMarks(state) {
    const rank = { gray: 1, yellow: 2, green: 3 };
    const best = {};
    for (const row of state.rows) {
        row.guess.split('').forEach((letter, index) => {
            const mark = row.marks[index];
            if (!best[letter] || rank[mark] > rank[best[letter]])
                best[letter] = mark;
        });
    }
    return best;
}
