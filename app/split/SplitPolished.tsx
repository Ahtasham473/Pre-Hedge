"use client";

import BetBasisBanner from "@/app/components/BetBasisBanner";
import { caseById, chokepointsFor } from "@/app/lib/cases";
import { useLang, useT } from "@/app/lib/i18n";
import { useLiveChokepoints } from "@/app/lib/markets";
import { buildRiskModel, fmtMoney, fmtMoneyLong, fmtPct } from "@/app/lib/risk";
import { buildSplit, scenariosFor } from "@/app/lib/split";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

function SplitInner() {
  const t = useT();
  const { lang } = useLang();
  const params = useSearchParams();
  const caseId = params.get("case") ?? "valparaiso-copper";
  const case_ = caseById(caseId);
  const baseChokepoints = useMemo(() => chokepointsFor(case_), [case_.id]);
  const { chokepoints } = useLiveChokepoints(baseChokepoints);
  const risk = useMemo(() => buildRiskModel(case_, chokepoints), [case_, chokepoints]);
  const legs = useMemo(() => buildSplit(case_, chokepoints, risk), [case_, chokepoints, risk]);
  const scenarios = useMemo(() => scenariosFor(case_, chokepoints, legs), [case_, chokepoints, legs]);

  const [filledCount, setFilledCount] = useState(0);
  const [scenarioIdx, setScenarioIdx] = useState(0);

  useEffect(() => {
    setFilledCount(0);
    let next = 0;
    const timer = setInterval(() => {
      next += 1;
      setFilledCount(Math.min(next, legs.length));
      if (next >= legs.length) clearInterval(timer);
    }, 340);
    return () => clearInterval(timer);
  }, [legs.length]);

  const totalPremium = legs.reduce((sum, leg) => sum + leg.notionalUsd, 0);
  const totalPayout = legs.reduce((sum, leg) => sum + leg.payoutIfHitUsd, 0);
  const allFilled = filledCount >= legs.length;
  const progressPct = Math.round((filledCount / Math.max(1, legs.length)) * 100);
  const scenario = scenarios[Math.min(scenarioIdx, scenarios.length - 1)];
  const hitLegs = scenario.hitLegIds;
  const scenarioPayout = legs
    .filter((leg) => hitLegs.includes(leg.id))
    .reduce((sum, leg) => sum + leg.payoutIfHitUsd, 0);
  const scenarioPnl = scenarioPayout - totalPremium;
  const sortedLegs = [...legs].sort((a, b) => b.notionalUsd - a.notionalUsd);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="px-4 sm:px-6 pt-4 max-w-7xl mx-auto w-full">
        <nav className="flex items-center justify-between gap-3 flex-wrap text-[11px]">
          <div className="flex items-center gap-2 text-faint">
            <Link href="/" className="hover:text-accent">{t("录入", "INTAKE")}</Link>
            <span>/</span>
            <Link href={`/map?case=${case_.id}`} className="hover:text-accent">{t("地图", "MAP")}</Link>
            <span>/</span>
            <Link href={`/quote?case=${case_.id}`} className="hover:text-accent">{t("报价", "QUOTE")}</Link>
            <span>/</span>
            <span className="text-text font-semibold">{t("拆分", "SPLIT")}</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-glass px-3 py-2 text-[10px] tracking-widest">
              {t("导出报告", "EXPORT REPORT")}
            </button>
            <button type="button" className="btn-navy px-3 py-2 text-[10px] tracking-widest">
              {t("查看保单", "VIEW POLICY")}
            </button>
          </div>
        </nav>
      </div>

      <main className="flex-1 px-4 sm:px-6 py-5 max-w-7xl mx-auto w-full">
        <section className="panel-raised overflow-hidden">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_420px]">
            <div className="p-5 sm:p-6 lg:p-7 border-b lg:border-b-0 lg:border-r border-line">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge-kicker">{t("执行拆单", "Execution Split")}</span>
                <StatusPill tone={allFilled ? "green" : "amber"}>
                  {allFilled ? t("保单已生效", "Policy active") : t("订单路由中", "Routing orders")}
                </StatusPill>
              </div>
              <h1 className="mt-4 text-3xl md:text-5xl leading-tight font-semibold text-text">
                {t(`保费已路由到 ${legs.length} 条对冲腿`, `Premium routed into ${legs.length} hedging legs`)}
              </h1>
              <p className="mt-3 text-sm text-dim leading-relaxed max-w-3xl">
                {t(
                  "保费被拆分到预测市场、衍生品覆盖、再保险、自留资本和固定数据预言机成本。",
                  "The premium is split across prediction markets, derivative overlays, reinsurance, retained capital, and fixed data-oracle costs.",
                )}
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-[10px] text-faint tracking-widest">
                  <span>{t(`${filledCount} / ${legs.length} 笔头寸已成交`, `${filledCount} / ${legs.length} POSITIONS FILLED`)}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="mt-2 h-3 border border-line bg-panel-2 overflow-hidden rounded-sm">
                  <div
                    className="h-full bg-gradient-to-r from-primary via-accent to-accent-2 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-px bg-line">
              <ExecMetric label={t("保费", "Premium")} value={fmtMoney(totalPremium)} />
              <ExecMetric label={t("最高赔付", "Max payout")} value={fmtMoneyLong(totalPayout)} tone="green" />
              <ExecMetric label={t("情景盈亏", "Scenario P&L")} value={signedMoney(scenarioPnl)} tone={scenarioPnl >= 0 ? "green" : "red"} />
              <ExecMetric label={t("扰动概率", "Disruption odds")} value={fmtPct(risk.combinedDisruptionProb, 1)} />
            </div>
          </div>
        </section>

        <section className="mt-4">
          <BetBasisBanner case_={case_} />
        </section>

        <section className="mt-4 grid grid-cols-12 gap-4">
          <div className="col-span-12 xl:col-span-8 flex flex-col gap-4">
            <div className="panel-raised p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="badge-kicker">{t("资金流向", "Capital Flow")}</div>
                  <p className="mt-2 text-sm text-dim">
                    {t(
                      "透明拆分避免把大额尾部损失压在单一场所。",
                      "A transparent split keeps the large loss tail off a single venue.",
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-faint tracking-widest">{t("杠杆", "LEVERAGE")}</div>
                  <div className="text-2xl text-navy font-semibold tabular-nums">
                    {(totalPayout / Math.max(1, totalPremium)).toFixed(1)}x
                  </div>
                </div>
              </div>

              <div className="mt-5 h-9 w-full flex overflow-hidden border border-line rounded-sm">
                <FlowSegment width={58} color="var(--primary)" label={t("预测市场", "Prediction markets")} />
                <FlowSegment width={22} color="var(--accent)" label={t("衍生品", "Derivatives")} />
                <FlowSegment width={15} color="var(--accent-2)" label={t("再保险", "Reinsurance")} />
                <FlowSegment width={5} color="var(--text-faint)" label={t("费用", "Fees")} />
              </div>

              <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <FlowCard color="var(--primary)" label={t("预测市场", "Prediction markets")} value="58%" amount={Math.round(totalPremium * 0.58)} />
                <FlowCard color="var(--accent)" label={t("衍生品", "Derivatives")} value="22%" amount={Math.round(totalPremium * 0.22)} />
                <FlowCard color="var(--accent-2)" label={t("再保险", "Reinsurance")} value="15%" amount={Math.round(totalPremium * 0.15)} />
                <FlowCard color="var(--text-faint)" label={t("自留 + 费用", "Retained + fees")} value="5%" amount={Math.round(totalPremium * 0.05)} />
              </div>
            </div>

            <div className="panel-raised overflow-hidden">
              <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3 flex-wrap">
                <div className="badge-kicker">{t("订单明细", "Order Blotter")}</div>
                <span className="text-[10px] text-faint tracking-widest">{t("按分配额排序", "SORTED BY ALLOCATION")}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-[11px]">
                  <thead className="text-[9px] text-faint tracking-widest border-b border-line bg-bg-2/70">
                    <tr>
                      <th className="font-medium text-left px-3 py-2">{t("场所", "Venue")}</th>
                      <th className="font-medium text-left px-3 py-2">{t("工具", "Instrument")}</th>
                      <th className="font-medium text-left px-3 py-2">{t("方向", "Side")}</th>
                      <th className="font-medium text-right px-3 py-2">{t("价格", "Price")}</th>
                      <th className="font-medium text-right px-3 py-2">{t("本金", "Notional")}</th>
                      <th className="font-medium text-right px-3 py-2">{t("赔付", "Payout")}</th>
                      <th className="font-medium text-left px-3 py-2">{t("状态", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedLegs.map((leg) => {
                      const originalIdx = legs.findIndex((item) => item.id === leg.id);
                      const instrument =
                        lang === "en" ? displayInstrument(leg.instrument, leg.questionEn) : cleanText(leg.instrument);
                      const status =
                        allFilled || originalIdx < filledCount
                          ? "filled"
                          : originalIdx === filledCount
                          ? "placing"
                          : "pending";
                      const isScenarioHit = hitLegs.includes(leg.id);
                      return (
                        <tr
                          key={leg.id}
                          className={`border-b border-line/70 last:border-b-0 hover:bg-panel-2/45 transition-colors ${
                            isScenarioHit ? "bg-navy/10" : ""
                          }`}
                        >
                          <td className="px-3 py-2">
                            <span className="px-1.5 py-0.5 border text-[10px]" style={{ borderColor: leg.colorHex, color: leg.colorHex }}>
                              {leg.venue}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-text whitespace-nowrap">{instrument}</td>
                          <td className={`px-3 py-2 tabular-nums ${sideTone(leg.side)}`}>{leg.side}</td>
                          <td className="px-3 py-2 text-right text-dim tabular-nums">{formatPrice(leg.price)}</td>
                          <td className="px-3 py-2 text-right text-amber tabular-nums">{fmtMoney(leg.notionalUsd)}</td>
                          <td className="px-3 py-2 text-right text-green tabular-nums">{leg.payoutIfHitUsd > 0 ? fmtMoney(leg.payoutIfHitUsd) : "N/A"}</td>
                          <td className="px-3 py-2">
                            <OrderStatus status={status} label={statusLabel(status, t)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <aside className="col-span-12 xl:col-span-4 flex flex-col gap-4">
            <div className="panel-raised p-4 sm:p-5 xl:sticky xl:top-20">
              <div className="flex items-center justify-between gap-3">
                <div className="badge-kicker">{t("情景模拟器", "Scenario Simulator")}</div>
                <span className="text-[10px] text-faint tracking-widest">{t(`${hitLegs.length} 个命中`, `${hitLegs.length} HITS`)}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {scenarios.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScenarioIdx(idx)}
                    className={`px-2.5 py-1.5 border text-[10px] tracking-widest ${
                      idx === scenarioIdx
                        ? "border-navy bg-navy/10 text-navy font-semibold"
                        : "border-line text-faint hover:text-accent hover:border-accent"
                    }`}
                  >
                    {lang === "en" ? cleanScenarioTitle(item.titleEn) : cleanText(item.titleZh)}
                  </button>
                ))}
              </div>

              <div className="mt-5 text-lg text-text font-semibold leading-snug">
                {cleanText(lang === "en" ? scenario.titleEn : scenario.titleZh)}
              </div>
              <p className="mt-2 text-[12px] text-dim leading-relaxed">
                {cleanText(lang === "en" ? scenario.narrativeEn : scenario.narrativeZh)}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-[10px]">
                <MiniMetric label={t("保费", "Premium")} value={`-${fmtMoney(totalPremium)}`} />
                <MiniMetric label={t("赔付", "Payout")} value={`+${fmtMoney(scenarioPayout)}`} tone="green" />
                <MiniMetric label={t("净盈亏", "Net P&L")} value={signedMoney(scenarioPnl)} tone={scenarioPnl >= 0 ? "green" : "red"} />
              </div>

              <div className="mt-5 text-[10px] text-faint tracking-widest">{t("被触发头寸", "TRIGGERED POSITIONS")}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hitLegs.length === 0 ? (
                  <span className="text-[10px] text-faint">{t("无头寸触发", "No positions triggered")}</span>
                ) : (
                  legs
                    .filter((leg) => hitLegs.includes(leg.id))
                    .map((leg) => (
                      <span key={leg.id} className="px-2 py-1 border border-line text-[9px] text-navy tracking-wider">
                        {cleanText(leg.instrument).split("-")[0]}
                      </span>
                    ))
                )}
              </div>
            </div>

            <div className="panel p-4 text-[11px] text-dim leading-relaxed">
              <div className="badge-kicker mb-3">{t("为什么这样拆", "Why This Split")}</div>
              <p>
                {t(
                  "没有任何单一市场承担全部承诺。快速预测市场给事件定价，衍生品抵消运费和商品价格外溢，再保险吸收尾部风险。",
                  "No single market carries the full promise. Fast prediction markets price the event, derivatives offset freight and commodity spillover, and reinsurance absorbs the tail.",
                )}
              </p>
              <p className="mt-2">
                {t(
                  "平台费用固定，并与赔付资本分开，让客户能清楚看到保费去了哪里。",
                  "Platform fees are fixed and separated from payout capital, so the customer can see exactly where the premium goes.",
                )}
              </p>
            </div>
          </aside>
        </section>
      </main>

      <footer className="px-4 sm:px-6 py-3 border-t border-line text-[10px] text-faint tracking-widest">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
          <span>{t("执行层演示 - 所有订单均为模拟", "Execution layer demo - all orders simulated")}</span>
          <span>{t("执行 ID: EXE-DEMO-8742", "Execution ID: EXE-DEMO-8742")}</span>
        </div>
      </footer>
    </div>
  );
}

function cleanText(value: string) {
  return value
    .replaceAll("\u7e5a", "-")
    .replace(/\?\?/g, "->")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanScenarioTitle(value: string) {
  return cleanText(value).split("-").slice(0, 2).join("-").trim();
}

function formatPrice(value: number) {
  return value <= 1 ? value.toFixed(2) : value.toFixed(1);
}

function signedMoney(value: number) {
  if (value === 0) return "$0";
  return `${value > 0 ? "+" : "-"}${fmtMoney(Math.abs(value))}`;
}

function displayInstrument(instrument: string, fallback?: string) {
  const clean = cleanText(instrument);
  if (/[\u4e00-\u9fff]/.test(clean) && fallback) return cleanText(fallback);
  return clean;
}

function sideTone(side: string) {
  if (side === "NO") return "text-red";
  if (side === "YES" || side === "Long") return "text-green";
  return "text-dim";
}

function StatusPill({ children, tone }: { children: React.ReactNode; tone: "green" | "amber" }) {
  return (
    <span
      className={`px-2 py-1 border text-[10px] tracking-widest ${
        tone === "green" ? "border-green-dim/60 bg-green/10 text-green" : "border-amber-dim/60 bg-amber/10 text-amber"
      }`}
    >
      {children}
    </span>
  );
}

function ExecMetric({ label, value, tone = "accent" }: { label: string; value: string; tone?: "accent" | "green" | "red" }) {
  const cls = tone === "green" ? "text-green" : tone === "red" ? "text-red" : "text-navy";
  return (
    <div className="bg-panel px-4 py-4 min-h-[104px] flex flex-col justify-between">
      <div className="text-[9px] text-faint tracking-widest">{label}</div>
      <div className={`text-xl md:text-2xl font-semibold tabular-nums leading-tight ${cls}`}>{value}</div>
    </div>
  );
}

function FlowSegment({ width, color, label }: { width: number; color: string; label: string }) {
  return (
    <div
      className="h-full flex items-center justify-center text-[9px] text-white font-semibold tracking-wide overflow-hidden"
      style={{ width: `${width}%`, background: color }}
    >
      {width >= 15 ? label : ""}
    </div>
  );
}

function FlowCard({ color, label, value, amount }: { color: string; label: string; value: string; amount: number }) {
  return (
    <div className="border border-line bg-panel-2/35 p-3">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-sm" style={{ background: color }} />
        <span className="text-[10px] text-faint tracking-widest">{value}</span>
      </div>
      <div className="mt-2 text-sm text-text font-semibold truncate">{label}</div>
      <div className="mt-1 text-[11px] text-amber tabular-nums">{fmtMoney(amount)}</div>
    </div>
  );
}

function statusLabel(status: "filled" | "placing" | "pending", t: (zh: string, en: string) => string) {
  if (status === "filled") return t("已成交", "FILLED");
  if (status === "placing") return t("下单中", "PLACING");
  return t("待处理", "PENDING");
}

function OrderStatus({ status, label }: { status: "filled" | "placing" | "pending"; label: string }) {
  const className =
    status === "filled"
      ? "border-green-dim text-green bg-green/10"
      : status === "placing"
      ? "border-amber-dim text-amber bg-amber/10"
      : "border-line text-faint bg-panel-2/40";
  return (
    <span className={`px-1.5 py-0.5 border text-[9px] tracking-widest ${className}`}>
      {label}
    </span>
  );
}

function MiniMetric({ label, value, tone = "dim" }: { label: string; value: string; tone?: "dim" | "green" | "red" }) {
  const cls = tone === "green" ? "text-green" : tone === "red" ? "text-red" : "text-dim";
  return (
    <div className="border border-line bg-panel-2/35 p-2 min-h-[64px]">
      <div className="text-faint">{label}</div>
      <div className={`mt-1 tabular-nums font-semibold ${cls}`}>{value}</div>
    </div>
  );
}

export default function SplitPolished() {
  const t = useT();
  return (
    <Suspense fallback={<div className="p-8 text-faint">{t("拆分页加载中...", "Initializing split...")}</div>}>
      <SplitInner />
    </Suspense>
  );
}
