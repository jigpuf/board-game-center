export type WeaponId =
  | 'single'
  | 'big'
  | 'spread'
  | 'bouncer'
  | 'roller'
  | 'dirt'
  | 'sniper'
  | 'airburst'
  | 'digger'
  | 'cluster'
  | 'nuke'

export type Weapon = {
  id: WeaponId
  name: string
  blurb: string
  radius: number
  damage: number
  dirt: boolean
  dig: boolean
  bounce: boolean
  roll: boolean
  spread: number
  cluster: boolean
  air: boolean
}

export const WEAPONS: Weapon[] = [
  { id: 'single', name: 'Single Shot', blurb: 'A plain shell.', radius: 8, damage: 28, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: false },
  { id: 'big', name: 'Big Shot', blurb: 'A heavier shell and a wider crater.', radius: 14, damage: 42, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: false },
  { id: 'spread', name: '3-Shot Spread', blurb: 'Three shells in a fan.', radius: 7, damage: 18, dirt: false, dig: false, bounce: false, roll: false, spread: 3, cluster: false, air: false },
  { id: 'bouncer', name: 'Bouncer', blurb: 'Skips off the ground once.', radius: 8, damage: 24, dirt: false, dig: false, bounce: true, roll: false, spread: 1, cluster: false, air: false },
  { id: 'roller', name: 'Roller', blurb: 'Lands, then rolls downhill.', radius: 7, damage: 26, dirt: false, dig: false, bounce: false, roll: true, spread: 1, cluster: false, air: false },
  { id: 'dirt', name: 'Dirt Clod', blurb: 'Drops a mound of earth.', radius: 12, damage: 8, dirt: true, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: false },
  { id: 'sniper', name: 'Sniper', blurb: 'A fast, narrow hit.', radius: 4, damage: 55, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: false },
  { id: 'airburst', name: 'Airburst', blurb: 'Bursts at the top of the arc.', radius: 10, damage: 22, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: true },
  { id: 'digger', name: 'Digger', blurb: 'Tunnels down, then blows.', radius: 9, damage: 30, dirt: false, dig: true, bounce: false, roll: false, spread: 1, cluster: false, air: false },
  { id: 'cluster', name: 'Cluster Bomb', blurb: 'Splits into five bomblets.', radius: 6, damage: 16, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: true, air: false },
  { id: 'nuke', name: 'Nuke', blurb: 'A wide blast. Mind the wind.', radius: 28, damage: 70, dirt: false, dig: false, bounce: false, roll: false, spread: 1, cluster: false, air: false },
]

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((weapon) => [weapon.id, weapon])) as Record<WeaponId, Weapon>

export type Tank = { x: number; hp: number; score: number; shots: WeaponId[]; color: string; name: string }

export type Volley = {
  paths: { x: number; y: number }[][]
  blasts: { x: number; y: number; radius: number }[]
  terrain: number[]
  damage: { player: number; amount: number }[]
}

const GRAVITY = 0.16

export function generateTerrain(width: number, rng: () => number = Math.random): number[] {
  const heights: number[] = []
  let height = 70 + rng() * 30
  let slope = 0
  for (let x = 0; x < width; x += 1) {
    slope += (rng() - 0.5) * 1.4
    slope *= 0.92
    height = Math.max(28, Math.min(150, height + slope))
    if (x < 18 || x > width - 18) height = Math.max(height, 80)
    heights.push(Math.round(height))
  }
  return heights
}

export function dealShots(rng: () => number = Math.random): WeaponId[] {
  return Array.from({ length: 10 }, () => WEAPONS[Math.floor(rng() * WEAPONS.length)]!.id)
}

export function tankHeight(terrain: number[], x: number): number {
  const column = clamp(Math.round(x), 0, terrain.length - 1)
  const left = terrain[Math.max(0, column - 2)] ?? 0
  const right = terrain[Math.min(terrain.length - 1, column + 2)] ?? 0
  return Math.max(left, terrain[column] ?? 0, right)
}

export function stepBody(x: number, y: number, vx: number, vy: number, wind: number): { x: number; y: number; vx: number; vy: number } {
  return { x: x + vx, y: y + vy, vx: vx + wind * 0.02, vy: vy - GRAVITY }
}

