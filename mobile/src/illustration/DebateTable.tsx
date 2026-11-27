/**
 * The intro illustration: the four agents (the web UI's own characters) around a
 * table with the portfolio on it, two of them disagreeing (▲ vs ▼).
 *
 * The scene is built as an SVG string and drawn with react-native-svg's <SvgXml>,
 * which lets us reuse the web UI's SVG markup without rewriting it. Colors follow
 * light/dark mode.
 */
import { useColorScheme, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useTheme } from '../theme';
import { AGENT_ART } from './agent-art';

const W = 360;
const H = 280;

/** Place one 120×120 character at (x, y) with a scale factor. */
function agent(art: string, x: number, y: number, scale: number): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
}

/** A speech bubble with an up (green) or down (red) triangle, tail pointing at (x, y). */
function bubble(x: number, y: number, up: boolean, fill: string, ink: string, long: string, short: string): string {
  const tri = up
    ? `<path d="M${x - 7} ${y - 16}l7 -11 7 11z" fill="${long}"/>`
    : `<path d="M${x - 7} ${y - 27}l7 11 7 -11z" fill="${short}"/>`;
  return (
    `<path d="M${x - 5} ${y - 9.5}l5 9 5 -9" fill="${fill}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="${x - 20}" y="${y - 36}" width="40" height="28" rx="9" fill="${fill}" stroke="${ink}" stroke-width="2"/>` +
    `<rect x="${x - 6}" y="${y - 10}" width="12" height="3" fill="${fill}"/>` +
    tri
  );
}

function scene(c: {
  backdrop: string; dots: string; tableTop: string; tableEdge: string; ink: string;
  card: string; bubble: string; long: string; short: string; neutral: string;
}): string {
  // The portfolio card on the table: six bars, one per stock, colored like the labels.
  const bars = [
    [c.short, 18], [c.short, 12], [c.short, 22], [c.long, 26], [c.short, 14], [c.neutral, 16],
  ]
    .map(([color, h], i) => `<rect x="${152 + i * 10}" y="${196 - Number(h)}" width="6" height="${h}" rx="2" fill="${color}"/>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
    <circle cx="180" cy="138" r="128" fill="${c.backdrop}"/>
    <circle cx="44" cy="60" r="5" fill="${c.dots}"/>
    <circle cx="318" cy="52" r="7" fill="${c.dots}"/>
    <circle cx="330" cy="120" r="4" fill="${c.dots}"/>
    <circle cx="30" cy="132" r="3" fill="${c.dots}"/>

    ${agent(AGENT_ART.quant, 96, 70, 0.72)}
    ${agent(AGENT_ART.fundamental, 178, 70, 0.72)}
    ${agent(AGENT_ART.economist, 22, 92, 0.8)}
    ${agent(AGENT_ART.sentiment, 242, 92, 0.8)}

    <ellipse cx="180" cy="218" rx="156" ry="30" fill="${c.tableEdge}" stroke="${c.ink}" stroke-width="2.5"/>
    <rect x="25.5" y="196" width="309" height="22" fill="${c.tableEdge}"/>
    <path d="M24 196v22M336 196v22" stroke="${c.ink}" stroke-width="2.5"/>
    <ellipse cx="180" cy="196" rx="156" ry="30" fill="${c.tableTop}" stroke="${c.ink}" stroke-width="2.5"/>

    <rect x="145" y="169" width="76" height="38" rx="7" fill="${c.ink}"/>
    <rect x="142" y="166" width="76" height="38" rx="7" fill="${c.card}" stroke="${c.ink}" stroke-width="2"/>
    ${bars}

    ${bubble(140, 76, false, c.bubble, c.ink, c.long, c.short)}
    ${bubble(222, 76, true, c.bubble, c.ink, c.long, c.short)}
  </svg>`;
}

export function DebateTable({ width }: { width: number }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const xml = scene({
    // Matches the app's look: marigold backdrop, ink (or cream, in dark) outlines.
    backdrop: dark ? '#2A2F44' : '#FBEBC4',
    dots: theme.button,
    tableTop: theme.card,
    tableEdge: dark ? '#141A28' : '#EFE5D2',
    ink: theme.outline,
    card: theme.card,
    bubble: theme.card,
    long: theme.long,
    short: theme.short,
    neutral: theme.neutral,
  });
  // The accessibility label sits on a wrapping View: on the web, react-native-svg
  // passes props like `accessible` straight to the <svg> tag, which rejects them.
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Four AI analysts debating around a table with your portfolio on it">
      <SvgXml xml={xml} width={width} height={(width * H) / W} />
    </View>
  );
}
