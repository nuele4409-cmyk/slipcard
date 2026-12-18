/**
 * Motion kit. Physical springs (stiffness / damping) shared by every moving
 * part, so the app moves with one feel:
 *
 *   settle  280/22  landing on a choice, digits arriving (one soft overshoot)
 *   soft    260/24  sizes and sheets
 *   lead    620/36  leading edge of the stretchy dock pill
 *   trail   190/19  trailing edge (the lag is the stretch)
 *   pop     520/16  toasts and confirmations
 *
 * Reanimated defaults every spring and timing to ReduceMotion.System, so when
 * the phone asks for less motion these jump straight to their end state. The
 * hold-to-confirm timer opts out: it is a timer, not decoration.
 */
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Check, Copy, type LucideIcon } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutRectangle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  interpolateColor,
  LayoutAnimationConfig,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type WithSpringConfig,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { splitMoney, type Minor } from "@/lib/money";
import { useTheme } from "@/theme/ThemeProvider";
import { elevation, layout, radius } from "@/theme/tokens";
import { ICON_STROKE, Txt } from "./primitives";

const spring = (stiffness: number, damping: number): WithSpringConfig => ({
  stiffness,
  damping,
  mass: 1,
});

export const SPRING = {
  settle: spring(280, 22),
  soft: spring(260, 24),
  lead: spring(620, 36),
  trail: spring(190, 19),
  pop: spring(520, 16),
} as const;

const native = Platform.OS !== "web";

/** Light taps of feedback. No-ops on web. */
export const haptic = {
  select: () => native && Haptics.selectionAsync().catch(() => {}),
  light: () =>
    native &&
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  success: () =>
    native &&
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    ),
};

/* ------------------------------------------------------------------ */
/* Rolling digits                                                      */
/* ------------------------------------------------------------------ */

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export type RollSegment = { text: string; color: string };

/**
 * Text whose digits roll like an odometer when they change, left to right.
 * Columns are matched from the right, so ₦1,250 → ₦31,250 only rolls the new
 * digit in. Symbols and separators that change cross-fade instead of popping.
 * `style` must carry fontSize and lineHeight; figures are always tabular.
 */
export function RollingText({
  segments,
  style,
  label,
}: {
  segments: RollSegment[];
  style: TextStyle;
  label: string;
}) {
  const lh = style.lineHeight ?? Math.round((style.fontSize ?? 15) * 1.25);
  const chars = segments.flatMap((s) =>
    [...s.text].map((ch) => ({ ch, color: s.color })),
  );
  const n = chars.length;
  const base: StyleProp<TextStyle> = [
    style,
    styles.rollText,
    { height: lh, lineHeight: lh },
  ];
  // Columns added since the last render (₦950 → ₦1,050) roll up from 0 instead of popping in.
  const [prevN, setPrevN] = useState(n);
  const [grownFrom, setGrownFrom] = useState(n);
  if (n !== prevN) {
    setPrevN(n);
    setGrownFrom(prevN);
  }
  return (
    <LayoutAnimationConfig skipEntering>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={label}
        style={styles.rollRow}
      >
        {chars.map((c, i) => {
          const fromRight = n - 1 - i;
          if (c.ch >= "0" && c.ch <= "9") {
            return (
              <DigitColumn
                key={`d${fromRight}`}
                digit={Number(c.ch)}
                fromZero={fromRight >= grownFrom}
                color={c.color}
                textStyle={base}
                lh={lh}
                delay={Math.min(i, 8) * 28}
              />
            );
          }
          return (
            <Animated.Text
              key={`c${fromRight}${c.ch}`}
              entering={FadeIn.duration(180)}
              style={[base, { color: c.color }]}
            >
              {c.ch}
            </Animated.Text>
          );
        })}
      </View>
    </LayoutAnimationConfig>
  );
}