export function carve(terrain: number[], x: number, y: number, radius: number, fill: boolean): number[] {
  const next = terrain.slice()
  const column = Math.round(x)
  for (let i = Math.max(0, column - radius); i <= Math.min(next.length - 1, column + radius); i += 1) {
    const dx = i - x
    const reach = Math.sqrt(Math.max(0, radius * radius - dx * dx))
    if (fill) next[i] = Math.min(180, Math.max(next[i]!, y) + Math.round(reach * 0.45))
    else next[i] = Math.min(next[i]!, Math.round(y - reach))
  }
  return next.map((height) => Math.max(8, height))
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function fly(terrain: number[], x: number, y: number, vx: number, vy: number, wind: number, weapon: Weapon): { path: { x: number; y: number }[]; impact: { x: number; y: number } | null; vx: number; vy: number } {
  const path: { x: number; y: number }[] = []
  let bounced = false
  let px = x
  let py = y
  let pvx = vx
  let pvy = vy
  for (let step = 0; step < 900; step += 1) {
    const next = stepBody(px, py, pvx, pvy, wind)
    path.push({ x: next.x, y: next.y })
    if (weapon.air && pvy > 0 && next.vy <= 0) return { path, impact: { x: next.x, y: next.y }, vx: next.vx, vy: next.vy }
    const column = Math.round(next.x)
    if (column < 0 || column >= terrain.length || next.y > 240) return { path, impact: { x: clamp(next.x, 0, terrain.length - 1), y: next.y }, vx: next.vx, vy: next.vy }
    if (next.y <= (terrain[column] ?? 0)) {
      if (weapon.bounce && !bounced) {
        bounced = true
        px = next.x
        py = (terrain[column] ?? 0) + 1
        pvx = next.vx * 0.7
        pvy = Math.abs(next.vy) * 0.55
        continue
      }
      return { path, impact: { x: next.x, y: terrain[column] ?? next.y }, vx: next.vx, vy: next.vy }
    }
    px = next.x
    py = next.y
    pvx = next.vx
    pvy = next.vy
  }
  return { path, impact: null, vx: pvx, vy: pvy }
}

function rollTo(terrain: number[], x: number): number {
  let column = clamp(Math.round(x), 1, terrain.length - 2)
  for (let step = 0; step < 40; step += 1) {
    const left = terrain[column - 1]!
    const right = terrain[column + 1]!
    if (left + 1 < terrain[column]! && left <= right) column -= 1
    else if (right + 1 < terrain[column]! && right < left) column += 1
    else break
  }
  return column
}

export function splashDamage(tanks: { x: number; hp: number }[], x: number, y: number, radius: number, damage: number): { player: number; amount: number }[] {
  return tanks.map((tank, player) => {
    const ground = tank.x
    const dist = Math.hypot(ground - x, Math.max(0, 6 - y * 0)) 
    const reach = radius + 6
    if (dist > reach) return { player, amount: 0 }
    const falloff = 1 - dist / reach
    const amount = Math.round(damage * (0.35 + 0.65 * falloff))
    return { player, amount: tank.hp <= 0 ? 0 : amount }
  }).filter((hit) => hit.amount > 0)
}

export function resolveVolley(terrain: number[], tanks: Tank[], shooter: number, angle: number, power: number, wind: number, weaponId: WeaponId): Volley {
  const weapon = WEAPON_BY_ID[weaponId]
  const origin = tanks[shooter]!
  const speed = (weapon.id === 'sniper' ? 1.35 : 1) * (1.2 + power / 18)
  const offsets = weapon.spread === 3 ? [-10, 0, 10] : [0]
  const paths: { x: number; y: number }[][] = []
  const blasts: { x: number; y: number; radius: number }[] = []
  let ground = terrain
  const damage: { player: number; amount: number }[] = []
  for (const offset of offsets) {
    const shotAngle = ((angle + offset) * Math.PI) / 180
    const vx = Math.cos(shotAngle) * speed
    const vy = Math.sin(shotAngle) * speed
    const flight = fly(ground, origin.x, tankHeight(ground, origin.x) + 4, vx, vy, wind, weapon)
    let impact = flight.impact
    const path = flight.path
    if (impact && weapon.roll) {
      const column = rollTo(ground, impact.x)
      path.push({ x: column, y: ground[column]! })
      impact = { x: column, y: ground[column]! }
    }
    if (impact && weapon.dig) {
      const buried = Math.max(10, impact.y - 18)
      path.push({ x: impact.x, y: buried })
      impact = { x: impact.x, y: buried }
    }
    paths.push(path)
    if (!impact) continue
    ground = carve(ground, impact.x, impact.y, weapon.radius, weapon.dirt)
    blasts.push({ x: impact.x, y: impact.y, radius: weapon.radius })
    damage.push(...splashDamage(tanks, impact.x, impact.y, weapon.radius, weapon.damage))
    if (weapon.cluster) {
      for (const child of [-20, -8, 0, 8, 20]) {
        const childFlight = fly(ground, impact.x, impact.y + 6, Math.cos(((90 + child) * Math.PI) / 180) * 2.2, Math.sin(((90 + child) * Math.PI) / 180) * 2.2, wind, { ...weapon, cluster: false, air: false })
        paths.push(childFlight.path)
        if (!childFlight.impact) continue
        ground = carve(ground, childFlight.impact.x, childFlight.impact.y, 5, false)
        blasts.push({ x: childFlight.impact.x, y: childFlight.impact.y, radius: 5 })
        damage.push(...splashDamage(tanks, childFlight.impact.x, childFlight.impact.y, 5, 12))
      }
    }
  }
  return { paths, blasts, terrain: ground, damage }
}

export function applyDamage(tanks: Tank[], hits: { player: number; amount: number }[], shooter: number): Tank[] {
  const totals = hits.reduce<Record<number, number>>((bag, hit) => {
    bag[hit.player] = (bag[hit.player] ?? 0) + hit.amount
    return bag
  }, {})
  return tanks.map((tank, index) => {
    const amount = totals[index] ?? 0
    const scored = index === shooter ? 0 : amount
    return { ...tank, hp: Math.max(0, tank.hp - amount), score: tank.score + scored }
  })
}

export function consumeShot(tank: Tank, weaponId: WeaponId): Tank {
  const index = tank.shots.indexOf(weaponId)
  if (index < 0) return tank
  return { ...tank, shots: tank.shots.filter((_, shot) => shot !== index) }
}

export function settleTanks(terrain: number[], tanks: Tank[]): Tank[] {
  return tanks.map((tank) => ({ ...tank, x: clamp(tank.x, 2, terrain.length - 3) }))
}

export function aimHint(fromX: number, toX: number, power: number, wind: number): number {
  const distance = toX - fromX
  const direction = distance >= 0 ? 1 : -1
  const reach = Math.abs(distance)
  const lift = clamp(70 - reach / 8 + wind * direction * -1.5 - (power - 50) / 8, 25, 80)
  return direction > 0 ? lift : 180 - lift
}
