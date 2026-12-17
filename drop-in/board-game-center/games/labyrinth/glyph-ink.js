// Generated from board-game-center/games/labyrinth/glyph-ink.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { GLYPHS } from './glyph-data';
function sampleCubic(p0, p1, p2, p3, steps = 12) {
    const out = [];
    for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const u = 1 - t;
        out.push({
            x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
            y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
        });
    }
    return out;
}
function ellipsePoint(cx, cy, rx, ry, angle) {
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
}
function sampleArc(from, rx, ry, large, sweep, to) {
    if (rx === 0 || ry === 0)
        return [to];
    const dx = (from.x - to.x) / 2;
    const dy = (from.y - to.y) / 2;
    let rx2 = rx * rx;
    let ry2 = ry * ry;
    const disc = dx * dx / rx2 + dy * dy / ry2;
    if (disc > 1) {
        const scale = Math.sqrt(disc);
        rx *= scale;
        ry *= scale;
        rx2 = rx * rx;
        ry2 = ry * ry;
    }
    const sign = large === sweep ? -1 : 1;
    const sq = Math.max(0, (rx2 * ry2 - rx2 * dy * dy - ry2 * dx * dx) / (rx2 * dy * dy + ry2 * dx * dx));
    const coef = sign * Math.sqrt(sq);
    const cxp = coef * ((rx * dy) / ry);
    const cyp = coef * ((-ry * dx) / rx);
    const cx = cxp + (from.x + to.x) / 2;
    const cy = cyp + (from.y + to.y) / 2;
    const start = Math.atan2((from.y - cy) / ry, (from.x - cx) / rx);
    let delta = Math.atan2((to.y - cy) / ry, (to.x - cx) / rx) - start;
    if (sweep === 0 && delta > 0)
        delta -= Math.PI * 2;
    if (sweep === 1 && delta < 0)
        delta += Math.PI * 2;
    const steps = Math.max(8, Math.ceil(Math.abs(delta) / (Math.PI / 10)));
    const pts = [];
    for (let i = 1; i <= steps; i += 1)
        pts.push(ellipsePoint(cx, cy, rx, ry, start + (delta * i) / steps));
    return pts;
}
function parse(d) {
    const tokens = d.match(/[MLHVCSQTAZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
    const subs = [];
    let cur = [];
    let i = 0;
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    const num = () => Number(tokens[i++]);
    while (i < tokens.length) {
        const op = tokens[i++];
        if (!op)
            break;
        if (op === 'M') {
            if (cur.length)
                subs.push(cur);
            cx = num();
            cy = num();
            sx = cx;
            sy = cy;
            cur = [{ x: cx, y: cy }];
        }
        else if (op === 'L') {
            cx = num();
            cy = num();
            cur.push({ x: cx, y: cy });
        }
        else if (op === 'H') {
            cx = num();
            cur.push({ x: cx, y: cy });
        }
        else if (op === 'V') {
            cy = num();
            cur.push({ x: cx, y: cy });
        }
        else if (op === 'C') {
            const c1 = { x: num(), y: num() };
            const c2 = { x: num(), y: num() };
            const end = { x: num(), y: num() };
            cur.push(...sampleCubic({ x: cx, y: cy }, c1, c2, end));
            cx = end.x;
            cy = end.y;
        }
        else if (op === 'A') {
            const rx = num();
            const ry = num();
            num();
            const large = num();
            const sweep = num();
            const end = { x: num(), y: num() };
            cur.push(...sampleArc({ x: cx, y: cy }, rx, ry, large, sweep, end));
            cx = end.x;
            cy = end.y;
        }
        else if (op === 'Z' || op === 'z') {
            cur.push({ x: sx, y: sy });
            subs.push(cur);
            cur = [];
            cx = sx;
            cy = sy;
        }
    }
    if (cur.length)
        subs.push(cur);
    return subs;
}
function inside(subs, x, y) {
    let hits = 0;
    for (const sub of subs) {
        for (let i = 0; i < sub.length - 1; i += 1) {
            const a = sub[i];
            const b = sub[i + 1];
            if ((a.y > y) !== (b.y > y)) {
                const t = (y - a.y) / (b.y - a.y);
                if (a.x + t * (b.x - a.x) > x)
                    hits += 1;
            }
        }
    }
    return hits % 2 === 1;
}
function strokePixels(subs, width, size) {
    const hit = new Set();
    const scale = size / 32;
    const radius = (width / 2) * scale;
    for (const sub of subs) {
        for (let i = 0; i < sub.length - 1; i += 1) {
            const a = sub[i];
            const b = sub[i + 1];
            const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * scale) + 1;
            for (let s = 0; s <= steps; s += 1) {
                const t = s / steps;
                const x = (a.x + (b.x - a.x) * t) * scale;
                const y = (a.y + (b.y - a.y) * t) * scale;
                const r = Math.ceil(radius);
                for (let dy = -r; dy <= r; dy += 1) {
                    for (let dx = -r; dx <= r; dx += 1) {
                        if (dx * dx + dy * dy > radius * radius)
                            continue;
                        const px = Math.round(x + dx);
                        const py = Math.round(y + dy);
                        if (px >= 0 && py >= 0 && px < size && py < size)
                            hit.add(py * size + px);
                    }
                }
            }
        }
    }
    return hit;
}
export function glyphInk(id, size = 48) {
    const mark = GLYPHS[id];
    if (!mark)
        return 0;
    const pixels = new Set();
    if (mark.fill) {
        const subs = parse(mark.fill);
        const scale = size / 32;
        for (let y = 0; y < size; y += 1) {
            for (let x = 0; x < size; x += 1) {
                if (inside(subs, (x + 0.5) / scale, (y + 0.5) / scale))
                    pixels.add(y * size + x);
            }
        }
    }
    for (const stroke of mark.strokes ?? []) {
        for (const pixel of strokePixels(parse(stroke.d), stroke.width, size))
            pixels.add(pixel);
    }
    return pixels.size;
}
