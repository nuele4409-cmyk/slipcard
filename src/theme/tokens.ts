import type { TextStyle } from 'react-native';

/**
 * Slipcard v3 design tokens: borderless, tonal fintech.
 *
 * Rules:
 * - No wireframe borders. White surfaces sit on the warm canvas, lifted only
 *   by one ambient shadow (0 2 10 · 3%). Hairlines survive only as dividers
 *   inside a card and on the paper document itself.
 * - Inputs are warm wells inside white cards; chips and CTAs are pills.
 * - Title Case / sentence case everywhere; nothing is set in all caps.
 * - Every amount, quantity, date, document ID and bank number uses tabular figures.
 */

export const palette = {
  light: {
    bgCanvas: '#F5F4EE',
    bgSurface: '#FFFFFF',
    bgSurfaceSubtle: '#F5F4EE',
    borderHairline: '#ECEAE3',
    borderStrong: '#D3D0C7',
    brandAccent: '#124E3E',
    brandAccentTint: 'rgba(18, 78, 62, 0.12)',
    ctaPrimaryBg: '#141413',
    ctaPrimaryInk: '#FFFFFF',
    ctaBrandBg: '#124E3E',
    ctaBrandInk: '#FFFFFF',
    ctaSecondaryBg: '#FFFFFF',
    ctaSecondaryInk: '#141413',
    inkPrimary: '#141413',
    inkSecondary: '#6F6B63',
    inkMuted: '#7C7971',
    statusPositive: '#0F7B53',
    statusPositiveBg: '#E7F5EC',
    statusWarning: '#B26A00',
    statusWarningBg: '#F7F3D7',
    statusDanger: '#C0362C',
    statusDangerBg: '#FBE9E7',
    statusNeutral: '#77736B',
    statusNeutralBg: '#EDEAE2',
    receiptPaper: '#FFFFFF',
    spotlightBg: '#FBF7EC',
    spotlightInk: '#181715',
    spotlightBorder: '#EADFC3',
    spotlightGlow: '#EFE8D8',
    avatarSand: '#E8DCC4',
    avatarSage: '#D6E4DA',
    avatarClay: '#EBDACB',
    avatarRose: '#E6D6DF',
    avatarSlate: '#D7DDE8',
    dockBg: '#FFFFFF',
    /** Input wells inside white cards. */
    wellBg: '#F5F4EE',
    /** Icon wells in settings rows. */
    iconWell: '#F7F4E8',
    /** Overdue banner. */
    alertBg: '#F6F3C6',
    /** Muted decimals in amounts. */
    inkDecimal: '#9A9890',
    scrim: 'rgba(24, 23, 21, 0.35)',
    /** Home "Unpaid" summary card: warm cream surface, olive ink, terracotta overdue note. */
    unpaidCardBg: '#F7F3DF',
    /** Quick-create badges. */
    badgeInk: '#181817',
    badgeInvoiceBg: '#F6EAE4',
    badgeInvoiceInk: '#A64D32',
    unpaidInk: '#6B5B2E',
    overdueInk: '#A64D32',
  },
  dark: {
    bgCanvas: '#111110',
    bgSurface: '#1A1A18',
    bgSurfaceSubtle: '#232320',
    borderHairline: '#2B2A27',
    borderStrong: '#3A3935',
    brandAccent: '#4FB58A',
    brandAccentTint: 'rgba(92, 201, 151, 0.16)',
    ctaPrimaryBg: '#F4F3EF',
    ctaPrimaryInk: '#141413',
    ctaBrandBg: '#1E6A55',
    ctaBrandInk: '#FFFFFF',
    ctaSecondaryBg: '#262624',
    ctaSecondaryInk: '#F4F3EF',
    inkPrimary: '#F4F3EF',
    inkSecondary: '#8E8B84',
    inkMuted: '#7D7A74',
    statusPositive: '#3FBF86',
    statusPositiveBg: '#15281F',
    statusWarning: '#E0A040',
    statusWarningBg: '#2A2112',
    statusDanger: '#F0675C',
    statusDangerBg: '#2E1714',
    statusNeutral: '#9A968E',
    statusNeutralBg: '#2A2A27',
    receiptPaper: '#FFFFFF',
    spotlightBg: '#211D15',
    spotlightInk: '#F2E8CC',
    spotlightBorder: '#3D3422',
    spotlightGlow: '#2A261C',
    avatarSand: '#3B3327',
    avatarSage: '#263B31',
    avatarClay: '#402D22',
    avatarRose: '#3F2B2E',
    avatarSlate: '#2A313B',
    dockBg: '#1A1A18',
    wellBg: '#111110',
    iconWell: '#262420',
    alertBg: '#2E2A14',
    inkDecimal: '#6F6C66',
    scrim: 'rgba(0, 0, 0, 0.65)',
    unpaidCardBg: '#25220F',
    badgeInk: '#F4F3EF',
    badgeInvoiceBg: '#3A261E',
    badgeInvoiceInk: '#E39274',
    unpaidInk: '#D8C99A',
    overdueInk: '#E39274',
  },
} as const;

