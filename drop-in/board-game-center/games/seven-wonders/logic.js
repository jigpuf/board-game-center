// Generated from board-game-center/games/seven-wonders/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { shuffle } from '../../lib/random';
import { GUILDS, deckFor } from './cards';
import { WONDERS } from './wonders';
const RAW = ['wood', 'stone', 'ore', 'clay'];
const GOODS = ['glass', 'loom', 'paper'];
export function createSeven(names, humans, rng = Math.random) {
    if (names.length < 3 || names.length > 7)
        throw new Error('7 Wonders seats 3 to 7 players.');
    const boards = shuffle([...WONDERS], rng);
    const seats = names.map((name, index) => seat(name, humans[index] !== false, boards[index], rng() < 0.5 ? 'A' : 'B'));
    const state = {
        seats,
        age: 1,
        hands: [],
        discard: [],
        choices: [],
        chooser: 0,
        phase: 'draft',
        pickLeft: [],
        pendingDiscard: [],
        resume: 'draft',
        log: ['Age I is dealt.'],
        serial: 1,
        viewer: 0,
    };
    dealAge(state, rng);
    return fillMachines(state, rng);
}
export function choose(state, choice, rng = Math.random) {
    const placed = placeChoice(state, choice, rng);
    if (placed.ok === false)
        return placed;
    return { ok: true, state: fillMachines(placed.state, rng) };
}
export function buildFromDiscard(state, cardId) {
    if (state.phase !== 'discard-build')
        return { ok: false, reason: 'Nobody is building from the discard.' };
    const next = clone(state);
    const player = next.pendingDiscard[0];
    if (player === undefined)
        return { ok: false, reason: 'Nobody is waiting.' };
    if (cardId) {
        const index = next.discard.findIndex((card) => card.id === cardId);
        if (index < 0)
            return { ok: false, reason: 'That card is not in the discard.' };
        const card = next.discard.splice(index, 1)[0];
        gainCard(next, player, card);
        next.log = [...next.log, `${next.seats[player].name} builds ${card.name} from the discard.`].slice(-12);
    }
    next.pendingDiscard.shift();
    if (next.pendingDiscard.length === 0 && next.resume === 'end-age')
        return { ok: true, state: fillMachines(endAge(next, Math.random), Math.random) };
    if (next.pendingDiscard.length === 0)
        next.phase = 'draft';
    next.viewer = next.pendingDiscard[0] ?? next.chooser;
    next.serial += 1;
    return { ok: true, state: fillMachines(next, Math.random) };
}
export function canBuild(state, player, card) {
    const seat = state.seats[player];
    if (seat.built.some((built) => built.to && built.to === card.from))
        return { ok: true, payment: { coins: 0, left: [], right: [] } };
    if (seat.freeBuild && !seat.freeUsed)
        return { ok: true, payment: { coins: 0, left: [], right: [] } };
    return canPay(state, player, card.cost, card.coins);
}
export function canPay(state, player, cost, coins) {
    const seat = state.seats[player];
    if (seat.coins < coins)
        return { ok: false, reason: 'You do not have enough coins.' };
    const payment = cheapestTrade(state, player, cost);
    if (!payment)
        return { ok: false, reason: 'You cannot gather those resources.' };
    if (seat.coins < coins + payment.coins)
        return { ok: false, reason: 'The trade costs more coins than you have.' };
    return { ok: true, payment: { coins: coins + payment.coins, left: payment.left, right: payment.right } };
}
export function scoreOf(state, player) {
    const seat = state.seats[player];
    const civilian = seat.built.filter((card) => card.kind === 'civil').reduce((sum, card) => sum + card.vp, 0) + wonderPoints(seat);
    const commercial = commercialPoints(state, player);
    const guilds = guildPoints(state, player, false);
    const science = sciencePoints(state, player);
    const coins = Math.floor(seat.coins / 3);
    const military = seat.military;
    const total = military + coins + civilian + commercial + guilds + science;
    return { military, coins, wonder: wonderPoints(seat), civilian: civilian - wonderPoints(seat), commercial, guilds, science, total, treasury: seat.coins };
}
export function sciencePoints(state, player) {
    const seat = state.seats[player];
    const counts = { compass: 0, gear: 0, tablet: 0 };
    for (const card of seat.built)
        if (card.science)
            counts[card.science] += 1;
    let wilds = seat.scienceWilds;
    if (seat.copyGuild) {
        const copied = bestGuild(state, player);
        if (copied === 'science')
            wilds += 1;
    }
    return bestScience([counts.compass, counts.gear, counts.tablet], wilds);
}
export function bestScience(counts, wilds) {
    let best = 0;
    for (let compass = 0; compass <= wilds; compass += 1) {
        for (let gear = 0; gear <= wilds - compass; gear += 1) {
            const tablet = wilds - compass - gear;
            const values = [counts[0] + compass, counts[1] + gear, counts[2] + tablet];
            const sets = Math.min(...values);
            const score = values.reduce((sum, value) => sum + value * value, 0) + sets * 7;
            if (score > best)
                best = score;
        }
    }
    return best;
}
export function statusText(state) {
    if (state.phase === 'over')
        return 'The age is scored';
    if (state.phase === 'discard-build')
        return `${state.seats[state.pendingDiscard[0] ?? 0].name} may build from the discard`;
    if (state.phase === 'seventh')
        return `${state.seats[state.chooser].name} may play the last card`;
    return `Age ${state.age} · ${state.seats[state.chooser].name} chooses`;
}
function seat(name, human, wonder, side) {
    return {
        name: name.trim() || 'Player',
        human,
        wonder,
        side,
        built: [],
        stages: 0,
        coins: 3,
        shields: 0,
        military: 0,
        defeats: 0,
        east: false,
        west: false,
        market: false,
        bothRaw: false,
        rawChoice: false,
        goodsChoice: false,
        freeBuild: false,
        freeUsed: false,
        fromDiscard: 0,
        playSeventh: false,
        seventhUsed: false,
        copyGuild: false,
        scienceWilds: 0,
    };
}
function dealAge(state, rng) {
    let cards = shuffle(deckFor(state.age, state.seats.length).map((card) => ({ ...card })), rng);
    if (state.age === 3) {
        const guilds = shuffle(GUILDS, rng).slice(0, state.seats.length + 2).map((card) => ({ ...card }));
        cards = shuffle([...cards, ...guilds], rng);
    }
    state.hands = state.seats.map(() => []);
    cards.forEach((card, index) => state.hands[index % state.seats.length].push(card));
    state.choices = state.seats.map(() => null);
    state.chooser = 0;
    state.seats.forEach((item) => {
        item.freeUsed = false;
        item.seventhUsed = false;
    });
    state.viewer = 0;
    state.serial += 1;
}
function resolveChoices(state, rng) {
    const spent = [];
    state.seats.forEach((seat, index) => {
        const choice = state.choices[index];
        const hand = state.hands[index];
        const cardIndex = hand.findIndex((card) => card.id === choice.cardId);
        const card = hand.splice(cardIndex, 1)[0];
        if (choice.action === 'build') {
            payAndBuild(state, index, card);
        }
        else if (choice.action === 'wonder') {
            const stage = nextStage(seat);
            if (stage && canPay(state, index, stage.cost, 0).ok) {
                const payment = canPay(state, index, stage.cost, 0);
                if (payment.ok)
                    spend(state, index, payment.payment);
                seat.stages += 1;
                applyEffect(state, index, stage.effect);
            }
            else {
                seat.coins += 3;
                state.discard.push(card);
            }
        }
        else {
            seat.coins += 3;
            state.discard.push(card);
        }
        spent.push(card);
    });
    const left = state.hands.some((hand) => hand.length > 1);
    if (left) {
        state.hands = pass(state.hands, state.age);
        state.choices = state.seats.map(() => null);
        state.chooser = 0;
        state.log = [...state.log, `Age ${state.age} hands pass ${state.age === 2 ? 'right' : 'left'}.`].slice(-12);
        state.viewer = 0;
        state.serial += 1;
        return state;
    }
    const last = state.hands.map((hand) => hand[0]).filter(Boolean);
    state.hands = state.seats.map(() => []);
    const babylon = state.seats.findIndex((item) => item.playSeventh && !item.seventhUsed && last.length > 0);
    if (babylon >= 0) {
        state.phase = 'seventh';
        state.hands[babylon] = last.splice(babylon, 1);
        state.discard.push(...last.filter(Boolean));
        state.choices = state.seats.map(() => null);
        state.chooser = babylon;
        state.viewer = babylon;
        state.seats[babylon].seventhUsed = true;
        state.serial += 1;
        return state;
    }
    state.discard.push(...last);
    return endAge(state, rng);
}
function endAge(state, rng) {
    conflicts(state);
    const prize = state.age === 1 ? 1 : state.age === 2 ? 3 : 5;
    state.log = [...state.log, `Age ${state.age} conflicts are worth ${prize}.`].slice(-12);
    if (state.age === 3) {
        state.phase = 'over';
        state.serial += 1;
        return state;
    }
    state.age = (state.age + 1);
    state.phase = 'draft';
    dealAge(state, rng);
    state.log = [...state.log, `Age ${state.age} is dealt.`].slice(-12);
    return state;
}
export function conflicts(state) {
    const count = state.seats.length;
    for (let index = 0; index < count; index += 1) {
        fight(state, index, (index + count - 1) % count);
        fight(state, index, (index + 1) % count);
    }
    return state;
}
function fight(state, player, neighbor) {
    const prize = state.age === 1 ? 1 : state.age === 2 ? 3 : 5;
    const mine = state.seats[player].shields;
    const theirs = state.seats[neighbor].shields;
    if (mine > theirs)
        state.seats[player].military += prize;
    else if (mine < theirs) {
        state.seats[player].military -= 1;
        state.seats[player].defeats += 1;
    }
}
function payAndBuild(state, player, card) {
    const seat = state.seats[player];
    const chained = seat.built.some((built) => built.to && built.to === card.from);
    const free = seat.freeBuild && !seat.freeUsed && !chained;
    if (!chained && !free) {
        const payment = canPay(state, player, card.cost, card.coins);
        if (payment.ok)
            spend(state, player, payment.payment);
    }
    if (free && !chained)
        seat.freeUsed = true;
    gainCard(state, player, card);
}
function spend(state, player, payment) {
    const count = state.seats.length;
    const left = (player + count - 1) % count;
    const right = (player + 1) % count;
    state.seats[player].coins -= payment.coins;
    const priceLeft = rawPrice(state.seats[player], 'left');
    const priceRight = rawPrice(state.seats[player], 'right');
    let paidLeft = 0;
    let paidRight = 0;
    for (const resource of payment.left)
        paidLeft += GOODS.includes(resource) ? goodsPrice(state.seats[player]) : priceLeft;
    for (const resource of payment.right)
        paidRight += GOODS.includes(resource) ? goodsPrice(state.seats[player]) : priceRight;
    state.seats[left].coins += paidLeft;
    state.seats[right].coins += paidRight;
}
function gainCard(state, player, card) {
    const seat = state.seats[player];
    seat.built.push(card);
    seat.shields += card.shields;
    seat.coins += card.purse;
    if (card.post === 'east')
        seat.east = true;
    if (card.post === 'west')
        seat.west = true;
    if (card.post === 'market')
        seat.market = true;
    if (card.gold === 'vineyard')
        seat.coins += browns(state, player) + browns(state, leftOf(state, player)) + browns(state, rightOf(state, player));
    if (card.gold === 'bazar')
        seat.coins += 2 * (grays(state, player) + grays(state, leftOf(state, player)) + grays(state, rightOf(state, player)));
}
function applyEffect(state, player, effect) {
    const seat = state.seats[player];
    if (effect === 'vp3' || effect === 'vp5' || effect === 'vp7')
        return;
    if (effect === 'coins9')
        seat.coins += 9;
    if (effect === 'coins4vp2' || effect === 'coins4vp3' || effect === 'coins4vp5')
        seat.coins += 4;
    if (effect === 'shield')
        seat.shields += 1;
    if (effect === 'shield-vp')
        seat.shields += 1;
    if (effect === 'science')
        seat.scienceWilds += 1;
    if (effect === 'raw-choice')
        seat.rawChoice = true;
    if (effect === 'goods-choice')
        seat.goodsChoice = true;
    if (effect === 'both-raw-posts')
        seat.bothRaw = true;
    if (effect === 'free-build')
        seat.freeBuild = true;
    if (effect === 'from-discard') {
        seat.fromDiscard += 1;
        state.pendingDiscard.push(player);
        state.phase = 'discard-build';
        state.viewer = player;
    }
    if (effect === 'play-seventh')
        seat.playSeventh = true;
    if (effect === 'copy-guild')
        seat.copyGuild = true;
}
function cheapestTrade(state, player, cost) {
    const own = producers(state.seats[player]);
    const left = producers(state.seats[leftOf(state, player)]);
    const right = producers(state.seats[rightOf(state, player)]);
    const need = assign(own, [...cost]);
    if (need.length === 0)
        return { coins: 0, left: [], right: [] };
    let best = null;
    const options = splitBuys(need, left, right);
    for (const option of options) {
        const coins = priceOf(state.seats[player], option.left, option.right);
        if (!best || coins < best.coins)
            best = { coins, left: option.left, right: option.right };
    }
    return best;
}
function splitBuys(need, left, right) {
    const found = [];
    const walk = (index, leftUsed, rightUsed, boughtLeft, boughtRight) => {
        if (index >= need.length) {
            found.push({ left: boughtLeft, right: boughtRight });
            return;
        }
        const resource = need[index];
        if (coverOne(left, leftUsed, resource))
            walk(index + 1, [...leftUsed, take(left, leftUsed, resource)], rightUsed, [...boughtLeft, resource], boughtRight);
        if (coverOne(right, rightUsed, resource))
            walk(index + 1, leftUsed, [...rightUsed, take(right, rightUsed, resource)], boughtLeft, [...boughtRight, resource]);
    };
    walk(0, [], [], [], []);
    return found;
}
function priceOf(seat, left, right) {
    const unit = (resource, side) => (GOODS.includes(resource) ? goodsPrice(seat) : rawPrice(seat, side));
    return left.reduce((sum, resource) => sum + unit(resource, 'left'), 0) + right.reduce((sum, resource) => sum + unit(resource, 'right'), 0);
}
function rawPrice(seat, side) {
    if (seat.bothRaw)
        return 1;
    if (side === 'left' && seat.west)
        return 1;
    if (side === 'right' && seat.east)
        return 1;
    return 2;
}
function goodsPrice(seat) {
    return seat.market ? 1 : 2;
}
function producers(seat) {
    const list = [{ options: [seat.wonder.resource] }];
    for (const card of seat.built) {
        for (const resource of card.give)
            list.push({ options: [resource] });
        if (card.either.length > 0)
            list.push({ options: [...card.either] });
    }
    if (seat.rawChoice)
        list.push({ options: [...RAW] });
    if (seat.goodsChoice)
        list.push({ options: [...GOODS] });
    return list;
}
function assign(pool, need) {
    const used = [];
    const left = [];
    for (const resource of need) {
        const found = take(pool, used, resource);
        if (found)
            used.push(found);
        else
            left.push(resource);
    }
    return left;
}
function coverOne(pool, used, resource) {
    return Boolean(take(pool, used, resource));
}
function take(pool, used, resource) {
    return pool.find((item) => !used.includes(item) && item.options.includes(resource)) ?? null;
}
function nextStage(seat) {
    return sideOf(seat).stages[seat.stages] ?? null;
}
function sideOf(seat) {
    return seat.wonder.sides.find((item) => item.side === seat.side) ?? seat.wonder.sides[0];
}
function wonderPoints(seat) {
    return sideOf(seat).stages.slice(0, seat.stages).reduce((sum, stage) => sum + effectVp(stage.effect), 0);
}
function effectVp(effect) {
    if (effect === 'vp3')
        return 3;
    if (effect === 'vp5')
        return 5;
    if (effect === 'vp7' || effect === 'shield-vp')
        return 7;
    if (effect === 'coins4vp2')
        return 2;
    if (effect === 'coins4vp3')
        return 3;
    if (effect === 'coins4vp5')
        return 5;
    return 0;
}
function commercialPoints(state, player) {
    let points = 0;
    for (const card of state.seats[player].built) {
        if (card.gold === 'haven')
            points += browns(state, player);
        if (card.gold === 'light')
            points += yellows(state, player);
        if (card.gold === 'chamber')
            points += 2 * grays(state, player);
        if (card.gold === 'arena')
            points += state.seats[player].stages;
    }
    return points;
}
function guildPoints(state, player, skipCopy) {
    const seat = state.seats[player];
    let points = 0;
    for (const card of seat.built)
        if (card.guild)
            points += guildValue(state, player, card.guild);
    if (!skipCopy && seat.copyGuild) {
        const copied = bestGuild(state, player);
        if (copied && copied !== 'science')
            points += guildValue(state, player, copied);
    }
    return points;
}
function bestGuild(state, player) {
    const neighbors = [leftOf(state, player), rightOf(state, player)];
    let best = null;
    let score = 0;
    for (const neighbor of neighbors) {
        for (const card of state.seats[neighbor].built) {
            if (!card.guild)
                continue;
            const value = card.guild === 'science' ? 0 : guildValue(state, player, card.guild);
            if (!best || value > score) {
                best = card.guild;
                score = value;
            }
        }
    }
    return best;
}
function guildValue(state, player, guild) {
    const left = leftOf(state, player);
    const right = rightOf(state, player);
    const count = (index, kind) => state.seats[index].built.filter((card) => card.kind === kind).length;
    if (guild === 'workers')
        return count(left, 'raw') + count(right, 'raw');
    if (guild === 'crafts')
        return 2 * (count(left, 'goods') + count(right, 'goods'));
    if (guild === 'traders')
        return count(left, 'trade') + count(right, 'trade');
    if (guild === 'thinkers')
        return count(left, 'science') + count(right, 'science');
    if (guild === 'spies')
        return count(left, 'war') + count(right, 'war');
    if (guild === 'strategy')
        return state.seats[left].defeats + state.seats[right].defeats;
    if (guild === 'ships')
        return count(player, 'raw') + count(player, 'goods') + count(player, 'guild');
    if (guild === 'magistrates')
        return count(left, 'civil') + count(right, 'civil');
    if (guild === 'builders')
        return state.seats[player].stages + state.seats[left].stages + state.seats[right].stages;
    return 0;
}
function browns(state, player) {
    return state.seats[player].built.filter((card) => card.kind === 'raw').length;
}
function grays(state, player) {
    return state.seats[player].built.filter((card) => card.kind === 'goods').length;
}
function yellows(state, player) {
    return state.seats[player].built.filter((card) => card.kind === 'trade').length;
}
function leftOf(state, player) {
    return (player + state.seats.length - 1) % state.seats.length;
}
function rightOf(state, player) {
    return (player + 1) % state.seats.length;
}
function pass(hands, age) {
    const direction = age === 2 ? -1 : 1;
    const next = hands.map(() => []);
    hands.forEach((hand, index) => {
        next[(index + direction + hands.length) % hands.length] = hand;
    });
    return next;
}
export function autoChoice(state, player) {
    const hand = state.hands[player] ?? [];
    const build = hand.find((card) => canBuild(state, player, card).ok);
    if (build)
        return { cardId: build.id, action: 'build' };
    const stage = nextStage(state.seats[player]);
    if (stage && canPay(state, player, stage.cost, 0).ok)
        return { cardId: hand[0].id, action: 'wonder' };
    return { cardId: hand[0].id, action: 'discard' };
}
function placeChoice(state, choice, rng) {
    if (state.phase !== 'draft' && state.phase !== 'seventh')
        return { ok: false, reason: 'It is not time to choose a card.' };
    const hand = state.hands[state.chooser] ?? [];
    const card = hand.find((item) => item.id === choice.cardId);
    if (!card)
        return { ok: false, reason: 'That card is not in your hand.' };
    const affordable = canBuild(state, state.chooser, card);
    if (choice.action === 'build' && affordable.ok === false)
        return { ok: false, reason: affordable.reason };
    if (choice.action === 'wonder') {
        const stage = nextStage(state.seats[state.chooser]);
        if (!stage)
            return { ok: false, reason: 'That wonder is finished.' };
        const payment = canPay(state, state.chooser, stage.cost, 0);
        if (payment.ok === false)
            return { ok: false, reason: 'You cannot pay for the next wonder stage.' };
    }
    const next = clone(state);
    if (next.phase === 'seventh')
        return { ok: true, state: resolveSeventh(next, choice, rng) };
    next.choices[next.chooser] = choice;
    if (next.choices.every(Boolean))
        return { ok: true, state: resolveChoices(next, rng) };
    next.chooser = (next.chooser + 1) % next.seats.length;
    next.viewer = next.chooser;
    next.serial += 1;
    return { ok: true, state: next };
}
function resolveSeventh(state, choice, rng) {
    state.choices[state.chooser] = choice;
    const hand = state.hands[state.chooser];
    const card = hand.find((item) => item.id === choice.cardId);
    state.hands[state.chooser] = [];
    if (choice.action === 'build')
        payAndBuild(state, state.chooser, card);
    else if (choice.action === 'wonder') {
        const stage = nextStage(state.seats[state.chooser]);
        const payment = stage ? canPay(state, state.chooser, stage.cost, 0) : { ok: false, reason: '' };
        if (stage && payment.ok) {
            spend(state, state.chooser, payment.payment);
            state.seats[state.chooser].stages += 1;
            applyEffect(state, state.chooser, stage.effect);
        }
        else {
            state.seats[state.chooser].coins += 3;
            state.discard.push(card);
        }
    }
    else {
        state.seats[state.chooser].coins += 3;
        state.discard.push(card);
    }
    if (state.phase === 'discard-build') {
        state.resume = 'end-age';
        return state;
    }
    return endAge(state, rng);
}
function fillMachines(state, rng) {
    let next = state;
    let guard = 0;
    while (guard < 80) {
        if (next.phase === 'discard-build') {
            const waiting = next.pendingDiscard[0];
            if (waiting === undefined || next.seats[waiting].human)
                break;
            const card = next.discard[0];
            if (card) {
                next.discard.shift();
                gainCard(next, waiting, card);
            }
            next.pendingDiscard.shift();
            if (next.pendingDiscard.length === 0 && next.resume === 'end-age')
                next = endAge(next, rng);
            else if (next.pendingDiscard.length === 0)
                next.phase = 'draft';
            next.viewer = next.pendingDiscard[0] ?? next.chooser;
        }
        else if ((next.phase === 'draft' || next.phase === 'seventh') && !next.seats[next.chooser].human && next.choices[next.chooser] === null) {
            const placed = placeChoice(next, autoChoice(next, next.chooser), rng);
            if (placed.ok === false)
                break;
            next = placed.state;
        }
        else
            break;
        guard += 1;
    }
    return next;
}
function clone(state) {
    return structuredClone(state);
}
