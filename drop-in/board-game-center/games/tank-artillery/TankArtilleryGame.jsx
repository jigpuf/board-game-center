// Generated from board-game-center/games/tank-artillery/TankArtilleryGame.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { useEffect, useRef, useState } from 'react';
import { GameShell } from '../../components/GameShell';
import { Button } from '../../components/ui/button';
import { gameById } from '../registry';
import { explosionDurationMs, explosionEase, lerpTerrain, sampleTrail, smokeUntil, TERRAIN_MORPH_MS, terrainChanged, trailProgressPerMs, } from './animation';
import { tankArtilleryManual } from './manual';
import { aimHint, applyDamage, consumeShot, dealShots, generateTerrain, resolveVolley, settleTanks, tankHeight, WEAPONS, } from './logic';
const info = gameById('tank-artillery');
const WIDTH = 220;
const AIM_SLIDER_CSS = `
.bgc-aim{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent;accent-color:#e4b15a}
.bgc-aim::-webkit-slider-runnable-track{height:8px;border-radius:999px;background:rgba(246,240,230,.28)}
.bgc-aim::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;margin-top:-10px;border-radius:999px;background:#e4b15a;border:2px solid #f6f0e6}
.bgc-aim::-moz-range-track{height:8px;border-radius:999px;background:rgba(246,240,230,.28)}
.bgc-aim::-moz-range-thumb{width:28px;height:28px;border-radius:999px;background:#e4b15a;border:2px solid #f6f0e6}
`;
function start(mode, solo) {
    const terrain = generateTerrain(WIDTH);
    const tanks = [
        { x: 18, hp: 100, score: 0, shots: dealShots(), color: '#e4b15a', name: 'Ada' },
        { x: WIDTH - 18, hp: 100, score: 0, shots: dealShots(), color: '#d64545', name: solo ? 'Gunner' : 'Bea' },
    ];
    return {
        terrain,
        tanks: settleTanks(terrain, tanks),
        wind: Math.round((Math.random() - 0.5) * 10),
        turn: 0,
        mode,
        solo,
        angle: 70,
        power: 55,
        weapon: tanks[0].shots[0],
        fuel: 3,
        phase: 'aim',
        note: 'Ada sets the angle.',
        floater: null,
        trail: [],
        blasts: [],
        queued: null,
    };
}
export function TankArtilleryGame() {
    const [setup, setSetup] = useState(true);
    const [mode, setMode] = useState('points');
    const [solo, setSolo] = useState(false);
    const [battle, setBattle] = useState(() => start('points', false));
    const canvasRef = useRef(null);
    const battleRef = useRef(battle);
    battleRef.current = battle;
    useEffect(() => {
        if (battle.phase === 'fly')
            return;
        draw(canvasRef.current, battle, null);
    }, [battle]);
    useEffect(() => {
        if (battle.phase !== 'fly' || battle.trail.length === 0 || !battle.queued)
            return;
        const trail = battle.trail;
        const queued = battle.queued;
        const blasts = battle.blasts;
        const explosionMs = explosionDurationMs();
        const beforeHeights = battle.terrain;
        const afterHeights = queued.terrain;
        const morphNeeded = terrainChanged(beforeHeights, afterHeights);
        let last = performance.now();
        let progress = 0;
        let explosionElapsed = 0;
        let morphElapsed = 0;
        let exploding = false;
        let morphing = false;
        let raf = 0;
        const finish = () => {
            setBattle({ ...queued, trail: [], blasts: [], queued: null });
        };
        const drawMorph = (morphProgress) => {
            draw(canvasRef.current, {
                ...battle,
                terrain: lerpTerrain(beforeHeights, afterHeights, morphProgress),
                tanks: queued.tanks,
                floater: queued.floater,
            }, null, trail);
        };
        const tick = (now) => {
            const dt = Math.min(100, Math.max(0, now - last));
            last = now;
            if (!exploding && !morphing) {
                progress += dt * trailProgressPerMs();
                const shell = sampleTrail(trail, progress);
                draw(canvasRef.current, battle, shell, smokeUntil(trail, progress));
                if (progress >= trail.length - 1) {
                    progress = trail.length - 1;
                    if (blasts.length === 0) {
                        if (!morphNeeded) {
                            finish();
                            return;
                        }
                        morphing = true;
                        morphElapsed = 0;
                    }
                    else {
                        exploding = true;
                        explosionElapsed = 0;
                    }
                }
            }
            else if (exploding) {
                explosionElapsed += dt;
                const burstProgress = Math.min(1, explosionElapsed / explosionMs);
                const shell = sampleTrail(trail, trail.length - 1);
                draw(canvasRef.current, { ...battle, floater: queued.floater }, burstProgress < 0.35 ? shell : null, trail, { blasts, progress: burstProgress });
                if (burstProgress >= 1) {
                    exploding = false;
                    if (!morphNeeded) {
                        finish();
                        return;
                    }
                    morphing = true;
                    morphElapsed = 0;
                    drawMorph(0);
                }
            }
            else {
                morphElapsed += dt;
                const morphProgress = Math.min(1, morphElapsed / TERRAIN_MORPH_MS);
                drawMorph(morphProgress);
                if (morphProgress >= 1) {
                    finish();
                    return;
                }
            }
            raf = window.requestAnimationFrame(tick);
        };
        draw(canvasRef.current, battle, sampleTrail(trail, 0), smokeUntil(trail, 0));
        raf = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(raf);
    }, [battle]);
    useEffect(() => {
        function onKey(event) {
            const current = battleRef.current;
            if (current.phase !== 'aim')
                return;
            if (event.key === 'ArrowLeft')
                setBattle({ ...current, angle: clamp(current.angle - 2, 0, 180) });
            else if (event.key === 'ArrowRight')
                setBattle({ ...current, angle: clamp(current.angle + 2, 0, 180) });
            else if (event.key === 'ArrowUp')
                setBattle({ ...current, power: clamp(current.power + 2, 1, 100) });
            else if (event.key === 'ArrowDown')
                setBattle({ ...current, power: clamp(current.power - 2, 1, 100) });
            else if (event.key === 'a' || event.key === 'A')
                move(current, -1);
            else if (event.key === 'd' || event.key === 'D')
                move(current, 1);
            else if (event.key === ' ') {
                event.preventDefault();
                fire(current);
            }
        }
        function move(current, dir) {
            if (current.fuel <= 0)
                return;
            const tanks = current.tanks.map((tank, index) => (index === current.turn ? { ...tank, x: clamp(tank.x + dir * 4, 4, WIDTH - 5) } : tank));
            setBattle({ ...current, tanks, fuel: current.fuel - 1 });
        }
        function fire(current) {
            const shot = launch(current);
            if (shot)
                setBattle(shot);
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
    useEffect(() => {
        if (!battle.solo || battle.phase !== 'aim' || battle.turn !== 1)
            return;
        const id = window.setTimeout(() => setBattle((current) => launch(ai(current)) ?? current), 700);
        return () => window.clearTimeout(id);
    }, [battle.solo, battle.phase, battle.turn]);
    const me = battle.tanks[battle.turn];
    const counts = countShots(me.shots);
    return (<GameShell title={info.title} kicker={battle.solo ? 'Solo' : 'Pass and play'} status={battle.phase === 'over' ? 'Finished' : `${me.name}'s shot`} manual={tankArtilleryManual} onRestart={() => setSetup(true)}>
      {setup ? (<div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-5">
          <div className="bgc:grid bgc:grid-cols-2 bgc:gap-2">
            <Button variant={!solo ? 'default' : 'outline'} onClick={() => setSolo(false)}>Two players</Button>
            <Button variant={solo ? 'default' : 'outline'} onClick={() => setSolo(true)}>Solo vs gunner</Button>
            <Button variant={mode === 'points' ? 'default' : 'outline'} onClick={() => setMode('points')}>Points</Button>
            <Button variant={mode === 'knockout' ? 'default' : 'outline'} onClick={() => setMode('knockout')}>Knockout</Button>
          </div>
          <Button className="bgc:mt-4" onClick={() => { setBattle(start(mode, solo)); setSetup(false); }}>Roll out the tanks</Button>
        </div>) : (<div className="bgc:mx-auto bgc:max-w-4xl">
          <style>{AIM_SLIDER_CSS}</style>
          <div className="bgc:mb-2 bgc:grid bgc:grid-cols-3 bgc:items-center bgc:gap-2 bgc:rounded-2xl bgc:bg-white/5 bgc:px-3 bgc:py-2 bgc:text-sm">
            <p>Wind {battle.wind > 0 ? `→ ${battle.wind}` : battle.wind < 0 ? `← ${Math.abs(battle.wind)}` : 'still'}</p>
            <p className="bgc:text-center bgc:text-cream-dim">{battle.note}</p>
            <p className="bgc:text-right">Fuel {battle.fuel}</p>
          </div>
          <canvas ref={canvasRef} width={880} height={460} className="bgc:h-auto bgc:w-full bgc:rounded-2xl bgc:bg-[#16324a]"/>
          <div className="bgc:mt-3 bgc:grid bgc:gap-3 bgc:sm:grid-cols-2">
            <label className="bgc:text-sm">
              Angle {battle.angle}°
              <input type="range" min={0} max={180} value={battle.angle} onChange={(event) => setBattle({ ...battle, angle: Number(event.target.value) })} className="bgc-aim bgc:mt-1 bgc:w-full"/>
            </label>
            <label className="bgc:text-sm">
              Power {battle.power}%
              <input type="range" min={1} max={100} value={battle.power} onChange={(event) => setBattle({ ...battle, power: Number(event.target.value) })} className="bgc-aim bgc:mt-1 bgc:w-full"/>
            </label>
          </div>
          <div className="bgc:mt-3 bgc:grid bgc:grid-cols-2 bgc:gap-2 bgc:sm:grid-cols-3">
            {WEAPONS.filter((weapon) => counts[weapon.id]).map((weapon) => (<button key={weapon.id} type="button" onClick={() => setBattle({ ...battle, weapon: weapon.id })} className={`bgc:min-h-11 bgc:rounded-full bgc:px-3 bgc:text-sm bgc:font-semibold ${battle.weapon === weapon.id ? 'bgc:bg-brass bgc:text-ink' : 'bgc:bg-white/10'}`}>
                {weapon.name} ×{counts[weapon.id]}
              </button>))}
          </div>
          <div className="bgc:mt-3 bgc:grid bgc:grid-cols-3 bgc:gap-2">
            <Button variant="outline" onClick={() => nudge(battle, -1)} disabled={battle.fuel <= 0 || battle.phase !== 'aim'}>Move left</Button>
            <Button variant="outline" onClick={() => nudge(battle, 1)} disabled={battle.fuel <= 0 || battle.phase !== 'aim'}>Move right</Button>
            <Button className="bgc:min-h-11" disabled={battle.phase !== 'aim' || me.shots.length === 0} onClick={() => { const next = launch(battle); if (next)
            setBattle(next); }}>
              Fire
            </Button>
          </div>
          <div className="bgc:mt-3 bgc:grid bgc:gap-1 bgc:text-sm bgc:sm:grid-cols-2">
            {battle.tanks.map((tank) => (<p key={tank.name} className="bgc:rounded-xl bgc:bg-white/5 bgc:px-3 bgc:py-2"><i className="bgc:mr-1 bgc:inline-block bgc:h-3 bgc:w-3 bgc:rounded-full" style={{ background: tank.color }}/>{tank.name} {tank.hp} hp · {tank.score} pts · {tank.shots.length} shots</p>))}
          </div>
        </div>)}
    </GameShell>);
    function nudge(current, dir) {
        if (current.phase !== 'aim' || current.fuel <= 0)
            return;
        const tanks = current.tanks.map((tank, index) => (index === current.turn ? { ...tank, x: clamp(tank.x + dir * 4, 4, WIDTH - 5) } : tank));
        setBattle({ ...current, tanks, fuel: current.fuel - 1 });
    }
}
function countShots(shots) {
    return shots.reduce((bag, id) => {
        bag[id] = (bag[id] ?? 0) + 1;
        return bag;
    }, {});
}
function ai(battle) {
    const me = battle.tanks[1];
    const foe = battle.tanks[0];
    const weapon = me.shots[0] ?? 'single';
    return { ...battle, weapon, angle: clamp(Math.round(aimHint(me.x, foe.x, 58, battle.wind) + (Math.random() * 10 - 5)), 0, 180), power: 58 };
}
function launch(battle) {
    if (battle.phase !== 'aim')
        return null;
    const me = battle.tanks[battle.turn];
    if (!me.shots.includes(battle.weapon))
        return null;
    const volley = resolveVolley(battle.terrain, battle.tanks, battle.turn, battle.angle, battle.power, battle.wind, battle.weapon);
    const tanks = settleTanks(volley.terrain, applyDamage(battle.tanks.map((tank, index) => (index === battle.turn ? consumeShot(tank, battle.weapon) : tank)), volley.damage, battle.turn));
    const hurt = volley.damage.reduce((sum, hit) => sum + hit.amount, 0);
    const nextTurn = (battle.turn + 1) % battle.tanks.length;
    const spent = tanks.every((tank) => tank.shots.length === 0);
    const dead = battle.mode === 'knockout' && tanks.some((tank) => tank.hp <= 0);
    const over = spent || dead;
    const leader = tanks.reduce((best, tank) => (tank.score > best.score ? tank : best), tanks[0]);
    const knocked = tanks.find((tank) => tank.hp <= 0);
    const trail = volley.paths.flat();
    const queued = {
        ...battle,
        terrain: volley.terrain,
        tanks,
        turn: over ? battle.turn : nextTurn,
        fuel: 3,
        weapon: tanks[over ? battle.turn : nextTurn].shots[0] ?? battle.weapon,
        phase: over ? 'over' : 'aim',
        wind: clamp(battle.wind + Math.round(Math.random() * 4 - 2), -8, 8),
        angle: nextTurn === 1 ? 110 : 70,
        note: over ? (knocked ? `${knocked.name} is out.` : `${leader.name} finishes on ${leader.score}.`) : `${tanks[nextTurn].name} to fire.`,
        floater: hurt ? { x: volley.blasts[0]?.x ?? me.x, y: 120, text: `${hurt}` } : null,
        trail: [],
        blasts: [],
        queued: null,
    };
    return {
        ...battle,
        phase: 'fly',
        note: 'Shell away.',
        trail: trail.length ? trail : [{ x: me.x, y: tankHeight(battle.terrain, me.x) }],
        blasts: volley.blasts,
        queued,
    };
}
function draw(canvas, battle, shell, smoke = [], burst = null) {
    if (!canvas)
        return;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    const scaleX = canvas.width / WIDTH;
    const scaleY = canvas.height / 200;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#1d4e73');
    sky.addColorStop(1, '#8fd0cb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    battle.terrain.forEach((height, x) => {
        ctx.lineTo(x * scaleX, canvas.height - height * scaleY);
    });
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    ctx.fillStyle = '#6f8f4e';
    ctx.fill();
    battle.tanks.forEach((tank) => {
        const x = tank.x * scaleX;
        const y = canvas.height - tankHeight(battle.terrain, tank.x) * scaleY;
        ctx.fillStyle = tank.color;
        ctx.fillRect(x - 14, y - 12, 28, 10);
        ctx.beginPath();
        ctx.arc(x, y - 14, 6, Math.PI, 0);
        ctx.fill();
        const radians = ((battle.turn === battle.tanks.indexOf(tank) ? battle.angle : tank.x < WIDTH / 2 ? 60 : 120) * Math.PI) / 180;
        ctx.strokeStyle = '#10211a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 14);
        ctx.lineTo(x + Math.cos(radians) * 18, y - 14 - Math.sin(radians) * 18);
        ctx.stroke();
    });
    if (smoke.length) {
        ctx.strokeStyle = 'rgba(246,240,230,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        smoke.forEach((point, index) => {
            const sx = point.x * scaleX;
            const sy = canvas.height - point.y * scaleY;
            if (index === 0)
                ctx.moveTo(sx, sy);
            else
                ctx.lineTo(sx, sy);
        });
        ctx.stroke();
    }
    if (shell) {
        ctx.fillStyle = '#f6f0e6';
        ctx.beginPath();
        ctx.arc(shell.x * scaleX, canvas.height - shell.y * scaleY, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    if (burst)
        drawBursts(ctx, burst, scaleX, scaleY, canvas.height);
    ctx.fillStyle = '#f6f0e6';
    ctx.font = '16px sans-serif';
    if (battle.floater)
        ctx.fillText(battle.floater.text, battle.floater.x * scaleX, 70);
}
function drawBursts(ctx, burst, scaleX, scaleY, canvasHeight) {
    const ease = explosionEase(burst.progress);
    const fade = 1 - burst.progress;
    for (const blast of burst.blasts) {
        const x = blast.x * scaleX;
        const y = canvasHeight - blast.y * scaleY;
        const radius = Math.max(8, blast.radius * scaleX * (0.35 + 1.15 * ease));
        const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
        glow.addColorStop(0, `rgba(255, 244, 210, ${0.95 * fade})`);
        glow.addColorStop(0.35, `rgba(255, 168, 64, ${0.7 * fade})`);
        glow.addColorStop(1, `rgba(214, 69, 69, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 220, 150, ${0.8 * fade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        for (let spark = 0; spark < 8; spark += 1) {
            const angle = (spark / 8) * Math.PI * 2 + burst.progress * 1.4;
            const dist = radius * (0.35 + 0.7 * ease);
            ctx.fillStyle = `rgba(255, 236, 190, ${0.85 * fade})`;
            ctx.beginPath();
            ctx.arc(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist * (scaleY / scaleX), 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
