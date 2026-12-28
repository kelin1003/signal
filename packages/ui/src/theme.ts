/** The color roles that every theme supplies in both modes. */
export type ColorRole =
  | 'bg' | 'surface' | 'subtle' | 'selected'
  | 'text' | 'muted' | 'border' | 'control-border'
  | 'accent' | 'on-accent' | 'focus'
  | 'brand' | 'on-brand' | 'art'
  | 'chart' | 'chart-2' | 'chart-3' | 'chart-4'
  | 'warning' | 'warning-bg' | 'success' | 'success-bg'
  | 'danger' | 'danger-bg' | 'on-danger'
  | 'info' | 'info-bg' | 'major' | 'major-bg';

/** Six-digit hexadecimal colors, keyed by role. */
export type ThemeColors = Readonly<Record<ColorRole, string>>;

type Vector = [number, number, number];

function channels(hex: string): Vector {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new TypeError(`Signal theme: "${hex}" is not a color with six digits. Use a value such as #125ad7.`);
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255) as Vector;
}
const linear = (hex: string) => channels(hex)
  .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) as Vector;
const dot = (row: Vector, [r, g, b]: Vector) => row[0] * r + row[1] * g + row[2] * b;

/** WCAG 2 contrast ratio between two opaque colors. */
export function contrastRatio(foreground: string, background: string): number {
  const [a, b] = [foreground, background].map(hex => dot([.2126, .7152, .0722], linear(hex)));
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

function lab(rgb: Vector): Vector {
  const curve = (t: number) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = curve(dot([.4124564, .3575761, .1804375], rgb) / .95047);
  const y = curve(dot([.2126729, .7151522, .072175], rgb));
  const z = curve(dot([.0193339, .119192, .9503041], rgb) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// CIEDE2000 (Sharma, Wu and Dalal, 2005).
function difference([l1, a1, b1]: Vector, [l2, a2, b2]: Vector): number {
  const rad = Math.PI / 180;
  const mean = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 1 + .5 * (1 - Math.sqrt(mean ** 7 / (mean ** 7 + 25 ** 7)));
  const c1 = Math.hypot(g * a1, b1);
  const c2 = Math.hypot(g * a2, b2);
  const angle = (a: number, b: number) => (Math.atan2(b, a) / rad + 360) % 360;
  const h1 = angle(g * a1, b1);
  const h2 = angle(g * a2, b2);
  const gray = c1 * c2 === 0;
  let turn = gray ? 0 : h2 - h1;
  if (turn > 180) turn -= 360;
  if (turn < -180) turn += 360;
  let hue = h1 + h2;
  if (!gray) hue = Math.abs(h1 - h2) <= 180 ? hue / 2 : (hue + (hue < 360 ? 360 : -360)) / 2;
  const l = (l1 + l2) / 2;
  const c = (c1 + c2) / 2;
  const t = 1 - .17 * Math.cos((hue - 30) * rad) + .24 * Math.cos(2 * hue * rad)
    + .32 * Math.cos((3 * hue + 6) * rad) - .2 * Math.cos((4 * hue - 63) * rad);
  const dl = (l2 - l1) / (1 + .015 * (l - 50) ** 2 / Math.sqrt(20 + (l - 50) ** 2));
  const dc = (c2 - c1) / (1 + .045 * c);
  const dh = 2 * Math.sqrt(c1 * c2) * Math.sin(turn / 2 * rad) / (1 + .015 * c * t);
  const rotation = -2 * Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7))
    * Math.sin(60 * Math.exp(-(((hue - 275) / 25) ** 2)) * rad);
  return Math.sqrt(dl ** 2 + dc ** 2 + dh ** 2 + rotation * dc * dh);
}

/** Dichromatic vision, as linear RGB matrices (Machado, Oliveira and Fernandes, 2009). */
const vision = {
  protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]],
  tritanopia: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]],
} satisfies Record<string, [Vector, Vector, Vector]>;
export type Vision = keyof typeof vision;

/** CIEDE2000 distance, optionally as a person with a color vision deficiency sees it. */
export function colorDistance(a: string, b: string, seenWith?: Vision): number {
  const see = (hex: string) => {
    const rgb = linear(hex);
    return seenWith
      ? vision[seenWith].map(row => Math.min(1, Math.max(0, dot(row, rgb)))) as Vector
      : rgb;
  };
  return difference(lab(see(a)), lab(see(b)));
}

const surfaces = ['bg', 'surface', 'subtle', 'selected'] as const;
const tones = ['danger', 'major', 'warning', 'success', 'info'] as const;
const alarms = ['danger', 'major', 'warning', 'success'] as const;
const series = ['chart', 'chart-2', 'chart-3', 'chart-4'] as const;

/**
 * Check one mode of a theme against the rules that the Signal token build uses.
 * Run it in a test for your own theme. Each string names the cause and the limit.
 */
export function checkTheme(colors: ThemeColors, contrast: 'standard' | 'more' = 'standard'): string[] {
  const problems: string[] = [];
  const text = contrast === 'more' ? 7 : 4.5;
  const graphic = contrast === 'more' ? 4.5 : 3;
  // More contrast moves every color toward black or white, so the hues come nearer.
  const separation = contrast === 'more' ? 12 : 20;

  function color(role: ColorRole) {
    if (!colors[role]) throw new TypeError(`checkTheme: the theme has no color "${role}". Supply all roles of ThemeColors.`);
    return colors[role];
  }
  function legible(foreground: ColorRole, background: ColorRole, minimum: number) {
    const ratio = contrastRatio(color(foreground), color(background));
    if (ratio < minimum) problems.push(`${foreground} on ${background} has contrast ${ratio.toFixed(2)}. The minimum is ${minimum}.`);
  }
  function distinct(a: ColorRole, b: ColorRole, minimum: number, reason: string, seenWith?: Vision) {
    const distance = colorDistance(color(a), color(b), seenWith);
    if (distance < minimum) {
      problems.push(`${a} is too near ${b}${seenWith ? ` with ${seenWith}` : ''}: distance ${distance.toFixed(1)}. The minimum is ${minimum}. ${reason}`);
    }
  }

  for (const surface of surfaces) {
    for (const role of ['text', 'muted', 'accent'] as const) legible(role, surface, text);
    for (const role of ['control-border', 'focus', ...series] as const) legible(role, surface, graphic);
  }
  for (const tone of tones) {
    legible(tone, `${tone}-bg`, text);
    legible(tone, 'surface', text);
    legible(tone, 'subtle', text);
  }
  legible('on-accent', 'accent', text);
  legible('on-danger', 'danger', text);
  legible('brand', 'surface', 4.5);
  legible('on-brand', 'brand', 4.5);

  for (const alarm of alarms) {
    distinct('accent', alarm, separation, 'An operator can read a link or a selection as a state.');
    for (const line of series) distinct(line, alarm, separation, 'An operator can read a data series as a state.');
  }
  for (const [index, line] of series.entries()) {
    for (const other of series.slice(index + 1)) {
      for (const seenWith of [undefined, 'protanopia', 'deuteranopia', 'tritanopia'] as const) {
        distinct(line, other, 10, 'Two data series look the same.', seenWith);
      }
    }
  }
  if (contrast === 'standard') {
    for (const [index, tone] of tones.entries()) {
      for (const other of tones.slice(index + 1)) {
        // The severity major is between danger and warning, and so is its color.
        const near = other === 'major' || (tone === 'major' && other === 'warning');
        distinct(tone, other, near ? 8 : 20, 'Two states look the same.');
      }
    }
  }
  return problems;
}