export type ColorTokens = { [K in keyof (typeof palette)['light']]: string };

/** One grotesque. Loaded in the root layout; keys are the loaded family names. */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  /** Document IDs and FX notes. */
  mono: 'IBMPlexMono_500Medium',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  signature: 'MrsSaintDelafield_400Regular',
} as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;

export const radius = {
  chip: 9999,
  icon: 12,
  button: 9999,
  field: 12,
  document: 12,
  /** Concentric: card = 12 (icon well / field) + 16 (card padding). */
  card: 28,
  /** Home money cards: 12 (pill) + 14 (padding). */
  hero: 26,
  banner: 20,
  sheet: 28,
  pill: 9999,
} as const;

export const layout = {
  rail: 20,
  ctaHeight: 50,
  fieldHeight: 52,
  /** Floating dock: 64 tall, sits 12 above the home indicator. */
  dockHeight: 64,
  /** Scroll clearance so the last card never collides with the dock. */
  dockClearance: 124,
} as const;

const tabular: NonNullable<TextStyle['fontVariant']> = ['tabular-nums'];

/** em → px tracking at a given size. */
const em = (size: number, e: number) => Math.round(size * e * 100) / 100;

/** Text styles, mirroring the Figma text styles. */
export const type = {
  heroLarge: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: em(40, -0.035), fontVariant: tabular },
  heroMetric: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 42, letterSpacing: em(36, -0.035), fontVariant: tabular },
  /** Sticky totals and inline figures. */
  metric: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: em(26, -0.03), fontVariant: tabular },
  displayLarge: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 42, letterSpacing: em(36, -0.03) },
  headline: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: em(28, -0.025) },
  screen: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: em(26, -0.025) },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, letterSpacing: em(17, -0.02) },
  section: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: em(15, -0.01) },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, letterSpacing: em(15, -0.01) },
  /** Row titles: names, line-item descriptions. */
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, letterSpacing: em(15, -0.01) },
  secondary: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  button: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: em(15, -0.01) },
  buttonSmall: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: em(13, -0.01) },
  numericId: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, fontVariant: tabular },
  status: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  axis: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, fontVariant: tabular },
  /** Small Title Case label above a group or field (never all caps). */
  eyebrow: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: em(12, -0.005) },
  num: { fontVariant: tabular },
} as const;

/** The only elevations. */
export const elevation = {
  /** Every white surface on the canvas: 0 2 10 · rgba(0,0,0,0.03). */
  card: { boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 2px 10px rgba(0, 0, 0, 0.03)' },
  /** The same lift on a dark or tinted card, with a softer top highlight. */
  cardTinted: { boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 2px 10px rgba(0, 0, 0, 0.05)' },
  /** Paper documents on the canvas: y2 · blur 8 · 4%. */
  paper: { shadowColor: '#181715', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  /** Floating dock and FAB. */
  floating: { shadowColor: '#181715', shadowOpacity: 0.06, shadowRadius: 20, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
} as const;

/**
 * Rich editorial avatar tones (white initials) for the Home workspace.
 * Stable per name, like the pale tints.
 */
export const RICH_AVATARS = ['#4F6B58', '#B0573C', '#56606E', '#8C6B3F', '#6E5266'] as const;

export function richAvatar(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return RICH_AVATARS[h % RICH_AVATARS.length];
}

/** Deep card colour for each receipt theme, so the Home "Collected" card follows the merchant's brand. */
export const THEME_DEEP: Record<string, { bg: string; label: string; decimal: string }> = {
  forest: { bg: '#143829', label: '#A3B8AE', decimal: '#8FA89C' },
  default: { bg: '#1B2440', label: '#A9B3CC', decimal: '#8D98B4' },
  charcoal: { bg: '#262522', label: '#B5B1A8', decimal: '#96928A' },
  terracotta: { bg: '#5A2617', label: '#D9B3A5', decimal: '#C0998A' },
  monochrome: { bg: '#121212', label: '#B0B0B0', decimal: '#8E8E8E' },
};

export type AvatarTint = 'sand' | 'sage' | 'clay' | 'rose' | 'slate';

export function avatarColor(c: ColorTokens, tint: AvatarTint) {
  return {
    sand: c.avatarSand,
    sage: c.avatarSage,
    clay: c.avatarClay,
    rose: c.avatarRose,
    slate: c.avatarSlate,
  }[tint];
}

/** Stable tint from a name, so a client always gets the same avatar colour. */
export function tintFor(name: string): AvatarTint {
  const tints: AvatarTint[] = ['sand', 'sage', 'clay', 'rose', 'slate'];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return tints[h % tints.length];
}

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s&]/gu, '')
    .split(/\s+/)
    .filter((p) => p && p !== '&' && !/^(mrs?|ms|dr|ltd|llc|co)$/i.test(p));
  if (parts.length === 0) return '·';
  const a = parts[0][0] ?? '';
  const b = parts.length > 1 ? parts[1][0] : (parts[0][1] ?? '');
  return (a + b).toUpperCase();
}
