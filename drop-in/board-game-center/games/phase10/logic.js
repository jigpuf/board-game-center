// Generated from board-game-center/games/phase10/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { shuffle } from '../../lib/random';
export const SUITS = ['red', 'yellow', 'blue', 'green'];
export const PHASES = [
    [{ kind: 'set', count: 3 }, { kind: 'set', count: 3 }],
    [{ kind: 'set', count: 3 }, { kind: 'run', count: 4 }],
    [{ kind: 'set', count: 4 }, { kind: 'run', count: 4 }],
    [{ kind: 'run', count: 7 }],
    [{ kind: 'run', count: 8 }],
    [{ kind: 'run', count: 9 }],
    [{ kind: 'set', count: 4 }, { kind: 'set', count: 4 }],
    [{ kind: 'color', count: 7 }],
    [{ kind: 'set', count: 5 }, { kind: 'set', count: 2 }],
    [{ kind: 'set', count: 5 }, { kind: 'set', count: 3 }],
];
const SUIT_ORDER = { red: 0, yellow: 1, green: 2, blue: 3 };
export function createDeck() {
    const cards = [];
    for (const suit of SUITS) {
        for (let value = 1; value <= 12; value++) {
            for (const copy of ['a', 'b']) {
                cards.push({ id: `${suit}-${value}-${copy}`, type: 'number', suit, value });
            }
        }
    }
    for (let index = 1; index <= 8; index++)
        cards.push({ id: `wild-${index}`, type: 'wild' });
    for (let index = 1; index <= 4; index++)
        cards.push({ id: `skip-${index}`, type: 'skip' });
    return cards;
}
export function cardLabel(card) {
    if (card.type === 'wild')
        return 'Wild';
    if (card.type === 'skip')
        return 'Skip';
    const suit = card.suit[0].toUpperCase() + card.suit.slice(1);
    return `${suit} ${card.value}`;
}
export function cardPoints(card) {
    if (card.type === 'skip')
        return 15;
    if (card.type === 'wild')
        return 25;
    return card.value >= 10 ? 10 : 5;
}
export function handPoints(cards) {
    return cards.reduce((total, card) => total + cardPoints(card), 0);
}
export function phaseTitle(index) {
    if (index >= PHASES.length)
        return 'All phases complete';
    return `Phase ${index + 1}`;
}
export function phaseDetail(index) {
    const parts = PHASES[index];
    if (!parts)
        return 'Finished';
    return parts
        .map((part) => {
        if (part.kind === 'set')
            return `set of ${part.count}`;
        if (part.kind === 'run')
            return `run of ${part.count}`;
        return `${part.count} of one color`;
    })
        .join(' + ');
}
export function sortHand(cards) {
    return [...cards].sort((a, b) => {
        const suit = (card) => (card.type === 'number' ? SUIT_ORDER[card.suit] : 4);
        const rank = (card) => (card.type === 'number' ? card.value : card.type === 'wild' ? 13 : 14);
        return suit(a) - suit(b) || rank(a) - rank(b) || a.id.localeCompare(b.id);
    });
}
export function collectCards(state) {
    const cards = [...state.draw, ...state.discard];
    for (const person of state.players) {
        cards.push(...person.hand);
        for (const group of person.groups)
            cards.push(...group.cards.map((placed) => placed.card));
    }
    return cards;
}
function clone(state) {
    return structuredClone(state);
}
function current(state) {
    return state.players[state.current];
}
export function createPhase10(names, rng = Math.random) {
    if (names.length < 2 || names.length > 4)
        throw new Error('Phase 10 is played with 2 to 4 players.');
    const deck = shuffle(createDeck(), rng);
    const players = names.map((name, id) => ({
        id,
        name,
        hand: [],
        phase: 0,
        laidThisHand: false,
        groups: [],
        score: 0,
        skipped: false,
    }));
    for (let round = 0; round < 10; round++) {
        for (const person of players)
            person.hand.push(deck.pop());
    }
    return {
        players,
        draw: deck,
        discard: [deck.pop()],
        current: 0,
        starter: 0,
        stage: 'draw',
        match: 'play',
        hand: 1,
        wentOut: null,
        winners: null,
        summary: null,
        notice: `${players[0].name} draws first.`,
        log: [`Hand 1. ${players[0].name} starts.`],
        seq: 1,
        serial: 1,
    };
}
export function topDiscard(state) {
    return state.discard.at(-1) ?? null;
}
export function canDrawFromDeck(state) {
    return state.match === 'play' && state.stage === 'draw' && (state.draw.length > 0 || state.discard.length > 1);
}
export function canDrawFromDiscard(state) {
    if (state.match !== 'play' || state.stage !== 'draw')
        return false;
    const top = topDiscard(state);
    return !!top && top.type !== 'skip';
}
export function isDrawStuck(state) {
    return state.match === 'play' && state.stage === 'draw' && !canDrawFromDeck(state) && !canDrawFromDiscard(state);
}
function recycle(state, rng) {
    if (state.draw.length > 0 || state.discard.length <= 1)
        return;
    const top = state.discard.at(-1);
    state.draw = shuffle(state.discard.slice(0, -1), rng);
    state.discard = [top];
}
export function drawFromDeck(state, rng = Math.random) {
    if (!canDrawFromDeck(state))
        return state;
    const next = clone(state);
    recycle(next, rng);
    const card = next.draw.pop();
    if (!card)
        return state;
    current(next).hand.push(card);
    next.stage = 'play';
    next.notice = `${current(next).name} draws from the deck.`;
    return next;
}
export function drawFromDiscard(state) {
    if (!canDrawFromDiscard(state))
        return state;
    const next = clone(state);
    const card = next.discard.pop();
    if (!card)
        return state;
    current(next).hand.push(card);
    next.stage = 'play';
    next.notice = `${current(next).name} takes ${cardLabel(card)}.`;
    return next;
}
function takeFromHand(hand, cardId) {
    const index = hand.findIndex((card) => card.id === cardId);
    if (index < 0)
        return null;
    return hand.splice(index, 1)[0] ?? null;
}
function advance(state) {
    const count = state.players.length;
    let index = state.current;
    for (let step = 0; step < count; step++) {
        index = (index + 1) % count;
        const person = state.players[index];
        if (person.skipped) {
            person.skipped = false;
            continue;
        }
        return index;
    }
    return state.current;
}
function endHand(state, wentOut) {
    const next = clone(state);
    const rows = next.players.map((person) => {
        const added = handPoints(person.hand);
        const phaseBefore = person.phase;
        person.score += added;
        if (person.laidThisHand && person.phase < PHASES.length)
            person.phase += 1;
        return {
            playerId: person.id,
            name: person.name,
            added,
            phaseBefore,
            phaseAfter: person.phase,
            advanced: person.phase !== phaseBefore,
        };
    });
    next.summary = { wentOutId: wentOut, rows };
    next.wentOut = wentOut;
    const finishers = next.players.filter((person) => person.phase >= PHASES.length);
    if (finishers.length > 0) {
        const best = Math.min(...finishers.map((person) => person.score));
        const winners = finishers.filter((person) => person.score === best);
        next.winners = winners.map((person) => person.id);
        next.match = 'gameEnd';
        next.notice =
            winners.length === 1
                ? `${winners[0].name} completes Phase 10 and wins with ${best} points.`
                : `Shared win on ${best} points: ${winners.map((person) => person.name).join(' and ')}.`;
    }
    else {
        next.match = 'handEnd';
        next.notice =
            wentOut === null
                ? 'No cards left to draw. The hand ends.'
                : `${next.players.find((person) => person.id === wentOut)?.name ?? 'A player'} goes out.`;
    }
    next.log = [...next.log, next.notice].slice(-24);
    return next;
}
function wentOut(state) {
    if (current(state).hand.length === 0)
        return endHand(state, current(state).id);
    return state;
}
export function endExhaustedHand(state) {
    if (!isDrawStuck(state))
        return state;
    return endHand(state, null);
}
function buildSet(cards, declared) {
    const numbers = cards.filter((card) => card.type === 'number');
    let value = declared;
    if (numbers.length === 0) {
        if (value === undefined || value < 1 || value > 12)
            return 'Choose the number this wild set represents.';
    }
    else {
        value = numbers[0].value;
        if (numbers.some((card) => card.value !== value))
            return 'A set must be one number, plus wilds.';
    }
    return {
        kind: 'set',
        setValue: value,
        cards: cards.map((card) => card.type === 'number'
            ? { card, asSuit: card.suit, asValue: card.value }
            : { card, asValue: value }),
    };
}
function buildRun(cards) {
    const numbers = cards.filter((card) => card.type === 'number');
    const suits = [...new Set(numbers.map((card) => card.suit))];
    if (suits.length > 1)
        return 'A run has to be a single color.';
    const choices = suits.length === 1 ? [suits[0]] : [...SUITS];
    for (const suit of choices) {
        for (let start = 1; start <= 13 - cards.length; start++) {
            const placed = [];
            let fits = true;
            for (let index = 0; index < cards.length; index++) {
                const card = cards[index];
                const expected = start + index;
                if (card.type === 'wild')
                    placed.push({ card, asSuit: suit, asValue: expected });
                else if (card.type === 'number' && card.suit === suit && card.value === expected) {
                    placed.push({ card, asSuit: suit, asValue: expected });
                }
                else {
                    fits = false;
                    break;
                }
            }
            if (fits)
                return { kind: 'run', runSuit: suit, cards: placed };
        }
    }
    return 'Those cards are not a same-color run in that order.';
}
function buildColor(cards, declared) {
    const numbers = cards.filter((card) => card.type === 'number');
    const suits = [...new Set(numbers.map((card) => card.suit))];
    if (suits.length > 1)
        return 'Those cards are not all one color.';
    const suit = suits[0] ?? declared;
    if (!suit)
        return 'Choose the color for these wilds.';
    return {
        kind: 'color',
        colorSuit: suit,
        cards: cards.map((card) => card.type === 'number' ? { card, asSuit: card.suit, asValue: card.value } : { card, asSuit: suit }),
    };
}
function buildGroup(requirement, cards, slot) {
    if (cards.some((card) => card.type === 'skip'))
        return 'Skip cards cannot be played in a phase.';
    if (cards.length < requirement.count)
        return `This part needs at least ${requirement.count} cards.`;
    if (requirement.kind === 'set')
        return buildSet(cards, slot.declaredValue);
    if (requirement.kind === 'run')
        return buildRun(cards);
    return buildColor(cards, slot.declaredSuit);
}
export function explainLay(state, slots) {
    if (state.match !== 'play' || state.stage !== 'play')
        return 'Draw a card before laying a phase.';
    const person = current(state);
    if (person.laidThisHand)
        return 'You already laid a phase this hand.';
    const requirements = PHASES[person.phase];
    if (!requirements || slots.length !== requirements.length)
        return 'Fill every part of the phase.';
    const inHand = new Set(person.hand.map((card) => card.id));
    const used = new Set();
    for (const slot of slots) {
        for (const id of slot.cardIds) {
            if (!inHand.has(id))
                return 'Use only cards from your hand.';
            if (used.has(id))
                return 'Each card can only be used once.';
            used.add(id);
        }
    }
    for (let index = 0; index < requirements.length; index++) {
        const slot = slots[index];
        const cards = slot.cardIds.map((id) => person.hand.find((card) => card.id === id));
        const draft = buildGroup(requirements[index], cards, slot);
        if (typeof draft === 'string')
            return draft;
    }
    return null;
}
export function layPhase(state, slots) {
    if (explainLay(state, slots))
        return state;
    const next = clone(state);
    const person = current(next);
    const requirements = PHASES[person.phase];
    const used = new Set();
    const groups = [];
    for (let index = 0; index < requirements.length; index++) {
        const slot = slots[index];
        const cards = slot.cardIds.map((id) => person.hand.find((card) => card.id === id));
        const draft = buildGroup(requirements[index], cards, slot);
        if (typeof draft === 'string')
            return state;
        groups.push({ ...draft, id: `g${next.seq}` });
        next.seq += 1;
        for (const id of slot.cardIds)
            used.add(id);
    }
    person.hand = person.hand.filter((card) => !used.has(card.id));
    person.groups = groups;
    person.laidThisHand = true;
    next.notice = `${person.name} lays down ${phaseTitle(person.phase)}.`;
    next.log = [...next.log, next.notice].slice(-24);
    return wentOut(next);
}
function findGroup(state, groupId) {
    for (const person of state.players) {
        const group = person.groups.find((item) => item.id === groupId);
        if (group)
            return group;
    }
    return null;
}
function fitsRun(card, suit, value) {
    if (card.type === 'wild')
        return true;
    return card.type === 'number' && card.suit === suit && card.value === value;
}
function runEnds(group, card) {
    if (group.kind !== 'run' || !group.runSuit)
        return [];
    const low = group.cards[0]?.asValue;
    const high = group.cards.at(-1)?.asValue;
    if (low === undefined || high === undefined)
        return [];
    const ends = [];
    if (low > 1 && fitsRun(card, group.runSuit, low - 1))
        ends.push('low');
    if (high < 12 && fitsRun(card, group.runSuit, high + 1))
        ends.push('high');
    return ends;
}
function canAdd(group, card) {
    if (card.type === 'skip')
        return false;
    if (group.kind === 'set') {
        return card.type === 'wild' || (card.type === 'number' && card.value === group.setValue);
    }
    if (group.kind === 'color') {
        return card.type === 'wild' || (card.type === 'number' && card.suit === group.colorSuit);
    }
    return runEnds(group, card).length > 0;
}
function replaceableWilds(group, card) {
    if (card.type !== 'number')
        return [];
    return group.cards
        .filter((placed) => {
        if (placed.card.type !== 'wild')
            return false;
        if (group.kind === 'set')
            return card.value === (placed.asValue ?? group.setValue);
        if (group.kind === 'color')
            return card.suit === (placed.asSuit ?? group.colorSuit);
        return card.suit === placed.asSuit && card.value === placed.asValue;
    })
        .map((placed) => placed.card.id);
}
export function hitChoices(state, cardId) {
    if (state.match !== 'play' || state.stage !== 'play' || !current(state).laidThisHand)
        return [];
    const card = current(state).hand.find((item) => item.id === cardId);
    if (!card || card.type === 'skip')
        return [];
    const choices = [];
    for (const person of state.players) {
        for (const group of person.groups) {
            const ends = group.kind === 'run' ? runEnds(group, card) : [];
            const add = canAdd(group, card);
            const wilds = replaceableWilds(group, card);
            if (add || wilds.length > 0) {
                choices.push({ groupId: group.id, canAdd: add, runEnds: ends, replaceWildIds: wilds });
            }
        }
    }
    return choices;
}
export function playHit(state, cardId, groupId, end) {
    const choice = hitChoices(state, cardId).find((item) => item.groupId === groupId);
    if (!choice?.canAdd)
        return state;
    const next = clone(state);
    const card = takeFromHand(current(next).hand, cardId);
    const group = card ? findGroup(next, groupId) : null;
    if (!card || !group)
        return state;
    if (group.kind === 'run') {
        const chosen = end && choice.runEnds.includes(end) ? end : choice.runEnds.length === 1 ? choice.runEnds[0] : null;
        if (!chosen || !group.runSuit)
            return state;
        const value = chosen === 'low' ? group.cards[0].asValue - 1 : group.cards.at(-1).asValue + 1;
        const placed = { card, asSuit: group.runSuit, asValue: value };
        if (chosen === 'low')
            group.cards.unshift(placed);
        else
            group.cards.push(placed);
    }
    else if (group.kind === 'set') {
        group.cards.push({
            card,
            asValue: group.setValue,
            asSuit: card.type === 'number' ? card.suit : undefined,
        });
    }
    else {
        group.cards.push({
            card,
            asSuit: group.colorSuit,
            asValue: card.type === 'number' ? card.value : undefined,
        });
    }
    next.notice = `${current(next).name} hits with ${cardLabel(card)}.`;
    next.log = [...next.log, next.notice].slice(-24);
    return wentOut(next);
}
export function replaceWildCard(state, cardId, groupId, wildId) {
    const choice = hitChoices(state, cardId).find((item) => item.groupId === groupId);
    if (!choice?.replaceWildIds.includes(wildId))
        return state;
    const next = clone(state);
    const card = takeFromHand(current(next).hand, cardId);
    const group = card ? findGroup(next, groupId) : null;
    if (!card || card.type !== 'number' || !group)
        return state;
    const index = group.cards.findIndex((placed) => placed.card.id === wildId);
    if (index < 0)
        return state;
    const wild = group.cards[index].card;
    group.cards[index] = { card, asSuit: card.suit, asValue: card.value };
    current(next).hand.push(wild);
    next.notice = `${current(next).name} swaps ${cardLabel(card)} for a wild.`;
    next.log = [...next.log, next.notice].slice(-24);
    return next;
}
export function discardCard(state, cardId) {
    if (state.match !== 'play' || state.stage !== 'play')
        return state;
    const next = clone(state);
    const card = takeFromHand(current(next).hand, cardId);
    if (!card)
        return state;
    next.discard.push(card);
    if (current(next).hand.length === 0)
        return endHand(next, current(next).id);
    if (card.type === 'skip') {
        const skipped = next.players[(next.current + 1) % next.players.length];
        skipped.skipped = true;
        next.notice = `${current(next).name} plays Skip. ${skipped.name} loses a turn.`;
    }
    else {
        next.notice = `${current(next).name} discards ${cardLabel(card)}.`;
    }
    next.current = advance(next);
    next.stage = 'draw';
    next.serial += 1;
    next.log = [...next.log, next.notice].slice(-24);
    return next;
}
export function dealNextHand(state, rng = Math.random) {
    if (state.match !== 'handEnd')
        return state;
    const cards = collectCards(state);
    if (cards.length !== 108)
        throw new Error(`Expected 108 cards, found ${cards.length}.`);
    const pile = shuffle(cards, rng);
    const next = clone(state);
    for (const person of next.players) {
        person.hand = [];
        person.groups = [];
        person.laidThisHand = false;
        person.skipped = false;
    }
    for (let round = 0; round < 10; round++) {
        for (const person of next.players)
            person.hand.push(pile.pop());
    }
    const starter = (state.starter + 1) % next.players.length;
    next.discard = [pile.pop()];
    next.draw = pile;
    next.current = starter;
    next.starter = starter;
    next.stage = 'draw';
    next.match = 'play';
    next.hand += 1;
    next.wentOut = null;
    next.summary = null;
    next.winners = null;
    next.notice = `Hand ${next.hand}. ${next.players[starter].name} draws first.`;
    next.serial += 1;
    next.log = [...next.log, next.notice].slice(-24);
    return next;
}
