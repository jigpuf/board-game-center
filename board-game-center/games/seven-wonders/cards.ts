export type Res = 'wood' | 'stone' | 'ore' | 'clay' | 'glass' | 'loom' | 'paper'
export type Science = 'compass' | 'gear' | 'tablet'
export type Guild =
  | 'workers'
  | 'crafts'
  | 'traders'
  | 'thinkers'
  | 'spies'
  | 'strategy'
  | 'ships'
  | 'science'
  | 'magistrates'
  | 'builders'

export type CardDef = {
  id: string
  name: string
  age: 1 | 2 | 3
  kind: 'raw' | 'goods' | 'civil' | 'science' | 'trade' | 'war' | 'guild'
  min: number
  cost: Res[]
  coins: number
  give: Res[]
  either: Res[]
  vp: number
  purse: number
  shields: number
  science?: Science
  from?: string
  to?: string
  post?: 'east' | 'west' | 'market'
  gold?: 'vineyard' | 'bazar' | 'haven' | 'light' | 'chamber' | 'arena'
  guild?: Guild
}

type Seed = Partial<CardDef> & Pick<CardDef, 'name' | 'age' | 'kind'> & { mins: number[] }

function expand(seed: Seed): CardDef[] {
  return seed.mins.map((min, index) => ({
    id: `${seed.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${min}-${index}`,
    name: seed.name,
    age: seed.age,
    kind: seed.kind,
    min,
    cost: seed.cost ?? [],
    coins: seed.coins ?? 0,
    give: seed.give ?? [],
    either: seed.either ?? [],
    vp: seed.vp ?? 0,
    purse: seed.purse ?? 0,
    shields: seed.shields ?? 0,
    science: seed.science,
    from: seed.from,
    to: seed.to,
    post: seed.post,
    gold: seed.gold,
    guild: seed.guild,
  }))
}

function many(seeds: Seed[]): CardDef[] {
  return seeds.flatMap(expand)
}

