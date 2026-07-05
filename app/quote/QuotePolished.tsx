"use client";

import BetBasisBanner from "@/app/components/BetBasisBanner";
import AiThinkingOverlay, { type AiFlowId } from "@/app/components/AiThinkingOverlay";
import { caseById, chokepointsFor, L } from "@/app/lib/cases";
import { useLang, useT } from "@/app/lib/i18n";
import { useLiveChokepoints } from "@/app/lib/markets";
import { buildRiskModel, fmtMoney, fmtMoneyLong, fmtPct } from "@/app/lib/risk";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useCallback } from "react";

function QuoteInner() {
  const t = useT();
  const { lang } = useLang();
  const params = useSearchParams();
  const caseId = params.get("case") ?? "valparaiso-copper";
  const case_ = caseById(caseId);
  const baseChokepoints = useMemo(() => chokepointsFor(case_), [case_.id]);
  const { chokepoints } = useLiveChokepoints(baseChokepoints);
  const risk = useMemo(() => buildRiskModel(case_, chokepoints), [case_, chokepoints]);
  const [aiFlow, setAiFlow] = useState<AiFlowId | null>(null);
  const [navigateTo, setNavigateTo] = useState<string | null>(null);

  const handleAiDone = useCallback(() => {
    const target = navigateTo;
    setAiFlow(null);
    setNavigateTo(null);
    if (target) {
      window.location.href = target;
    }
  }, [navigateTo]);

  function triggerAiClick(target: string, flow: AiFlowId) {
    return (e: React.MouseEvent) => {
      e.preventDefault();
      setNavigateTo(target);
      setAiFlow(flow);
    };
  }

  const title = cleanText(L(case_.title, case_.titleEn, lang));
  const cargo = cleanText(L(case_.cargo, case_.cargoEn, lang));
  const holder = cleanText(case_.buyerEn ?? case_.policyHolder?.partyName ?? L(case_.buyer, case_.buyerEn, lang));
  const premiumRate = risk.recommendedCoverageUsd
    ? (risk.premiumUsd / risk.recommendedCoverageUsd) * 100
    : 0;
  const payoutMultiple = risk.premiumUsd
    ? risk.recommendedCoverageUsd / risk.premiumUsd
    : 0;
  const expectedLossShare = risk.recommendedCoverageUsd
    ? Math.min(100, (risk.expectedLossUsd / risk.recommendedCoverageUsd) * 100)
    : 0;
  const contractLoss = case_.contractPenaltyPerDayUsd;
  const realLoss = case_.internalLossPerDayUsd ?? contractLoss;
  const protectionGap = Math.max(0, risk.recommendedCoverageUsd - risk.expectedLossUsd);

  return (
    <>
      {aiFlow && <AiThinkingOverlay flowId={aiFlow} onDone={handleAiDone} />}
      <div className="min-h-screen flex flex-col">
        <div className="px-4 sm:px-6 pt-4 max-w-7xl mx-auto w-full">
          <nav className="flex items-center justify-between gap-3 flex-wrap text-[11px]">
            <div className="flex items-center gap-2 text-faint">
              <Link href="/" className="hover:text-accent">{t("录入", "INTAKE")}</Link>
              <span>/</span>
              <Link href={`/map?case=${case_.id}`} className="hover:text-accent">{t("地图", "MAP")}</Link>
              <span>/</span>
              <span className="text-text font-semibold">{t("报价", "QUOTE")}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-2 text-faint tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-green pulse-dot" />
                {t("实时价格锁定", "LIVE PRICE LOCK")}
              </span>
              <a
                href={`/split?case=${case_.id}`}
                onClick={triggerAiClick(`/split?case=${case_.id}`, "quote-to-split")}
                className="btn-navy px-4 py-2 text-[11px] tracking-widest inline-block"
              >
                {t("查看拆单", "REVIEW SPLIT")}
              </a>
            </div>
          </nav>
        </div>

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-7xl mx-auto w-full">
          <section className="panel-raised overflow-hidden">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="p-5 sm:p-6 lg:p-7 border-b lg:border-b-0 lg:border-r border-line">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="badge-kicker">{t("参数化报价", "Parametric Quote")}</span>
                  <StatusPill tone="green">{t("实时概率", "Live odds")}</StatusPill>
                  <StatusPill>{case_.currency}</StatusPill>
                </div>
                <h1 className="mt-4 text-3xl md:text-5xl leading-tight font-semibold text-text max-w-4xl">
                  {title}
                </h1>
                <p className="mt-3 text-sm text-dim leading-relaxed max-w-3xl">
                  {t(
                    "延误保障按货运经济性、实时通道风险概率和独立验证的到港数据定价。本报价赔付时间损失，而不是货损。",
                    "Delay cover sized against shipment economics, live chokepoint odds, and independently verified arrival data. The quote pays on time loss, not cargo damage.",
                  )}
                </p>

                <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <QuoteMetric label={t("扰动概率", "Disruption odds")} value={fmtPct(risk.combinedDisruptionProb, 1)} tone="accent" />
                  <QuoteMetric label={t("P90 延误", "P90 delay")} value={`${risk.p90DelayDays}${t("天", "d")}`} />
                  <QuoteMetric label={t("报价费率", "Quote rate")} value={`${premiumRate.toFixed(2)}%`} />
                  <QuoteMetric label={t("赔付速度", "Payout speed")} value="<72h" tone="green" />
                </div>
              </div>

              <aside className="p-5 sm:p-6 lg:p-7 bg-panel-2/50 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-[10px] text-faint tracking-widest">{t("应付保费", "PREMIUM DUE")}</div>
                  <div className="mt-2 text-4xl md:text-5xl text-amber font-semibold tabular-nums leading-none">
                    {fmtMoney(risk.premiumUsd, case_.currency)}
                  </div>
                  <div className="mt-4 grid gap-2 text-[11px]">
                    <InfoRow label={t("保障限额", "Coverage limit")} value={fmtMoneyLong(risk.recommendedCoverageUsd, case_.currency)} tone="accent" />
                    <InfoRow label={t("期望损失", "Expected loss")} value={fmtMoney(risk.expectedLossUsd, case_.currency)} tone="red" />
                    <InfoRow label={t("保障缓冲", "Protection buffer")} value={fmtMoney(protectionGap, case_.currency)} tone="green" />
                    <InfoRow label={t("赔付倍数", "Payout multiple")} value={`${payoutMultiple.toFixed(1)}x`} tone="accent" />
                  </div>
                </div>
                <a
                  href={`/split?case=${case_.id}`}
                  onClick={triggerAiClick(`/split?case=${case_.id}`, "quote-to-split")}
                  className="btn-amber w-full py-3 text-sm tracking-widest text-center inline-block"
                >
                  {t("确认报价", "BIND QUOTE")}
                </a>
              </aside>
            </div>
          </section>

          <section className="mt-4">
            <BetBasisBanner case_={case_} />
          </section>

          <section className="mt-4 grid grid-cols-12 gap-4">
            <div className="col-span-12 xl:col-span-8 flex flex-col gap-4">
              <div className="panel-raised p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="badge-kicker">{t("风险曲线", "Risk Curve")}</div>
                    <p className="mt-2 text-sm text-dim max-w-2xl">
                      {t(
                        "报价围绕迟到曲线校准。触发阶梯从合同缓冲期之后开始，并在建议保障限额处封顶。",
                        "The quote is calibrated around a late-arrival curve. The trigger ladder starts after the contractual buffer and caps at the recommended limit.",
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-faint tracking-widest">{t("期望损失占比", "EXPECTED LOSS SHARE")}</div>
                    <div className="mt-1 text-2xl text-navy font-semibold tabular-nums">
                      {expectedLossShare.toFixed(0)}%
                    </div>
                  </div>
                </div>
                <DelayHistogram
                  p50={risk.p50DelayDays}
                  p90={risk.p90DelayDays}
                  p99={risk.p99DelayDays}
                  buffer={case_.bufferDays}
                  bufferLabel={t("缓冲", "Buffer")}
                  dayUnit={t("天", "d")}
                  dayTitle={t("天", "days")}
                />
              </div>

              <div className="panel-raised overflow-hidden">
                <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3 flex-wrap">
                  <div className="badge-kicker">{t("赔付触发条件", "Payout Triggers")}</div>
                  <span className="text-[10px] text-faint tracking-widest">{t("AIS + 港口到达已确认", "AIS + PORT ARRIVAL CONFIRMED")}</span>
                </div>
                <div className="divide-y divide-[var(--line)]">
                  {risk.triggers.map((trigger) => (
                    <div key={trigger.code} className="grid md:grid-cols-[160px_1fr_170px_130px] gap-2 md:gap-4 px-4 py-3 text-[11px] items-center">
                      <div className="text-navy font-semibold tracking-widest">{trigger.code}</div>
                      <div>
                        <div className="text-text">{cleanText(trigger.threshold)}</div>
                        <div className="text-faint mt-0.5">{cleanText(trigger.description)}</div>
                      </div>
                      <div className="text-faint">{cleanText(trigger.source)}</div>
                      <div className="md:text-right text-green font-semibold tabular-nums">
                        {fmtMoney(trigger.payoutUsd, case_.currency)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="col-span-12 xl:col-span-4 flex flex-col gap-4">
              <div className="panel-raised p-4 sm:p-5">
                <div className="badge-kicker">{t("航次经济性", "Voyage Economics")}</div>
                <div className="mt-4 space-y-3 text-[11px]">
                  <InfoRow label={t("投保方", "Policy holder")} value={holder} />
                  <InfoRow label={t("航线", "Route")} value={`${case_.origin.name} -> ${case_.destination.name}`} />
                  <InfoRow label={t("货物", "Cargo")} value={cargo} />
                  <InfoRow label={t("货值", "Shipment value")} value={fmtMoneyLong(case_.cargoValueUsd, case_.currency)} tone="accent" />
                  <InfoRow label={t("运输计划", "Transit plan")} value={`${case_.etd} -> ${case_.eta}`} />
                  <InfoRow label={t("合同违约金 / 天", "Contract LD / day")} value={fmtMoney(contractLoss, case_.currency)} />
                  <InfoRow label={t("真实损失 / 天", "Real loss / day")} value={fmtMoney(realLoss, case_.currency)} tone="amber" />
                </div>
              </div>

              <div className="panel-raised p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="badge-kicker">{t("保费用途", "Premium Use")}</div>
                  <span className="text-[10px] text-faint tracking-widest">{t("透明拆分", "TRANSPARENT SPLIT")}</span>
                </div>
                <div className="mt-4 h-8 w-full flex overflow-hidden border border-line rounded-sm">
                  <AllocationSegment width={58} color="var(--primary)" label="58%" />
                  <AllocationSegment width={22} color="var(--accent)" label="22%" />
                  <AllocationSegment width={15} color="var(--accent-2)" label="15%" />
                  <AllocationSegment width={5} color="var(--text-faint)" label="5%" />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                  <Legend color="var(--primary)" label={t("预测市场", "Prediction markets")} value="58%" />
                  <Legend color="var(--accent)" label={t("衍生品", "Derivatives")} value="22%" />
                  <Legend color="var(--accent-2)" label={t("再保险", "Reinsurance")} value="15%" />
                  <Legend color="var(--text-faint)" label={t("自留 + 费用", "Retained + fees")} value="5%" />
                </div>
              </div>

              <div className="panel p-4 text-[11px] text-dim leading-relaxed">
                <div className="badge-kicker mb-3">{t("为什么是这张保单", "Why This Policy")}</div>
                <p>
                  {t(
                    "传统货运险保障货物物理损坏。本报价保障货物迟到造成的经营损失: 闲置产能、融资成本、滞期费和违约金。",
                    "Traditional cargo cover protects physical damage. This quote protects the operating loss created by late cargo: idle capacity, financing cost, demurrage, and penalties.",
                  )}
                </p>
                <p className="mt-2">
                  {t(
                    "一旦数据源确认延误达到阈值，赔付自动触发。触发后不需要理赔员叙述。",
                    "Payouts are automatic once the delay threshold is confirmed by the data sources. No adjuster narrative is needed after the trigger is hit.",
                  )}
                </p>
              </div>
            </aside>
          </section>
        </main>

        <footer className="px-4 sm:px-6 py-3 border-t border-line text-[10px] text-faint tracking-widest">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <span>{t("PreHedge 演示报价 - 非已绑定保单", "PreHedge demo quote - not a bound policy")}</span>
            <span>{t("报价锁定: 15:00 - 模拟市场数据", "Quote lock: 15:00 - simulated market data")}</span>
          </div>
        </footer>
      </div>
    </>
  );
}

function cleanText(value: string) {
  return value
    .replaceAll("\u7e5a", "-")
    .replace(/\?\?/g, "->")
    .replace(/\s+/g, " ")
    .trim();
}

function StatusPill({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "green" }) {
  return (
    <span
      className={`px-2 py-1 border text-[10px] tracking-widest ${
        tone === "green" ? "border-green-dim/60 bg-green/10 text-green" : "border-line text-faint"
      }`}
    >
      {children}
    </span>
  );
}

function QuoteMetric({
  label,
  value,
  tone = "text",
}: {
  label: string;
  value: string;
  tone?: "text" | "accent" | "green";
}) {
  const toneClass = tone === "accent" ? "text-navy" : tone === "green" ? "text-green" : "text-text";
  return (
    <div className="border border-line bg-panel-2/45 px-3 py-3 min-h-[84px] flex flex-col justify-between">
      <div className="text-[9px] text-faint tracking-widest">{label}</div>
      <div className={`text-2xl font-semibold tabular-nums leading-tight ${toneClass}`}>{value}</div>
    </div>
  );
}

function InfoRow({
  label,
  value,
  tone = "dim",
}: {
  label: string;
  value: string;
  tone?: "dim" | "accent" | "green" | "red" | "amber";
}) {
  const toneClass =
    tone === "accent"
      ? "text-navy font-semibold"
      : tone === "green"
      ? "text-green"
      : tone === "red"
      ? "text-red"
      : tone === "amber"
      ? "text-amber"
      : "text-dim";
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-faint shrink-0">{label}</span>
      <span className={`${toneClass} tabular-nums text-right min-w-0 break-words`}>{value}</span>
    </div>
  );
}

function DelayHistogram({
  p50,
  p90,
  p99,
  buffer,
  bufferLabel,
  dayUnit,
  dayTitle,
}: {
  p50: number;
  p90: number;
  p99: number;
  buffer: number;
  bufferLabel: string;
  dayUnit: string;
  dayTitle: string;
}) {
  const maxDay = Math.max(45, p99 + 8);
  return (
    <div className="mt-5">
      <div className="h-44 flex items-end gap-1 border-b border-line/80 pb-2">
        {Array.from({ length: 36 }, (_, i) => {
          const day = Math.round((i / 35) * maxDay);
          const center = Math.max(buffer + 4, p90 * 0.72);
          const spread = Math.max(18, p99);
          const height = Math.max(7, Math.exp(-Math.pow(day - center, 2) / spread) * 100);
          const className =
            day >= p99 ? "bg-red/70" : day >= p90 ? "bg-amber/70" : day >= buffer ? "bg-primary/70" : "bg-panel-2";
          return (
            <div key={i} className="flex-1 flex items-end h-full">
              <div className={`w-full rounded-t-sm ${className}`} style={{ height: `${height}%` }} title={`${day} ${dayTitle}`} />
            </div>
          );
        })}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-[10px]">
        <ScalePoint label={bufferLabel} value={`${buffer}${dayUnit}`} />
        <ScalePoint label="P50" value={`${p50}${dayUnit}`} tone="accent" />
        <ScalePoint label="P90" value={`${p90}${dayUnit}`} tone="amber" />
        <ScalePoint label="P99" value={`${p99}${dayUnit}`} tone="red" />
      </div>
    </div>
  );
}

function ScalePoint({ label, value, tone = "dim" }: { label: string; value: string; tone?: "dim" | "accent" | "amber" | "red" }) {
  const cls = tone === "accent" ? "text-navy" : tone === "amber" ? "text-amber" : tone === "red" ? "text-red" : "text-dim";
  return (
    <div className="border border-line bg-panel-2/35 px-3 py-2">
      <div className="text-faint tracking-widest">{label}</div>
      <div className={`mt-1 text-lg font-semibold tabular-nums ${cls}`}>{value}</div>
    </div>
  );
}

function AllocationSegment({ width, color, label }: { width: number; color: string; label: string }) {
  return (
    <div
      className="h-full flex items-center justify-center text-[10px] text-white font-semibold tabular-nums"
      style={{ width: `${width}%`, background: color }}
    >
      {width >= 10 ? label : ""}
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: color }} />
      <span className="text-dim truncate">{label}</span>
      <span className="text-faint ml-auto tabular-nums">{value}</span>
    </div>
  );
}

export default function QuotePolished() {
  const t = useT();
  return (
    <Suspense fallback={<div className="p-8 text-faint">{t("报价加载中...", "Initializing quote...")}</div>}>
      <QuoteInner />
    </Suspense>
  );
}