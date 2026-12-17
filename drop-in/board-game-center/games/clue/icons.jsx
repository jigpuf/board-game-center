// Generated from board-game-center/games/clue/icons.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
const TOKEN = {
    scarlet: '#d64545',
    mustard: '#e4b15a',
    white: '#f6f0e6',
    green: '#3d8a4a',
    peacock: '#4c8dff',
    plum: '#9a4d9a',
};
export function RoomIcon({ room, className }) {
    return (<svg viewBox="0 0 32 32" className={className} aria-hidden>
      <RoomShape room={room}/>
    </svg>);
}
export function WeaponIcon({ weapon, className }) {
    return (<svg viewBox="0 0 32 32" className={className} aria-hidden>
      <WeaponShape weapon={weapon}/>
    </svg>);
}
export function SuspectIcon({ suspect, className }) {
    const color = TOKEN[suspect];
    return (<svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="12" r="6" fill={color}/>
      <path d="M8 28 C8 20 24 20 24 28" fill={color}/>
      <SuspectMark suspect={suspect}/>
    </svg>);
}
function RoomShape({ room }) {
    const ink = 'currentColor';
    switch (room) {
        case 'kitchen':
            return <path d="M8 14 H24 L22 24 H10 Z M12 14 V8 H20 V14 M14 8 V5" fill="none" stroke={ink} strokeWidth="2"/>;
        case 'ballroom':
            return <><circle cx="16" cy="10" r="3" fill={ink}/><path d="M16 13 V20 M10 20 H22 M12 20 V26 M20 20 V26" stroke={ink} strokeWidth="2" fill="none"/></>;
        case 'conservatory':
            return <path d="M16 26 V14 M16 16 C10 12 8 6 16 6 C24 6 22 12 16 16 M10 22 H22" stroke={ink} strokeWidth="2" fill="none"/>;
        case 'billiard':
            return <><rect x="6" y="12" width="20" height="12" rx="6" fill="none" stroke={ink} strokeWidth="2"/><circle cx="12" cy="18" r="2" fill={ink}/><circle cx="20" cy="18" r="2" fill={ink}/></>;
        case 'library':
            return <path d="M7 8 H13 V24 H7 Z M14 8 H20 V24 H14 Z M21 8 H26 V24 H21 Z" fill={ink}/>;
        case 'study':
            return <><rect x="6" y="14" width="20" height="10" fill="none" stroke={ink} strokeWidth="2"/><path d="M10 14 V10 H16 V14" stroke={ink} strokeWidth="2" fill="none"/></>;
        case 'hall':
            return <path d="M8 26 V10 H14 V26 M18 26 V10 H24 V26 M8 10 H24" stroke={ink} strokeWidth="2" fill="none"/>;
        case 'lounge':
            return <path d="M6 18 H26 V24 H6 Z M8 18 V12 H16 V18" fill={ink}/>;
        case 'dining':
            return <><circle cx="16" cy="16" r="7" fill="none" stroke={ink} strokeWidth="2"/><path d="M16 6 V10 M16 22 V26" stroke={ink} strokeWidth="2"/></>;
        default:
            return null;
    }
}
function WeaponShape({ weapon }) {
    const ink = 'currentColor';
    switch (weapon) {
        case 'knife':
            return <path d="M8 24 L20 8 H24 L12 24 Z" fill={ink}/>;
        case 'candlestick':
            return <path d="M16 6 V12 M12 12 H20 V16 H12 Z M14 16 V24 H18 V16 M10 24 H22" fill={ink}/>;
        case 'revolver':
            return <path d="M6 14 H22 L20 18 H14 L12 24 H8 L10 18 H6 Z" fill={ink}/>;
        case 'rope':
            return <path d="M10 8 C18 8 18 16 10 16 C18 16 18 24 10 24" fill="none" stroke={ink} strokeWidth="3"/>;
        case 'pipe':
            return <path d="M8 10 H20 V16 H14 V24" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round"/>;
        case 'wrench':
            return <path d="M8 12 C8 8 14 8 14 12 L22 20 L18 24 L10 16 C6 16 6 12 8 12 Z" fill={ink}/>;
        default:
            return null;
    }
}
function SuspectMark({ suspect }) {
    switch (suspect) {
        case 'scarlet':
            return <path d="M10 10 C12 4 20 4 22 10" fill="#7a1f1f"/>;
        case 'mustard':
            return <path d="M12 16 H20" stroke="#241c16" strokeWidth="1.5"/>;
        case 'white':
            return <circle cx="16" cy="8" r="3" fill="#d8cec0"/>;
        case 'green':
            return <path d="M11 8 H21 L16 4 Z" fill="#1d382c"/>;
        case 'peacock':
            return <circle cx="16" cy="7" r="3" fill="#1a3a66"/>;
        case 'plum':
            return <path d="M10 12 H22" stroke="#241c16" strokeWidth="2"/>;
        default:
            return null;
    }
}
