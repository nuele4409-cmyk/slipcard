import { router } from "expo-router";
import {
  ChevronDown,
  FileText,
  Landmark,
  ReceiptText,
  Search,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import {
  ActionTile,
  CollectedCard,
  Figure,
  QuickBill,
  UnpaidCard,
  fitSize,
} from "@/components/home/MoneySplit";
import { Screen, ScreenHeader } from "@/components/ui/chrome";
import { Group, ListRow } from "@/components/ui/lists";
import { Rise } from "@/components/ui/motion";
import {
  Avatar,
  Card,
  ICON_STROKE,
  IconButton,
  SectionHeader,
  Txt,
} from "@/components/ui/primitives";
import { useQuery } from "@/db/client";
import {
  dashboardStats,
  getBusiness,
  listDocuments,
  moneyByCurrency,
  regularClients,
} from "@/db/repo";
import { docRow } from "@/document/rows";
import { monthName, startOfMonthMs } from "@/lib/dates";
import { notify } from "@/lib/confirm";
import { formatMoney } from "@/lib/money";
import { useTheme } from "@/theme/ThemeProvider";
import { THEME_DEEP, elevation, fonts, radius } from "@/theme/tokens";

/** Collected card takes a little more of the row than Unpaid, for its pills. */
const COLLECTED_FLEX = 1.15;
const CARD_PAD = 14;
const GAP = 12;

/** Home's cards rise in once per app launch, not on every tab switch. */
let homeShown = false;

export default function Home() {
  const { colors } = useTheme();
  const now = new Date();
  const monthStart = startOfMonthMs(now);
  const business = useQuery(getBusiness);
  const stats = useQuery(() => dashboardStats(monthStart), [monthStart]);
  const split = useQuery(() => moneyByCurrency(monthStart), [monthStart]);
  const recent = useQuery(() => listDocuments("all", "", 3));
  const regulars = useQuery(() => regularClients(4));
  const [currency, setCurrency] = useState<string | null>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [entrance] = useState(() => !homeShown);
  useEffect(() => {
    homeShown = true;
  }, []);

  const base = business.currency;
  const month = monthName(now);
  const empty = stats.totalDocs === 0;
  const needsPayout =
    !business.accountNumber && !business.iban && !business.payLink;
  const palette = THEME_DEEP[business.templateId] ?? THEME_DEEP.forest;

  // Collected figure and % paid follow the currency pill.
  const currencies = [
    base,
    ...split
      .filter((s) => s.currency !== base && s.paidMinor > 0)
      .map((s) => s.currency)
      .sort(),
  ];
  const picked = currency
    ? split.find((s) => s.currency === currency)
    : undefined;
  const collected = picked
    ? { amount: picked.paidMinor, currency: picked.currency }
    : { amount: stats.collectedMinor, currency: base };
  const shareOf = (paid: number, unpaid: number) =>
    paid + unpaid > 0 ? paid / (paid + unpaid) : null;
  const paidShare = picked
    ? shareOf(picked.paidMinor, picked.unpaidMinor)
    : shareOf(stats.collectedMinor, stats.outstandingMinor);

  // Both figures share one size that fits the narrower card.
  const usable = rowWidth - GAP;
  const collectedInner =
    (usable * COLLECTED_FLEX) / (1 + COLLECTED_FLEX) - CARD_PAD * 2;
  const unpaidInner = usable / (1 + COLLECTED_FLEX) - CARD_PAD * 2;
  const figureSize = fitSize([
    { ...collected, width: rowWidth ? collectedInner : 0 },
    {
      amount: stats.outstandingMinor,
      currency: base,
      width: rowWidth ? unpaidInner : 0,
    },
  ]);

  const overdue = stats.firstOverdue;
  const remind = () => {
    if (!overdue) return router.push("/documents");
    const text = `Hello ${overdue.clientName}, a gentle reminder that ${overdue.number} for ${formatMoney(overdue.totalMinor, overdue.currency)} is now due. Thank you — ${business.name}`;
    const phone = overdue.clientPhone.replace(/[^\d]/g, "");
    Linking.openURL(
      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
    ).catch(() => {});
  };

  const create = (kind: "receipt" | "invoice", client?: string) =>
    router.push({
      pathname: "/new",
      params: client ? { kind, client } : { kind },
    });

  return (
    <Screen
      dock
      contentContainerStyle={{ gap: 20 }}
      header={
        <ScreenHeader
          left={
            <Pressable
              onPress={() => router.push("/business")}
              accessibilityRole="button"
              accessibilityLabel="Business details"
              style={[
                styles.workspace,
                elevation.card,
                { backgroundColor: colors.bgSurface },
              ]}
            >
              <Avatar
                name={business.name || "Business"}
                size={22}
                uri={business.logoDataUri}
              />
              <Txt v="buttonSmall" numberOfLines={1} style={{ maxWidth: 190 }}>
                {business.name || "Your business"}
              </Txt>
              <ChevronDown
                size={14}
                color={colors.inkSecondary}
                strokeWidth={ICON_STROKE}
              />
            </Pressable>
          }
          right={
            <IconButton
              icon={Search}
              label="Search documents"
              onPress={() => router.push("/documents")}
            />
          }
        />
      }
    >
      {empty ? null : (
        <Rise order={0} on={entrance}>
          <View
            style={styles.pair}
            onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
          >
            <CollectedCard
              label={`Collected · ${month.slice(0, 3)}`}
              palette={palette}
              paidShare={paidShare}
              currencies={currencies}
              selected={currency}
              onSelect={setCurrency}
              onInfo={() =>
                notify(
                  `Collected in ${month}`,
                  `Receipts and paid invoices this month. “All” totals them in ${base} at the rate saved on each document; pick a currency to see only what was paid in it. “% paid” compares this with what is still unpaid.`,
                )
              }
            >
              <Figure
                amount={collected.amount}
                currency={collected.currency}
                size={figureSize}
                color="#FFFFFF"
                decimal={palette.decimal}
              />
            </CollectedCard>

            <UnpaidCard
              label={`Unpaid · ${stats.outstandingCount} due`}
              footer={
                <>
                  <Txt
                    v="status"
                    color={
                      stats.overdueCount ? colors.overdueInk : colors.unpaidInk
                    }
                    numberOfLines={1}
                    style={{ flexShrink: 1, fontVariant: ["tabular-nums"] }}
                  >
                    {stats.overdueCount
                      ? `${stats.overdueCount} overdue`
                      : stats.outstandingCount
                        ? "None overdue"
                        : "All paid up"}
                  </Txt>
                  {stats.outstandingCount ? (
                    <Pressable
                      onPress={remind}
                      accessibilityRole="button"
                      accessibilityLabel={
                        overdue
                          ? `Remind ${overdue.clientName}`
                          : "See unpaid documents"
                      }
                      style={({ pressed }) => [
                        styles.remind,
                        {
                          backgroundColor: colors.ctaPrimaryBg,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Txt
                        v="status"
                        color={colors.ctaPrimaryInk}
                        style={{ fontFamily: fonts.semibold }}
                      >
                        Remind
                      </Txt>
                    </Pressable>
                  ) : null}
                </>
              }
            >
              <Figure
                amount={stats.outstandingMinor}
                currency={base}
                size={figureSize}
                color={colors.inkPrimary}
                decimal={colors.inkDecimal}
              />
            </UnpaidCard>
          </View>
        </Rise>
      )}

      <Rise order={1} on={entrance}>
        <View style={styles.pair}>
          <ActionTile
            icon={ReceiptText}
            badgeBg={colors.badgeInk}
            badgeInk={colors.bgSurface}
            title="New receipt"
            caption="Instant paid slip"
            onPress={() => create("receipt")}
          />
          <ActionTile
            icon={FileText}
            badgeBg={colors.badgeInvoiceBg}
            badgeInk={colors.badgeInvoiceInk}
            title="New invoice"
            caption="Request payment"
            onPress={() => create("invoice")}
          />
        </View>
      </Rise>

      {empty ? (
        <>
          <Rise order={2} on={entrance}>
            <Card style={{ gap: 10, padding: 22 }}>
              <Txt v="headline">{"Your first receipt,\nin ten seconds."}</Txt>
              <Txt v="secondary" color={colors.inkSecondary}>
                Add what they bought, pick a theme, and send it straight to
                WhatsApp. No account needed.
              </Txt>
            </Card>
          </Rise>
          {needsPayout ? (
            <View>
              <SectionHeader title="Finish setting up" />
              <Group>
                <ListRow
                  icon={Landmark}
                  title="Add your payout details"
                  subtitle="Bank account, IBAN or payment link"
                  onPress={() => router.push("/payout")}
                />
              </Group>
            </View>
          ) : null}
        </>
      ) : (
        <>
          <Rise order={2} on={entrance}>
            <View>
              <SectionHeader
                title="Recent"
                aside="See all"
                onAside={() => router.push("/documents")}
              />
              <Group>
                {recent.map((d) => {
                  const row = docRow(d, base, () =>
                    router.push(`/doc/${d.id}`),
                  );
                  return (
                    <ListRow
                      key={d.id}
                      {...row}
                      avatar={{ name: row.avatar!.name, rich: true }}
                    />
                  );
                })}
              </Group>
            </View>
          </Rise>
          {regulars.length ? (
            <Rise order={3} on={entrance}>
              <QuickBill
                clients={regulars}
                onBill={(id) =>
                  create(
                    regulars.find((r) => r.id === id)?.lastKind ?? "invoice",
                    id,
                  )
                }
                onAdd={() => router.push("/client")}
              />
            </Rise>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  workspace: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingLeft: 9,
    paddingRight: 14,
    borderRadius: radius.pill,
  },
  pair: { flexDirection: "row", gap: GAP },
  remind: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
