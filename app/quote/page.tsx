"use client";
export { default } from "./QuotePolished";
import BetBasisBanner from "@/app/components/BetBasisBanner";
import CoverageViz from "@/app/components/CoverageViz";
import InsureButton from "@/app/components/InsureButton";
import PlainLanguage from "@/app/components/PlainLanguage";
import ScenarioPanel from "@/app/components/ScenarioPanel";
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
  const title = L(case_.title, case_.titleEn, lang);
  const ccy = case_.currency;
  const premiumRate = ((risk.premiumUsd / risk.recommendedCoverageUsd) * 100).toFixed(2);
  const payoutMultiple = (risk.recommendedCoverageUsd / risk.premiumUsd).toFixed(1);
  const netProtectedUsd = Math.max(0, risk.recommendedCoverageUsd - risk.expectedLossUsd);

  return (
    <>
      {aiFlow && <AiThinkingOverlay flowId={aiFlow} onDone={handleAiDone} />}
      <div className="min-h-screen flex flex-col">
        <div className="px-6 pt-4 flex items-center justify-between flex-wrap gap-2 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-3 text-[11px]">
            <Link href="/" className="text-faint hover:text-navy">
              {t("录入", "INTAKE")}
            </Link>
            <span className="text-faint">/</span>
            <Link href={`/map?case=${case_.id}`} className="text-faint hover:text-navy">
              {t("地图", "MAP")}
            </Link>
            <span className="text-faint">/</span>
            <span className="text-navy font-medium">{t("报价", "QUOTE")}</span>
            <span className="text-faint">· {title}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-[10px] text-faint tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green pulse-dot" />
              {t("报价锁定 · 剩余 15:00", "QUOTE LOCKED · 15:00 remaining")}
            </div>
            <a
              href={`/split?case=${case_.id}`}
              onClick={triggerAiClick(`/split?case=${case_.id}`, "quote-to-split")}
              className="btn-navy px-4 py-1.5 text-xs tracking-widest inline-block"
            >
              {t("下一步 · 拆分 →", "NEXT · SPLIT →")}
            </a>
          </div>
        </div>

        <div className="px-6 mt-4 max-w-7xl mx-auto w-full">
          <section className="panel-raised overflow-hidden">
            <div className="grid lg:grid-cols-[1.35fr_0.65fr]">
              <div className="p-5 md:p-6 border-b lg:border-b-0 lg:border-r border-line">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="badge-kicker">{t("PARAMETRIC QUOTE", "PARAMETRIC QUOTE")}</div>
                  <span className="px-2 py-1 border border-green-dim/50 bg-green/10 text-green text-[10px] tracking-widest">
                    {t("LIVE", "LIVE")}
                  </span>
                  <span className="px-2 py-1 border border-line text-faint text-[10px] tracking-widest">
                    {case_.currency}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl md:text-4xl leading-tight font-semibold text-text max-w-3xl">
                  {title}
                </h1>
                <p className="mt-2 text-sm text-dim leading-relaxed max-w-3xl">
                  {t(
                    "Quote is built from live chokepoint odds, shipment value, delay penalties, and oracle-confirmed arrival timestamps.",
                    "Quote is built from live chokepoint odds, shipment value, delay penalties, and oracle-confirmed arrival timestamps.",
                  )}
                </p>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
                  <QuoteMetric label={t("ODDS", "ODDS")} value={fmtPct(risk.combinedDisruptionProb, 1)} tone="navy" />
                  <QuoteMetric label={t("P90 DELAY", "P90 DELAY")} value={`${risk.p90DelayDays}d`} />
                  <QuoteMetric label={t("RATE", "RATE")} value={`${premiumRate}%`} />
                  <QuoteMetric label={t("PAYOUT SPEED", "PAYOUT SPEED")} value="<72h" tone="green" />
                </div>
              </div>
              <div className="p-5 md:p-6 bg-panel-2/45 flex flex-col justify-between gap-5">
                <div>
                  <div className="text-[10px] text-faint tracking-widest">{t("应付保费", "PREMIUM DUE")}</div>
                  <div className="mt-1 text-4xl text-amber font-semibold tabular-nums leading-none">
                    {fmtMoney(risk.premiumUsd, ccy)}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <Row k={t("Coverage", "Coverage")} v={fmtMoneyLong(risk.recommendedCoverageUsd, ccy)} tone="navy" />
                    <Row k={t("Multiple", "Multiple")} v={`${payoutMultiple}x`} tone="green" />
                    <Row k={t("Expected loss", "Expected loss")} v={fmtMoney(risk.expectedLossUsd, ccy)} tone="red" />
                    <Row k={t("Buffer", "Buffer")} v={fmtMoney(netProtectedUsd, ccy)} tone="navy" />
                  </div>
                </div>
                <a
                  href={`/split?case=${case_.id}`}
                  onClick={triggerAiClick(`/split?case=${case_.id}`, "quote-to-split")}
                  className="btn-amber w-full py-3 text-sm tracking-widest text-center inline-block"
                >
                  {t("确认报价", "BIND QUOTE")}
                </a>
              </div>
            </div>
          </section>
        </div>

        <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
          <BetBasisBanner case_={case_} />
        </div>

        {/* Quote Lock Timer - prominent box */}
        <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
          <div className="panel border-accent/70 px-4 py-3 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-2 h-2 rounded-full bg-accent pulse-dot" />
              <div className="badge-kicker">{t("报价锁定", "QUOTE LOCKED")}</div>
            </div>
            <div className="h-8 w-px bg-line hidden sm:block" />
            <div className="flex items-baseline gap-2">
              <div className="text-2xl text-navy font-semibold tabular-nums">15:00</div>
              <div className="text-[10px] text-faint tracking-widest">{t("剩余时间", "TIME REMAINING")}</div>
            </div>
            <div className="flex-1" />
            <div className="text-[10px] text-faint leading-relaxed">
              {t("报价有效期 · 数据来源 Polymarket · Kalshi", "Quote valid · Data from Polymarket · Kalshi")}
            </div>
          </div>
        </div>

        <main className="flex-1 grid grid-cols-12 gap-4 px-6 py-4 max-w-7xl mx-auto w-full">
          {/* Left column - Policy basics & charts */}
          <section className="col-span-12 lg:col-span-3 flex flex-col gap-4">
            <div className="panel-raised p-4">
              <div className="badge-kicker mb-2">{t("航次概览", "VOYAGE SUMMARY")}</div>
              <div className="text-xs text-text font-semibold mb-1">{title}</div>
              <div className="text-[10px] text-faint mb-3">{case_.subtitle}</div>
              <div className="space-y-2 text-[11px]">
                <Row k={t("货值", "VALUE")} v={fmtMoneyLong(case_.cargoValueUsd, case_.currency)} tone="navy" />
                <Row k={t("出事概率", "ODDS")} v={fmtPct(risk.combinedDisruptionProb, 1)} tone="navy" />
                <Row k={t("P90 延误", "P90 DELAY")} v={`${risk.p90DelayDays} ${t("天", "days")}`} tone="navy" />
                <Row k={t("期望损失", "Expected loss")} v={fmtMoney(risk.expectedLossUsd, case_.currency)} tone="red" />
                <Row k={t("建议保额", "Coverage")} v={fmtMoneyLong(risk.recommendedCoverageUsd, case_.currency)} tone="navy" />
                <Row k={t("预估保费", "Premium")} v={fmtMoney(risk.premiumUsd, case_.currency)} tone="green" />
              </div>
            </div>

            <PlainLanguage case_={case_} risk={risk} />

            {case_.scenarios && case_.scenarios.length > 0 && (
              <ScenarioPanel case_={case_} />
            )}

            <CoverageViz case_={case_} risk={risk} />
          </section>

          {/* Center column - Trigger table */}
          <section className="col-span-12 lg:col-span-6 flex flex-col gap-4">
            {/* Delay Distribution Graph */}
            <div className="panel-raised p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="badge-kicker">{t("延误分布 · 概率密度", "DELAY DISTRIBUTION · PDF")}</div>
                <div className="text-[10px] text-faint">{t("基于蒙特卡洛模拟", "Monte Carlo simulation")}</div>
              </div>
              <div className="h-32 flex items-end gap-px">
                {Array.from({ length: 40 }, (_, i) => {
                  const day = i * 2;
                  const height = Math.exp(-Math.pow(day - 15, 2) / 200) * 100;
                  const isTriggerZone = day >= 10 && day < 20;
                  const isMaxZone = day >= 30;
                  return (
                    <div
                      key={i}
                      className={`flex-1 rounded-t-sm transition-all ${
                        isMaxZone ? "bg-red/60" : isTriggerZone ? "bg-amber/50" : "bg-primary/40"
                      }`}
                      style={{ height: `${Math.max(4, height)}%` }}
                      title={`Day ${day}: ${(height / 100 * 100).toFixed(1)}%`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between mt-2 text-[9px] text-faint">
                <span>0d</span>
                <span className="text-amber">→ 10d (触发)</span>
                <span className="text-red">→ 30d (封顶)</span>
                <span>80d</span>
              </div>
            </div>

            <div className="panel-raised">
              <div className="px-4 py-2.5 border-b border-line flex items-center justify-between">
                <div className="badge-kicker">
                  {t("赔付触发器 · 由预言机自动确认", "PAYOUT TRIGGERS · oracle-confirmed")}
                </div>
                <div className="text-[10px] text-faint">
                  {t("两源独立交叉确认", "Two-source cross-verified")}
                </div>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {risk.triggers.map((tg) => (
                  <div
                    key={tg.code}
                    className="grid grid-cols-1 md:grid-cols-12 items-start md:items-center px-4 py-3 gap-2 md:gap-3 text-[11px]"
                  >
                    <div className="md:col-span-3 text-navy tracking-widest font-medium">{tg.code}</div>
                    <div className="md:col-span-5 text-dim">{tg.description}</div>
                    <div className="md:col-span-2 text-[10px] text-faint">{tg.source}</div>
                    <div className="md:col-span-2 md:text-right text-navy tabular-nums font-medium">
                      {t("赔 ", "Pay ")}
                      {fmtMoney(tg.payoutUsd, case_.currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right column - Action & info */}
          <aside className="col-span-12 lg:col-span-3 flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
            <InsureButton risk={risk} caseId={case_.id} currency={case_.currency} />

            <div className="panel-raised p-4">
              <div>
                <div className="text-[10px] text-faint mb-1.5 tracking-wider">{t("保费构成", "PREMIUM BREAKDOWN")}</div>
                <div className="h-4 w-full flex overflow-hidden rounded-sm border border-line">
                  <div className="bg-primary flex items-center justify-center text-[8px] text-bg font-semibold" style={{ width: "30%" }}>
                    30%
                  </div>
                  <div className="bg-accent flex items-center justify-center text-[8px] text-bg font-semibold" style={{ width: "50%" }}>
                    50%
                  </div>
                  <div className="bg-accent-2 flex items-center justify-center text-[8px] text-bg font-semibold" style={{ width: "20%" }}>
                    20%
                  </div>
                </div>
                <div className="flex justify-between mt-1 text-[9px] text-faint">
                  <span>Prediction Markets</span>
                  <span>Derivatives</span>
                  <span>Reinsurance</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[9px]">
                  <div className="text-center">
                    <div className="text-primary font-semibold">{fmtMoney(Math.round(risk.premiumUsd * 0.3), ccy)}</div>
                    <div className="text-faint">Polymarket</div>
                  </div>
                  <div className="text-center">
                    <div className="text-accent font-semibold">{fmtMoney(Math.round(risk.premiumUsd * 0.5), ccy)}</div>
                    <div className="text-faint">Baltic + ICE</div>
                  </div>
                  <div className="text-center">
                    <div className="text-accent-2 font-semibold">{fmtMoney(Math.round(risk.premiumUsd * 0.2), ccy)}</div>
                    <div className="text-faint">Swiss Re</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel-raised p-4 text-[11px] text-dim leading-relaxed">
              <div className="badge-kicker mb-2">
                {t("为什么需要这张保单", "WHY THIS POLICY")}
              </div>
              <p>
                {t("传统货运险只管「", "Traditional cargo cover only handles ")}
                <span className="text-faint">
                  {t("货物物理损坏", "physical damage to cargo")}
                </span>
                {t("」。大多数情况下, ", ". Most of the time ")}
                <span className="text-navy font-semibold">{t("时间损失", "time loss")}</span>
                {t(
                  "是不赔的 — 而时间损失才是你实际的生意损失。",
                  " is not covered — and time loss IS the actual business loss.",
                )}
              </p>
              <p className="mt-2">
                {t("这张保单按", "This policy pays on ")}
                <span className="text-navy font-semibold">{t("时间戳", "timestamps")}</span>
                {t(
                  "赔, 不按定损单赔。触发器一响, 72 小时内到账。",
                  ", not adjuster reports. When a trigger fires, money lands within 72 hours.",
                )}
              </p>
            </div>
          </aside>
        </main>

        {/* Footer bar with 5 equal sections */}
        <div className="px-6 mt-4 max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="panel p-2 text-center">
              <div className="text-[9px] text-faint">{t("免责声明", "DISCLAIMER")}</div>
              <div className="text-[10px] text-dim mt-0.5">Demo only</div>
            </div>
            <div className="panel p-2 text-center">
              <div className="text-[9px] text-faint">{t("实时数据", "LIVE DATA")}</div>
              <div className="text-[10px] text-green mt-0.5">● Active</div>
            </div>
            <div className="panel p-2 text-center">
              <div className="text-[9px] text-faint">{t("AIS 监控", "AIS MONITOR")}</div>
              <div className="text-[10px] text-dim mt-0.5">Tracking</div>
            </div>
            <div className="panel p-2 text-center">
              <div className="text-[9px] text-faint">{t("双源确认", "DUAL SOURCE")}</div>
              <div className="text-[10px] text-accent mt-0.5">Verified</div>
            </div>
            <div className="panel p-2 text-center">
              <div className="text-[9px] text-faint">{t("到期时钟", "EXPIRY")}</div>
              <div className="text-[10px] text-amber mt-0.5">15:00</div>
            </div>
          </div>
        </div>

        <footer className="px-6 py-3 mt-4 border-t border-line text-[10px] text-faint tracking-widest flex items-center justify-between max-w-7xl mx-auto w-full">
          <div>PreHedge · {t("演示版本 · 非实际保单", "DEMO build · not a bound policy")}</div>
          <div>{t("数字为模拟 · 仅用于黑客松展示", "Numbers simulated · hackathon showcase only")}</div>
        </footer>
      </div>
    </>
  );
}

function QuoteMetric({
  label,
  value,
  tone = "dim",
}: {
  label: string;
  value: string;
  tone?: "dim" | "navy" | "green";
}) {
  const cls =
    tone === "navy" ? "text-navy" : tone === "green" ? "text-green" : "text-text";
  return (
    <div className="border border-line bg-panel-2/45 px-3 py-2 min-h-[72px] flex flex-col justify-between">
      <div className="text-[9px] text-faint tracking-widest">{label}</div>
      <div className={`text-xl font-semibold tabular-nums ${cls}`}>{value}</div>
    </div>
  );
}

function Row({ k, v, tone }: { k: string; v: string; tone?: "navy" | "red" | "green" | "accent" }) {
  const cls =
    tone === "navy" ? "text-navy font-semibold" : tone === "red" ? "text-red" : tone === "green" ? "text-green" : "text-dim";
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-faint">{k}</span>
      <span className={`${cls} tabular-nums`}>{v}</span>
    </div>
  );
}

function Stat({ k, v, tone }: { k: string; v: string; tone?: "navy" | "red" }) {
  const cls = tone === "navy" ? "text-navy font-semibold" : tone === "red" ? "text-red" : "text-dim";
  return (
    <div>
      <div className="text-[10px] text-faint tracking-widest">{k}</div>
      <div className={`text-lg ${cls} tabular-nums`}>{v}</div>
    </div>
  );
}

export function LegacyQuotePage() {
  const t = useT();
  return (
    <Suspense fallback={<div className="p-8 text-faint">{t("初始化中…", "initializing…")}</div>}>
      <QuoteInner />
    </Suspense>
  );
}