function DigitColumn({
  digit,
  fromZero,
  color,
  textStyle,
  lh,
  delay,
}: {
  digit: number;
  fromZero: boolean;
  color: string;
  textStyle: StyleProp<TextStyle>;
  lh: number;
  delay: number;
}) {
  const [startsAtZero] = useState(fromZero);
  const y = useSharedValue(startsAtZero ? 0 : -digit * lh);
  const lastLh = useRef(lh);
  useEffect(() => {
    if (lastLh.current !== lh) {
      // Font size changed (the Home figures fit their card): jump, don't roll.
      lastLh.current = lh;
      y.set(-digit * lh);
      return;
    }
    y.set(withDelay(delay, withSpring(-digit * lh, SPRING.settle)));
  }, [digit, lh, delay, y]);
  const roll = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
  }));
  return (
    <View style={{ height: lh, overflow: "hidden" }}>
      <Animated.View style={roll}>
        {DIGITS.map((d) => (
          <Text key={d} style={[textStyle, { color }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/** An amount with muted minor digits, rolling when it changes. */
export function RollingMoney({
  amount,
  currency,
  style,
  color,
  decimal,
}: {
  amount: Minor;
  currency: string;
  style: TextStyle;
  color: string;
  decimal: string;
}) {
  const { main, minor } = splitMoney(amount, currency);
  return (
    <RollingText
      style={style}
      label={main + minor}
      segments={[
        { text: main, color },
        { text: minor, color: decimal },
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Staggered entrance                                                  */
/* ------------------------------------------------------------------ */

/**
 * Fades a section up into place, `order` steps after the first. With `on`
 * false it renders still, so a screen can play the entrance only once.
 * Driven by shared values, not an `entering` layout animation: on web those
 * briefly lift the view out of flow when the screen re-renders.
 */
export function Rise({ order, on, children }: { order: number; on: boolean; children: ReactNode }) {
  const [played] = useState(on);
  const progress = useSharedValue(played ? 0 : 1);
  useEffect(() => {
    if (!played) return;
    progress.set(withDelay(70 * order, withSpring(1, SPRING.settle)));
  }, [played, order, progress]);
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return { opacity: Math.min(1, p * 1.4), transform: [{ translateY: (1 - p) * 12 }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/* ------------------------------------------------------------------ */
/* Sliding selection pill                                              */
/* ------------------------------------------------------------------ */

type Rect = Pick<LayoutRectangle, "x" | "y" | "width" | "height">;

/**
 * A row of options with one highlight that slides between them. The selected
 * label is drawn a second time inside the moving pill and clipped by it, so
 * the colour change travels with the pill instead of snapping.
 *
 * `style` is the row layout only (direction, gap, wrap); paint the container
 * outside. `baseStyle` paints the idle items (chip fills and shadows).
 * `stretch` gives the pill a lead and a trail edge, so it stretches as it moves.
 * `value` may be null: the pill fades out.
 */
export function SlidingSelect<I extends { value: string; label: string }>({
  items,
  value,
  onChange,
  renderItem,
  style,
  itemStyle,
  baseStyle,
  thumbStyle,
  stretch,
  role = "button",
}: {
  items: readonly I[];
  value: string | null;
  onChange: (item: I) => void;
  renderItem: (item: I, on: boolean) => ReactNode;
  style?: StyleProp<ViewStyle>;
  itemStyle?: StyleProp<ViewStyle>;
  baseStyle?: StyleProp<ViewStyle>;
  thumbStyle: StyleProp<ViewStyle>;
  stretch?: boolean;
  role?: "button" | "tab";
}) {
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [row, setRow] = useState({ width: 0, height: 0 });
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const top = useSharedValue(0);
  const height = useSharedValue(0);
  const shown = useSharedValue(0);
  const visible = useRef(false);
  const everShown = useRef(false);

  const target = value != null ? rects[value] : undefined;
  const tx = target?.x;
  const ty = target?.y;
  const tw = target?.width;
  const th = target?.height;

  useEffect(() => {
    if (
      tx === undefined ||
      ty === undefined ||
      tw === undefined ||
      th === undefined
    ) {
      visible.current = false;
      shown.set(withTiming(0, { duration: 140 }));
      return;
    }
    if (!visible.current) {
      left.set(tx);
      right.set(tx + tw);
      top.set(ty);
      height.set(th);
      shown.set(everShown.current ? withTiming(1, { duration: 160 }) : 1);
      visible.current = true;
      everShown.current = true;
      return;
    }
    const goingRight = tx > left.get();
    const leading = stretch ? SPRING.lead : SPRING.settle;
    const trailing = stretch ? SPRING.trail : SPRING.settle;
    left.set(withSpring(tx, goingRight ? trailing : leading));
    right.set(withSpring(tx + tw, goingRight ? leading : trailing));
    top.set(withSpring(ty, SPRING.settle));
    height.set(withSpring(th, SPRING.settle));
  }, [tx, ty, tw, th, stretch, left, right, top, height, shown]);

  const thumb = useAnimatedStyle(() => ({
    left: left.get(),
    top: top.get(),
    width: Math.max(0, right.get() - left.get()),
    height: height.get(),
    opacity: shown.get(),
  }));
  const shift = useAnimatedStyle(() => ({
    transform: [{ translateX: -left.get() }, { translateY: -top.get() }],
  }));
  const corner = StyleSheet.flatten(thumbStyle)?.borderRadius ?? radius.pill;

  return (
    <View
      style={style}
      onLayout={(e) =>
        setRow({
          width: e.nativeEvent.layout.width,
          height: e.nativeEvent.layout.height,
        })
      }
    >
      {items.map((item) => {
        const on = item.value === value;
        return (
          <Pressable
            key={item.value}
            onLayout={(e) => {
              const { x, y, width, height: h } = e.nativeEvent.layout;
              setRects((p) => {
                const o = p[item.value];
                return o &&
                  o.x === x &&
                  o.y === y &&
                  o.width === width &&
                  o.height === h
                  ? p
                  : { ...p, [item.value]: { x, y, width, height: h } };
              });
            }}
            onPress={() => {
              if (!on) haptic.select();
              onChange(item);
            }}
            accessibilityRole={role}
            accessibilityState={{ selected: on }}
            accessibilityLabel={item.label}
            style={[itemStyle, baseStyle]}
          >
            {renderItem(item, false)}
          </Pressable>
        );
      })}
      <Animated.View
        pointerEvents="none"
        style={[styles.abs, thumbStyle, thumb]}
      />
      <Animated.View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.abs,
          { borderRadius: corner, overflow: "hidden" },
          thumb,
        ]}
      >
        <Animated.View
          style={[
            style,
            styles.abs,
            { left: 0, top: 0, width: row.width, height: row.height },
            shift,
          ]}
        >
          {items.map((item) => (
            <View key={item.value} style={itemStyle}>
              {renderItem(item, true)}
            </View>
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

type ToastMessage = { id: number; text: string; bottom?: number };
let emit: ((m: ToastMessage) => void) | null = null;
let seq = 0;

/**
 * Short black confirmation pill above the dock ("Marked as paid").
 * `bottom` lifts it over a screen's own bottom bar.
 */
export function toast(text: string, opts: { bottom?: number } = {}) {
  emit?.({ id: ++seq, text, bottom: opts.bottom });
  AccessibilityInfo.announceForAccessibility(text);
}

/** Mount once at the root. */
export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<ToastMessage | null>(null);
  const p = useSharedValue(0);
  const showing = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    emit = (m) => {
      timers.current.forEach(clearTimeout);
      setMsg(m);
      p.set(
        showing.current
          ? withSequence(
              withTiming(0.86, { duration: 70 }),
              withSpring(1, SPRING.pop),
            )
          : withSpring(1, SPRING.pop),
      );
      showing.current = true;
      timers.current = [
        setTimeout(() => {
          p.set(withSpring(0, SPRING.soft));
          showing.current = false;
        }, 2200),
        setTimeout(() => setMsg(null), 2600),
      ];
    };
    const pending = timers.current;
    return () => {
      emit = null;
      pending.forEach(clearTimeout);
    };
  }, [p]);

  const anim = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: Math.min(1, Math.max(0, v)),
      transform: [{ translateY: (1 - v) * 16 }, { scale: 0.9 + 0.1 * v }],
    };
  });

  if (!msg) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.toastWrap, { bottom: insets.bottom + (msg.bottom ?? 96) }]}
    >
      <Animated.View
        style={[
          styles.toast,
          elevation.floating,
          { backgroundColor: colors.ctaPrimaryBg },
          anim,
        ]}
      >
        <Check
          size={14}
          color={colors.ctaPrimaryInk}
          strokeWidth={ICON_STROKE + 0.5}
        />
        <Txt v="buttonSmall" color={colors.ctaPrimaryInk} numberOfLines={1}>
          {msg.text}
        </Txt>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Loading → success button                                            */
/* ------------------------------------------------------------------ */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Pill that folds into a spinner circle while its work runs, then opens back
 * out. If `onPress` resolves `true` it shows a mint "done" state for a moment;
 * anything else (a share sheet, a cancel) just returns to idle.
 */
export function ActionButton({
  label,
  doneLabel = "Done",
  onPress,
  variant = "primary",
  size = "L",
  icon: Icon,
  style,
}: {
  label: string;
  doneLabel?: string;
  onPress: () => Promise<boolean | void>;
  variant?: "primary" | "secondary";
  size?: "L" | "M";
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const [w, setW] = useState(0);
  const fold = useSharedValue(0);
  const done = useSharedValue(0);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const h = size === "L" ? layout.ctaHeight : 44;
  const bg = variant === "primary" ? colors.ctaPrimaryBg : colors.bgSurface;
  const ink = variant === "primary" ? colors.ctaPrimaryInk : colors.inkPrimary;
  const doneBg = colors.statusPositiveBg;

  const run = async () => {
    if (phase !== "idle") return;
    setPhase("loading");
    haptic.light();
    fold.set(withSpring(1, SPRING.soft));
    const started = Date.now();
    let ok: boolean | void = false;
    try {
      ok = await onPress();
    } catch {
      ok = false;
    }
    await sleep(Math.max(0, 450 - (Date.now() - started)));
    if (!alive.current) return;
    fold.set(withSpring(0, SPRING.soft));
    if (ok !== true) return setPhase("idle");
    setPhase("done");
    haptic.success();
    done.set(withTiming(1, { duration: 200 }));
    await sleep(1600);
    if (!alive.current) return;
    done.set(withTiming(0, { duration: 260 }));
    setPhase("idle");
  };

  const pill = useAnimatedStyle(() => {
    const f = Math.min(1, Math.max(0, fold.get()));
    return {
      width: w > 0 ? w - (w - h) * f : "100%",
      backgroundColor: interpolateColor(done.get(), [0, 1], [bg, doneBg]),
    };
  });

  return (
    <View
      style={[{ height: h, alignItems: "center" }, style]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          { height: h, borderRadius: radius.pill },
          variant === "secondary" && elevation.card,
          pill,
        ]}
      >
        <Pressable
          onPress={run}
          accessibilityRole="button"
          accessibilityLabel={phase === "done" ? doneLabel : label}
          accessibilityState={{ busy: phase === "loading" }}
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            { borderRadius: radius.pill, overflow: "hidden" },
          ]}
        >
          {phase === "loading" ? (
            <Animated.View entering={FadeIn.duration(140)}>
              <ActivityIndicator color={ink} />
            </Animated.View>
          ) : phase === "done" ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={styles.btnRow}
            >
              <Check
                size={size === "L" ? 18 : 16}
                color={colors.statusPositive}
                strokeWidth={ICON_STROKE + 0.5}
              />
              <Txt
                v={size === "L" ? "button" : "buttonSmall"}
                color={colors.statusPositive}
                numberOfLines={1}
              >
                {doneLabel}
              </Txt>
            </Animated.View>
          ) : (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={styles.btnRow}
            >
              {Icon && variant === "secondary" ? (
                <Icon size={16} color={ink} strokeWidth={ICON_STROKE} />
              ) : null}
              <Txt
                v={size === "L" ? "button" : "buttonSmall"}
                color={ink}
                numberOfLines={1}
              >
                {label}
              </Txt>
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */

/**
 * Small pill that copies text. The copy icon swaps for a check and the label
 * for "Copied" with a little pop, then it settles back.
 */
export function CopyButton({
  text,
  label = "Copy",
  a11yLabel,
  onCard,
}: {
  text: string;
  label?: string;
  a11yLabel?: string;
  onCard?: boolean;
}) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  const scale = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(text);
    } catch {
      return;
    }
    haptic.success();
    setCopied(true);
    scale.set(
      withSequence(
        withTiming(0.92, { duration: 70 }),
        withSpring(1, SPRING.pop),
      ),
    );
    AccessibilityInfo.announceForAccessibility("Copied");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const ink = copied ? colors.statusPositive : colors.inkPrimary;
  const Icon = copied ? Check : Copy;
  return (
    <Animated.View style={pop}>
      <Pressable
        onPress={copy}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel ?? label}
        hitSlop={6}
        style={[
          styles.copy,
          {
            backgroundColor: copied
              ? colors.statusPositiveBg
              : onCard
                ? colors.wellBg
                : colors.bgSurface,
          },
          !onCard && !copied && elevation.card,
        ]}
      >
        <Animated.View
          key={copied ? "done" : "idle"}
          entering={FadeIn.duration(160)}
          style={styles.btnRow}
        >
          <Icon
            size={14}
            color={ink}
            strokeWidth={ICON_STROKE + (copied ? 0.5 : 0)}
          />
          <Txt v="buttonSmall" color={ink}>
            {copied ? "Copied" : label}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Hold to confirm                                                     */
/* ------------------------------------------------------------------ */

/**
 * Press and hold to fill the pill; letting go early springs the fill back.
 * A quick tap nudges the button and says "Hold to confirm". With a screen
 * reader on, a double tap confirms (holding isn't practical there).
 */
export function HoldButton({
  label,
  onConfirm,
  tone = "positive",
  icon: Icon,
  holdMs = 900,
  style,
}: {
  label: string;
  onConfirm: () => void;
  tone?: "positive" | "danger";
  icon?: LucideIcon;
  holdMs?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  const scale = useSharedValue(1);
  const nudge = useSharedValue(0);
  const confirmed = useRef(false);
  const [hint, setHint] = useState(false);
  const [reader, setReader] = useState(false);

  useEffect(() => {
    // react-native-web always answers "yes"; on the web a held Space or Enter works instead.
    if (!native) return;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(setReader)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      setReader,
    );
    return () => sub.remove();
  }, []);

  const fill =
    tone === "danger" ? colors.statusDangerBg : colors.statusPositiveBg;
  const ink = tone === "danger" ? colors.statusDanger : colors.inkPrimary;

  const finish = () => {
    confirmed.current = true;
    haptic.success();
    onConfirm();
    setTimeout(() => {
      confirmed.current = false;
      progress.set(withTiming(0, { duration: 200 }));
    }, 700);
  };

  const pressIn = () => {
    if (reader) return;
    confirmed.current = false;
    haptic.light();
    progress.set(
      withTiming(
        1,
        {
          duration: holdMs,
          easing: Easing.linear,
          reduceMotion: ReduceMotion.Never,
        },
        (finished) => {
          "worklet";
          if (!finished) return;
          scale.set(
            withSequence(
              withTiming(1.04, { duration: 90 }),
              withSpring(1, SPRING.pop),
            ),
          );
          scheduleOnRN(finish);
        },
      ),
    );
  };

  const pressOut = () => {
    if (!confirmed.current) progress.set(withSpring(0, SPRING.soft));
  };

  const press = () => {
    if (reader) return finish();
    if (confirmed.current) return;
    nudge.set(
      withSequence(
        withTiming(-4, { duration: 50 }),
        withTiming(4, { duration: 70 }),
        withSpring(0, SPRING.pop),
      ),
    );
    setHint(true);
    setTimeout(() => setHint(false), 1400);
  };

  const bar = useAnimatedStyle(() => ({
    width: `${Math.min(1, Math.max(0, progress.get())) * 100}%`,
  }));
  const body = useAnimatedStyle(() => ({
    transform: [{ translateX: nudge.get() }, { scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[
        styles.hold,
        elevation.card,
        { backgroundColor: colors.bgSurface },
        body,
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius.pill, overflow: "hidden" },
        ]}
      >
        <Animated.View
          style={[styles.holdFill, { backgroundColor: fill }, bar]}
        />
      </View>
      <Pressable
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={
          reader ? "Double tap to confirm" : "Press and hold to confirm"
        }
        style={[StyleSheet.absoluteFill, styles.center, styles.btnRow]}
      >
        {Icon ? <Icon size={16} color={ink} strokeWidth={ICON_STROKE} /> : null}
        <Txt v="buttonSmall" color={ink} numberOfLines={1}>
          {hint ? "Press and hold to confirm" : label}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute" },
  center: { alignItems: "center", justifyContent: "center" },
  rollRow: { flexDirection: "row", alignItems: "flex-start" },
  rollText: { fontVariant: ["tabular-nums"], includeFontPadding: false },
  toastWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    maxWidth: 340,
  },
  btnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  hold: { height: 44, borderRadius: radius.pill },
  copy: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    justifyContent: "center",
  },
  holdFill: { position: "absolute", left: 0, top: 0, bottom: 0 },
});
