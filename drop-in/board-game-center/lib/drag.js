// Generated from board-game-center/lib/drag.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
let suppressClicksUntil = 0;
export function draggedThisGesture() {
    return Date.now() < suppressClicksUntil;
}
export function startPieceDrag(event, onDrop) {
    if (event.button !== 0 && event.pointerType === 'mouse')
        return;
    const pointerId = event.pointerId;
    const originX = event.clientX;
    const originY = event.clientY;
    const host = event.currentTarget;
    const rect = host.getBoundingClientRect();
    let moved = false;
    let ghost = null;
    const ensureGhost = () => {
        if (ghost)
            return;
        ghost = host.cloneNode(true);
        ghost.style.position = 'fixed';
        ghost.style.left = '0';
        ghost.style.top = '0';
        ghost.style.margin = '0';
        ghost.style.width = `${rect.width}px`;
        ghost.style.height = `${rect.height}px`;
        ghost.style.pointerEvents = 'none';
        ghost.style.zIndex = '80';
        ghost.style.opacity = '0.92';
        document.body.appendChild(ghost);
    };
    const place = (x, y) => {
        if (!ghost)
            return;
        ghost.style.transform = `translate(${x - rect.width / 2}px, ${y - rect.height / 2}px)`;
    };
    const move = (ev) => {
        if (ev.pointerId !== pointerId)
            return;
        if (Math.hypot(ev.clientX - originX, ev.clientY - originY) <= 8)
            return;
        moved = true;
        ensureGhost();
        place(ev.clientX, ev.clientY);
    };
    const up = (ev) => {
        if (ev.pointerId !== pointerId)
            return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        ghost?.remove();
        if (!moved)
            return;
        suppressClicksUntil = Date.now() + 150;
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        onDrop(under);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
}
