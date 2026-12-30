// Generated from board-game-center/games/rampart/RampartGame.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { useEffect, useRef, useState } from 'react';
import { GameShell } from '../../components/GameShell';
import { Button } from '../../components/ui/button';
import { gameById } from '../registry';
import { rampartManual } from './manual';
import { aimFromCannons, blastCell, canPlaceCannon, canPlacePiece, cannonsOf, chooseCastle, COLS, damageShip, emptyGrid, enclosedCastleIds, enclosedMask, makeShips, placeCannon, placePiece, randomPiece, REBUILD_SECONDS, RELOAD_SECONDS, rotateCW, ROWS, shipSunk, wavePlan, } from './logic';
const info = gameById('rampart');
function fresh() {
    return {
        phase: 'pick',
        grid: emptyGrid(),
        cannonsLeft: 2,
        wave: 1,
        score: 0,
        ships: [],
        shots: [],
        cannons: [],
        clock: 0,
        piece: randomPiece(),
        ghost: [6, 5],
        paused: false,
        note: 'Choose a castle. It starts with a wall ring.',
        nextId: 1,
    };
}
export function RampartGame() {
    const [model, setModel] = useState(fresh);
    const modelRef = useRef(model);
    modelRef.current = model;
    useEffect(() => {
        if (model.paused || (model.phase !== 'battle' && model.phase !== 'rebuild'))
            return;
        const id = window.setInterval(() => setModel((current) => step(current, 0.1)), 100);
        return () => window.clearInterval(id);
    }, [model.phase, model.paused]);
    useEffect(() => {
        function onKey(event) {
            const current = modelRef.current;
            if (current.phase !== 'rebuild' || current.paused)
                return;
            if (event.key === 'r' || event.key === 'R') {
                setModel({ ...current, piece: rotateCW(current.piece) });
            }
            else if (event.key === 'ArrowLeft')
                nudge(current, -1, 0);
            else if (event.key === 'ArrowRight')
                nudge(current, 1, 0);
            else if (event.key === 'ArrowUp')
                nudge(current, 0, -1);
            else if (event.key === 'ArrowDown')
                nudge(current, 0, 1);
            else if (event.key === ' ') {
                event.preventDefault();
                drop(current);
            }
        }
        function nudge(current, dx, dy) {
            const ghost = current.ghost ?? [6, 5];
            setModel({ ...current, ghost: [clamp(ghost[0] + dx, 0, COLS - 1), clamp(ghost[1] + dy, 0, ROWS - 1)] });
        }
        function drop(current) {
            if (!current.ghost)
                return;
            const placed = placePiece(current.grid, current.piece, current.ghost[0], current.ghost[1]);
            if (!placed)
                return;
            setModel({ ...current, grid: placed, piece: randomPiece() });
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    function onCell(x, y) {
        setModel((current) => act(current, x, y));
    }
    return (<GameShell title={info.title} kicker={`Wave ${model.wave}`} status={statusLine(model)} manual={rampartManual} onRestart={() => setModel(fresh())} aside={<div className="bgc:space-y-3 bgc:text-sm">
          <p>{model.note}</p>
          {model.phase === 'rebuild' ? (<Button className="bgc:min-h-11 bgc:w-full" onClick={() => setModel((current) => ({ ...current, piece: rotateCW(current.piece) }))}>
              Rotate
            </Button>) : null}
          {model.phase === 'rebuild' ? (<Button variant="outline" onClick={() => setModel((current) => finishRebuild(current))}>Seal the walls</Button>) : null}
        </div>}>
      <div className="bgc:mb-3 bgc:flex bgc:items-center bgc:justify-between bgc:gap-3 bgc:rounded-2xl bgc:bg-white/5 bgc:px-3 bgc:py-2">
        <p className="bgc:font-display bgc:text-3xl bgc:text-brass">{model.score}</p>
        <Button variant="outline" onClick={() => setModel((current) => ({ ...current, paused: !current.paused }))}>
          {model.paused ? 'Resume' : 'Pause'}
        </Button>
      </div>
      <Board model={model} onCell={onCell} onGhost={(x, y) => setModel((current) => (current.phase === 'rebuild' ? { ...current, ghost: [x, y] } : current))}/>
    </GameShell>);
}
function statusLine(model) {
    if (model.phase === 'pick')
        return 'Choose a castle';
    if (model.phase === 'cannons')
        return `${model.cannonsLeft} cannon${model.cannonsLeft === 1 ? '' : 's'} to place`;
    if (model.phase === 'battle')
        return `Battle ${Math.ceil(model.clock)}s`;
    if (model.phase === 'rebuild')
        return `Rebuild ${Math.ceil(model.clock)}s`;
    return 'Coast lost';
}
function cellAt(board, clientX, clientY) {
    const rect = board.getBoundingClientRect();
    if (clientX < rect.left || clientY < rect.top || clientX > rect.right || clientY > rect.bottom)
        return null;
    const x = clamp(Math.floor(((clientX - rect.left) / rect.width) * COLS), 0, COLS - 1);
    const y = clamp(Math.floor(((clientY - rect.top) / rect.height) * ROWS), 0, ROWS - 1);
    return [x, y];
}
function Board({ model, onCell, onGhost }) {
    const skipClick = useRef(false);
    const mask = model.phase === 'rebuild' || model.phase === 'cannons' ? enclosedMask(model.grid) : null;
    const ghostCells = new Set(model.phase === 'rebuild' && model.ghost
        ? model.piece.map(([dx, dy]) => `${model.ghost[0] + dx},${model.ghost[1] + dy}`)
        : []);
    return (<div className="bgc:relative bgc:mx-auto bgc:w-full bgc:max-w-3xl">
      <div className="bgc:grid bgc:w-full bgc:gap-px bgc:overflow-hidden bgc:rounded-2xl bgc:border bgc:border-white/10" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} onPointerDown={(event) => {
            if (model.phase !== 'rebuild')
                return;
            const board = event.currentTarget;
            const originX = event.clientX;
            const originY = event.clientY;
            let moved = false;
            const move = (ev) => {
                if (Math.hypot(ev.clientX - originX, ev.clientY - originY) < 8)
                    return;
                moved = true;
                const cell = cellAt(board, ev.clientX, ev.clientY);
                if (cell)
                    onGhost(cell[0], cell[1]);
            };
            const up = (ev) => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                if (!moved)
                    return;
                skipClick.current = true;
                const cell = cellAt(board, ev.clientX, ev.clientY);
                if (cell)
                    onCell(cell[0], cell[1]);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
        }}>
        {model.grid.map((row, y) => row.map((cell, x) => {
            const ghost = ghostCells.has(`${x},${y}`);
            const legal = ghost && model.ghost ? canPlacePiece(model.grid, model.piece, model.ghost[0], model.ghost[1]) : false;
            return (<button key={`${x}-${y}`} type="button" aria-label={label(cell, x, y)} onClick={() => {
                    if (skipClick.current) {
                        skipClick.current = false;
                        return;
                    }
                    onCell(x, y);
                }} className="bgc:relative bgc:aspect-square bgc:min-h-0" style={{ background: fill(cell, mask?.[y]?.[x] ?? false, ghost, legal) }}>
                {cell.castle !== null ? <span className="bgc:absolute bgc:inset-[18%] bgc:rounded-sm" style={{ background: '#f6f0e6' }}/> : null}
                {cell.cannon ? <span className="bgc:absolute bgc:inset-[22%] bgc:rounded-full bgc:ring-2 bgc:ring-brass" style={{ background: '#10211a' }}/> : null}
                {cell.rubble ? <span className="bgc:absolute bgc:inset-[30%] bgc:rounded-full" style={{ background: '#3a2a22' }}/> : null}
              </button>);
        }))}
      </div>
      <Overlay model={model}/>
    </div>);
}
function Overlay({ model }) {
    if (model.phase !== 'battle')
        return null;
    return (<svg className="bgc:pointer-events-none bgc:absolute bgc:inset-0 bgc:h-full bgc:w-full" viewBox={`0 0 ${COLS} ${ROWS}`} aria-hidden>
      {model.shots.map((shot) => (<g key={shot.id}>
          <line x1={shot.x} y1={shot.y} x2={shot.tx} y2={shot.ty} stroke="#f6f0e6" strokeWidth="0.08" opacity="0.7"/>
          <circle cx={shot.x} cy={shot.y} r={shot.hit ? 0.35 : 0.16} fill={shot.hit ? '#e37b67' : '#f6f0e6'}/>
          {shot.splash ? <circle cx={shot.tx} cy={shot.ty} r={0.28 + shot.age} fill="none" stroke="#8fd0cb" strokeWidth="0.08"/> : null}
        </g>))}
      {model.ships.filter((ship) => !shipSunk(ship)).map((ship) => (<g key={ship.id} transform={`translate(${ship.x} ${ship.y})`}>
          <path d="M-0.55 0.15 L0.55 0 L-0.55 -0.15 Z" fill={ship.red ? '#d64545' : '#1a1a1a'} stroke="#f6f0e6" strokeWidth="0.05"/>
        </g>))}
    </svg>);
}
function fill(cell, enclosed, ghost, legal) {
    if (ghost)
        return legal ? 'rgba(228,177,90,0.85)' : 'rgba(227,123,103,0.7)';
    if (cell.wall)
        return '#c4a265';
    if (cell.ocean)
        return '#1a4d73';
    if (enclosed)
        return '#3f8f62';
    return '#6f8f4e';
}
function label(cell, x, y) {
    if (cell.castle !== null)
        return `Castle ${cell.castle + 1}`;
    if (cell.cannon)
        return 'Cannon';
    if (cell.ocean)
        return 'Ocean';
    if (cell.wall)
        return 'Wall';
    return `Land ${x},${y}`;
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function act(model, x, y) {
    if (model.paused)
        return model;
    const cell = model.grid[y]?.[x];
    if (!cell)
        return model;
    if (model.phase === 'pick' && cell.castle !== null) {
        const grid = chooseCastle(model.grid, cell.castle);
        return arm({ ...model, grid, phase: 'cannons', cannonsLeft: 2, note: 'Place two cannons inside the ring.' });
    }
    if (model.phase === 'cannons') {
        const grid = placeCannon(model.grid, x, y);
        if (!grid)
            return { ...model, note: canPlaceCannon(model.grid, x, y) ? model.note : 'Cannons go on enclosed open land.' };
        const left = model.cannonsLeft - 1;
        if (left > 0)
            return arm({ ...model, grid, cannonsLeft: left, note: `${left} cannon${left === 1 ? '' : 's'} still to place.` });
        return beginBattle({ ...model, grid, cannonsLeft: 0 });
    }
    if (model.phase === 'battle' && cell.ocean)
        return fire(model, x + 0.5, y + 0.5);
    if (model.phase === 'rebuild') {
        const placed = placePiece(model.grid, model.piece, x, y);
        if (!placed)
            return { ...model, ghost: [x, y], note: 'That piece does not fit there.' };
        return { ...model, grid: placed, piece: randomPiece(), ghost: [x, y], note: 'Enclosed ground is tinted. Close every gap.' };
    }
    return model;
}
function arm(model) {
    if (model.cannonsLeft <= 0)
        return beginBattle(model);
    const open = model.grid.some((row, y) => row.some((_, x) => canPlaceCannon(model.grid, x, y)));
    if (!open)
        return beginBattle({ ...model, cannonsLeft: 0, note: 'No open ground left inside the walls. The ships are coming.' });
    return model;
}
function beginBattle(model) {
    const plan = wavePlan(model.wave);
    return {
        ...model,
        phase: 'battle',
        ships: makeShips(model.wave),
        shots: [],
        cannons: cannonsOf(model.grid, 0),
        clock: plan.battleSeconds,
        note: plan.redChance > 0 ? 'Red ships fire faster and break walls.' : 'Tap the ocean to fire.',
    };
}
function fire(model, x, y) {
    const cannon = aimFromCannons(model.cannons, x, y, 0);
    if (!cannon)
        return { ...model, note: 'Every cannon is still reloading.' };
    const shot = { id: model.nextId, x: cannon.x + 0.5, y: cannon.y + 0.5, tx: x, ty: y, hit: false, splash: false, age: 0, resolved: false };
    return {
        ...model,
        nextId: model.nextId + 1,
        shots: [...model.shots, shot],
        cannons: model.cannons.map((item) => (item.x === cannon.x && item.y === cannon.y ? { ...item, readyAt: RELOAD_SECONDS } : item)),
        note: 'Shot away.',
    };
}
function step(model, dt) {
    if (model.paused)
        return model;
    if (model.phase === 'rebuild') {
        const clock = model.clock - dt;
        if (clock > 0)
            return { ...model, clock };
        return finishRebuild(model);
    }
    if (model.phase !== 'battle')
        return model;
    let grid = model.grid;
    let score = model.score;
    const plan = wavePlan(model.wave);
    let ships = model.ships.map((ship) => ({ ...ship, x: ship.x + ship.speed * dt, cooldown: ship.cooldown - dt }));
    for (const ship of ships) {
        if (shipSunk(ship) || ship.cooldown > 0 || ship.x < 0)
            continue;
        ship.cooldown = ship.red ? plan.fireEvery * 0.55 : plan.fireEvery;
        const target = nearestWall(grid, ship.y);
        if (target)
            grid = blastCell(grid, target[0], target[1]);
    }
    const shots = model.shots.flatMap((shot) => {
        if (shot.resolved)
            return shot.age + dt < 0.45 ? [{ ...shot, age: shot.age + dt }] : [];
        const dx = shot.tx - shot.x;
        const dy = shot.ty - shot.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.25) {
            const victim = ships.find((ship) => !shipSunk(ship) && Math.hypot(ship.x - shot.tx, ship.y - shot.ty) < 0.9);
            if (victim) {
                const hit = damageShip(victim, 1);
                ships = ships.map((ship) => (ship.id === victim.id ? hit : ship));
                if (shipSunk(hit))
                    score += plan.score;
                return [{ ...shot, hit: true, resolved: true, age: 0 }];
            }
            return [{ ...shot, splash: true, resolved: true, age: 0 }];
        }
        const stepSize = Math.min(dist, 9 * dt);
        return [{ ...shot, x: shot.x + (dx / dist) * stepSize, y: shot.y + (dy / dist) * stepSize }];
    });
    const cannons = model.cannons.map((cannon) => ({ ...cannon, readyAt: Math.max(0, cannon.readyAt - dt) }));
    const clock = model.clock - dt;
    const alive = ships.some((ship) => !shipSunk(ship) && ship.x < COLS + 1);
    const next = { ...model, grid, ships, shots, cannons, score, clock };
    if (!alive || clock <= 0)
        return beginRebuild(next);
    return next;
}
function nearestWall(grid, y) {
    let best = null;
    let bestDist = 99;
    grid.forEach((row, rowY) => row.forEach((cell, x) => {
        if (!cell.wall)
            return;
        const dist = Math.abs(rowY - y) + x * 0.05;
        if (dist < bestDist) {
            best = [x, rowY];
            bestDist = dist;
        }
    }));
    return best;
}
function beginRebuild(model) {
    return {
        ...model,
        phase: 'rebuild',
        clock: REBUILD_SECONDS,
        shots: [],
        piece: randomPiece(),
        ghost: [8, 5],
        note: 'Patch the holes. Tint shows enclosed ground.',
    };
}
function finishRebuild(model) {
    const held = enclosedCastleIds(model.grid);
    if (held.length === 0)
        return { ...model, phase: 'over', note: 'No castle stayed enclosed.' };
    const inside = enclosedMask(model.grid);
    const grid = model.grid.map((row, y) => row.map((cell, x) => ({
        ...cell,
        cannon: cell.cannon && inside[y][x] === true,
    })));
    return arm({
        ...model,
        grid,
        phase: 'cannons',
        wave: model.wave + 1,
        cannonsLeft: held.length,
        note: `${held.length} castle${held.length === 1 ? '' : 's'} held. Place ${held.length} cannon${held.length === 1 ? '' : 's'}.`,
    });
}
