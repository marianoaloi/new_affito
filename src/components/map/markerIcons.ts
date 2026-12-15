import L from 'leaflet';
import type { StateMaloiOrNone } from '../../types';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export type PinColor = 'red' | 'green' | 'yellow' | 'blue';

const COLORS: Record<PinColor, string> = {
  red: '#e53e3e',
  green: '#38a169',
  yellow: '#d69e2e',
  blue: '#3182ce',
};

const pinCache = new Map<PinColor, L.DivIcon>();
let starIcon: L.DivIcon | null = null;

export function makeIcon(color: PinColor): L.DivIcon {
  const cached = pinCache.get(color);
  if (cached) return cached;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" fill="${COLORS[color]}" stroke="white" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="5" fill="white"/>
  </svg>`;
  const icon = L.divIcon({
    html: svg,
    className: '',
    iconSize: [24, 36],
    iconAnchor: [12, 36],
    popupAnchor: [0, -36],
  });
  pinCache.set(color, icon);
  return icon;
}

export function makeStarIcon(): L.DivIcon {
  if (starIcon) return starIcon;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28">
    <path d="M16 2 L19.23 11.55 L29.32 11.67 L21.23 17.70 L24.23 27.33 L16 21.5 L7.77 27.33 L10.77 17.70 L2.69 11.67 L12.77 11.55 Z" fill="#3182ce" stroke="white" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;
  starIcon = L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
  return starIcon;
}

export function pinColor(stateMaloi: StateMaloiOrNone): PinColor {
  if (stateMaloi === 0) return 'red';
  if (stateMaloi === 1) return 'green';
  if (stateMaloi === 2) return 'yellow';
  return 'blue'; // NO_CHOICE_STATE (-1) — senza scelta
}