export const AGE_CARDS: CardDef[] = [
  ...many([
    { name: 'Pine Yard', age: 1, kind: 'raw', mins: [3, 4], give: ['wood'] },
    { name: 'Rock Pit', age: 1, kind: 'raw', mins: [3, 5], give: ['stone'] },
    { name: 'Clay Pool', age: 1, kind: 'raw', mins: [3, 5], give: ['clay'] },
    { name: 'Ore Vein', age: 1, kind: 'raw', mins: [3, 4], give: ['ore'] },
    { name: 'Mixed Pit', age: 1, kind: 'raw', mins: [3], coins: 1, either: ['clay', 'ore'] },
    { name: 'Timber Yard', age: 1, kind: 'raw', mins: [3], coins: 1, either: ['stone', 'wood'] },
    { name: 'Twin Dig', age: 1, kind: 'raw', mins: [4], coins: 1, either: ['stone', 'clay'] },
    { name: 'Forest Cave', age: 1, kind: 'raw', mins: [5], coins: 1, either: ['wood', 'ore'] },
    { name: 'Twin Farm', age: 1, kind: 'raw', mins: [6], coins: 1, either: ['wood', 'clay'] },
    { name: 'Open Mine', age: 1, kind: 'raw', mins: [6], coins: 1, either: ['stone', 'ore'] },
    { name: 'Thread House', age: 1, kind: 'goods', mins: [3, 6], give: ['loom'] },
    { name: 'Sand Kiln', age: 1, kind: 'goods', mins: [3, 6], give: ['glass'] },
    { name: 'Reed Press', age: 1, kind: 'goods', mins: [3, 6], give: ['paper'] },
    { name: 'Hearth', age: 1, kind: 'civil', mins: [3, 5], vp: 2, to: 'altar' },
    { name: 'Mask House', age: 1, kind: 'civil', mins: [3, 6], vp: 2, to: 'theater' },
    { name: 'Warm Bath', age: 1, kind: 'civil', mins: [3, 7], cost: ['stone'], vp: 3, to: 'baths' },
    { name: 'Coin Vault', age: 1, kind: 'civil', mins: [4], vp: 3 },
    { name: 'Palisade', age: 1, kind: 'war', mins: [3, 7], cost: ['wood'], shields: 1 },
    { name: 'Spear Hall', age: 1, kind: 'war', mins: [3, 5], cost: ['ore'], shields: 1 },
    { name: 'Watch Post', age: 1, kind: 'war', mins: [3, 4], shields: 1 },
    { name: 'Herb Counter', age: 1, kind: 'science', mins: [3, 5], cost: ['loom'], science: 'compass', to: 'apothecary' },
    { name: 'Cog Shed', age: 1, kind: 'science', mins: [3, 7], cost: ['glass'], science: 'gear', to: 'workshop' },
    { name: 'Tablet Room', age: 1, kind: 'science', mins: [3, 4], cost: ['paper'], science: 'tablet', to: 'script' },
    { name: 'Dawn Market', age: 1, kind: 'trade', mins: [3, 7], post: 'east' },
    { name: 'Dusk Market', age: 1, kind: 'trade', mins: [3, 7], post: 'west' },
    { name: 'Goods Bazaar', age: 1, kind: 'trade', mins: [3, 6], post: 'market' },
    { name: 'Copper Cup', age: 1, kind: 'trade', mins: [4, 5, 7], purse: 5, to: 'tavern' },
    { name: 'Side Watch', age: 1, kind: 'war', mins: [7], shields: 1 },
    { name: 'Double wood', age: 2, kind: 'raw', mins: [3, 4], coins: 1, give: ['wood', 'wood'] },
    { name: 'Double stone', age: 2, kind: 'raw', mins: [3, 4], coins: 1, give: ['stone', 'stone'] },
    { name: 'Double clay', age: 2, kind: 'raw', mins: [3, 4], coins: 1, give: ['clay', 'clay'] },
    { name: 'Double ore', age: 2, kind: 'raw', mins: [3, 4], coins: 1, give: ['ore', 'ore'] },
    { name: 'Second Thread House', age: 2, kind: 'goods', mins: [3, 5], give: ['loom'] },
    { name: 'Second Sand Kiln', age: 2, kind: 'goods', mins: [3, 5], give: ['glass'] },
    { name: 'Second Reed Press', age: 2, kind: 'goods', mins: [3, 5], give: ['paper'] },
    { name: 'Pack Road', age: 2, kind: 'trade', mins: [3, 5, 6], cost: ['wood', 'wood'], either: ['wood', 'stone', 'ore', 'clay'] },
    { name: 'Swap Stall', age: 2, kind: 'trade', mins: [3, 6, 7], cost: ['clay', 'clay'], either: ['glass', 'loom', 'paper'] },
    { name: 'Grape Row', age: 2, kind: 'trade', mins: [3, 6], gold: 'vineyard' },
    { name: 'Gray Counter', age: 2, kind: 'trade', mins: [4, 7], gold: 'bazar' },
    { name: 'Stone Curtain', age: 2, kind: 'war', mins: [3, 7], cost: ['stone', 'stone', 'stone'], shields: 2 },
    { name: 'Horse Yard', age: 2, kind: 'war', mins: [3, 5], cost: ['ore', 'clay', 'wood'], shields: 2, from: 'apothecary', to: 'stables' },
    { name: 'Bow Walk', age: 2, kind: 'war', mins: [3, 6], cost: ['wood', 'wood', 'ore'], shields: 2, from: 'workshop', to: 'range' },
    { name: 'Water Span', age: 2, kind: 'civil', mins: [3, 7], cost: ['stone', 'stone', 'stone'], vp: 5, from: 'baths' },
    { name: 'Column House', age: 2, kind: 'civil', mins: [3, 6], cost: ['wood', 'clay', 'glass'], vp: 3 },
    { name: 'Bronze Figure', age: 2, kind: 'civil', mins: [3, 7], cost: ['ore', 'ore', 'wood'], vp: 4, from: 'theater' },
    { name: 'Clay Bench', age: 2, kind: 'civil', mins: [3, 5], cost: ['clay', 'clay', 'loom'], vp: 4, from: 'script' },
    { name: 'Lens Room', age: 2, kind: 'science', mins: [3, 4], cost: ['ore', 'ore', 'glass'], science: 'compass', from: 'apothecary' },
    { name: 'Gear Laboratory', age: 2, kind: 'science', mins: [3, 5], cost: ['clay', 'clay', 'paper'], science: 'gear', from: 'workshop' },
    { name: 'Bound Stacks', age: 2, kind: 'science', mins: [3, 6], cost: ['stone', 'stone', 'loom'], science: 'tablet', from: 'script' },
    { name: 'Pupil Hall', age: 2, kind: 'science', mins: [3, 7], cost: ['wood', 'paper'], science: 'tablet', to: 'school' },
    { name: 'Extra Loom', age: 2, kind: 'goods', mins: [4], give: ['loom'] },
    { name: 'Extra Press', age: 2, kind: 'goods', mins: [6], give: ['paper'] },
    { name: 'Extra Glass', age: 2, kind: 'goods', mins: [7], give: ['glass'] },
    { name: 'Crown Palace', age: 3, kind: 'civil', mins: [4, 7], cost: ['wood', 'stone', 'ore', 'clay', 'glass', 'loom', 'paper'], vp: 8 },
    { name: 'Garden Walk', age: 3, kind: 'civil', mins: [4], cost: ['wood', 'clay'], vp: 4 },
    { name: 'North Wall', age: 3, kind: 'war', mins: [6], cost: ['stone', 'ore'], shields: 2 },
    { name: 'South Wall', age: 3, kind: 'war', mins: [6], cost: ['stone', 'wood'], shields: 2 },
    { name: 'Town Hall', age: 3, kind: 'civil', mins: [3, 5, 6], cost: ['stone', 'stone', 'ore', 'glass'], vp: 6 },
    { name: 'Senate', age: 3, kind: 'civil', mins: [3, 5], cost: ['wood', 'wood', 'stone', 'ore'], vp: 6, from: 'script' },
    { name: 'Hanging Garden', age: 3, kind: 'civil', mins: [3, 4], cost: ['clay', 'clay', 'wood'], vp: 5, from: 'theater' },
    { name: 'Pantheon', age: 3, kind: 'civil', mins: [3, 6], cost: ['clay', 'clay', 'ore', 'glass', 'paper', 'loom'], vp: 7, from: 'altar' },
    { name: 'Fortress', age: 3, kind: 'war', mins: [3, 7], cost: ['ore', 'ore', 'stone'], shields: 3, from: 'stables' },
    { name: 'Arsenal', age: 3, kind: 'war', mins: [3, 4, 7], cost: ['wood', 'wood', 'ore', 'loom'], shields: 3 },
    { name: 'Siege Yard', age: 3, kind: 'war', mins: [3, 5], cost: ['clay', 'clay', 'clay', 'wood'], shields: 3, from: 'range' },
    { name: 'Star Lodge', age: 3, kind: 'science', mins: [3, 6], cost: ['clay', 'clay', 'paper', 'loom'], science: 'compass' },
    { name: 'Observatory', age: 3, kind: 'science', mins: [3, 7], cost: ['ore', 'ore', 'glass', 'loom'], science: 'gear', from: 'workshop' },
    { name: 'University', age: 3, kind: 'science', mins: [3, 4], cost: ['wood', 'wood', 'paper', 'glass'], science: 'tablet', from: 'school' },
    { name: 'Academy', age: 3, kind: 'science', mins: [3, 7], cost: ['stone', 'stone', 'stone', 'glass'], science: 'compass', from: 'apothecary' },
    { name: 'Study Hall', age: 3, kind: 'science', mins: [3, 5], cost: ['wood', 'paper', 'loom'], science: 'gear', from: 'school' },
    { name: 'Safe Haven', age: 3, kind: 'trade', mins: [3, 4], cost: ['wood', 'ore', 'loom'], gold: 'haven', from: 'market' },
    { name: 'Beacon', age: 3, kind: 'trade', mins: [3, 6], cost: ['stone', 'glass'], gold: 'light', from: 'tavern' },
    { name: 'Trade Chamber', age: 3, kind: 'trade', mins: [3, 5], cost: ['clay', 'clay', 'paper'], gold: 'chamber' },
    { name: 'Arena', age: 3, kind: 'trade', mins: [3, 5, 7], cost: ['stone', 'stone', 'ore'], gold: 'arena', from: 'baths' },
  ]),
]

export const GUILDS: CardDef[] = [
  ['workers', 'Masons Circle'],
  ['crafts', 'Weavers Circle'],
  ['traders', 'Coin Circle'],
  ['thinkers', 'Scholars Circle'],
  ['spies', 'Watch Circle'],
  ['strategy', 'Banner Circle'],
  ['ships', 'Hull Circle'],
  ['science', 'Lens Circle'],
  ['magistrates', 'Bench Circle'],
  ['builders', 'Scaffold Circle'],
].map(([guild, name]) => ({
  id: `guild-${guild}`,
  name,
  age: 3 as const,
  kind: 'guild' as const,
  min: 3,
  cost: [],
  coins: 0,
  give: [],
  either: [],
  vp: 0,
  purse: 0,
  shields: 0,
  guild: guild as Guild,
}))

export function deckFor(age: 1 | 2 | 3, players: number): CardDef[] {
  return AGE_CARDS.filter((item) => item.age === age && item.min <= players)
}
