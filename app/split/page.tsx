"use client";
export { default } from "./SplitPolished";
import BetBasisBanner from "@/app/components/BetBasisBanner";
import { caseById, chokepointsFor } from "@/app/lib/cases";
import { useLang, useT } from "@/app/lib/i18n";
import { useLiveChokepoints } from "@/app/lib/markets";
import { buildRiskModel, fmtUsd } from "@/app/lib/risk";
import {
  buildSplit,
  scenariosFor,
} from "@/app/lib/split";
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

  const [fillIndex, setFillIndex] = useState(-1);
  const [scenarioIdx, setScenarioIdx] = useState(0);

  useEffect(() => {
    setFillIndex(-1);
    let i = 0;
    const tt = setInterval(() => {
      if (i >= legs.length) {
        clearInterval(tt);
        return;
      }
      setFillIndex(i);
      i += 1;
    }, 380);
    return () => clearInterval(tt);
  }, [legs.length]);

  const totalNotional = legs.reduce((s, l) => s + l.notionalUsd, 0);
  const totalPayout = legs.reduce((s, l) => s + l.payoutIfHitUsd, 0);
  const allFilled = fillIndex >= legs.length - 1;
  const filledCount = allFilled ? legs.length : Math.max(0, Math.min(legs.length, fillIndex));
  const activeOrderCount = allFilled ? legs.length : Math.max(0, Math.min(legs.length, fillIndex + 1));
  const fillPct = allFilled ? 100 : Math.round((filledCount / Math.max(1, legs.length)) * 100);

  const scenario = scenarios[scenarioIdx];
  const hitLegs = scenario.hitLegIds;
  const scenarioPayout = legs
    .filter((l) => hitLegs.includes(l.id))
    .reduce((s, l) => s + l.payoutIfHitUsd, 0);
  const scenarioPnl = scenarioPayout - totalNotional;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="px-6 pt-4 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 text-[11px]">
            <Link href="/" className="text-faint hover:text-navy">
              {t("录入", "INTAKE")}
            </Link>
            <span className="text-faint">/</span>
            <Link href={`/map?case=${case_.id}`} className="text-faint hover:text-navy">
              {t("地图", "MAP")}
            </Link>
            <span className="text-faint">/</span>
            <Link href={`/quote?case=${case_.id}`} className="text-faint hover:text-navy">
              {t("报价", "QUOTE")}
            </Link>
            <span className="text-faint">/</span>
            <span className="text-navy font-medium">{t("拆单执行", "EXECUTION")}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <button type="button" className="btn-glass px-3 py-1.5 tracking-widest">
              {t("导出执行报告", "Export execution report")}
            </button>
            <button type="button" className="btn-navy px-3 py-1.5 tracking-widest">
              {t("查看保单", "View policy")}
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="text-3xl md:text-4xl leading-tight font-semibold text-text">
              {t("执行与对冲拆单", "Execution & Hedge Split")}
            </h1>
            <div className="text-[11px] text-faint tracking-widest flex items-center gap-2 pb-1">
              {!allFilled ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-navy pulse-dot" />
                  {t(`正在并行下单 · ${fillIndex + 1} / ${legs.length}`, `Placing orders in parallel · ${fillIndex + 1} / ${legs.length}`)}
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-green" />
                  {t("全部建仓完成 · 保单已生效", "All positions filled · policy active")}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 mt-4 max-w-7xl mx-auto w-full">
        <section className="panel-raised overflow-hidden">
          <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
            <div className="p-5 md:p-6 border-b lg:border-b-0 lg:border-r border-line">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="badge-kicker">{t("执行状态", "EXECUTION STATUS")}</div>
                  <div className="mt-2 text-sm text-dim leading-relaxed">
                    {allFilled
                      ? t("所有对冲腿都已成交，保单已生效。", "All hedge legs are filled and the policy is active.")
                      : t("订单正在分发到市场、衍生品、再保险和自留资金层。", "Orders are being routed across market, derivative, reinsurance, and retained-capital layers.")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-faint tracking-widest">{t("FILLED", "FILLED")}</div>
                  <div className="text-3xl text-navy font-semibold tabular-nums">
                    {filledCount}/{legs.length}
                  </div>
                </div>
              </div>
              <div className="mt-4 h-3 border border-line bg-panel-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary via-accent to-accent-2 transition-all duration-500"
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-faint tracking-widest">
                <span>{activeOrderCount} {t("笔活跃订单", "ACTIVE ORDERS")}</span>
                <span>{fillPct}%</span>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-px bg-line">
              <ExecMetric label={t("PREMIUM", "PREMIUM")} value={fmtUsd(totalNotional)} />
              <ExecMetric label={t("MAX PAYOUT", "MAX PAYOUT")} value={fmtUsd(totalPayout)} tone="green" />
              <ExecMetric label={t("SCENARIO", "SCENARIO")} value={scenario.titleEn.split(" · ")[0]} />
              <ExecMetric
                label={t("NET P&L", "NET P&L")}
                value={`${scenarioPnl >= 0 ? "+" : ""}${fmtUsd(scenarioPnl)}`}
                tone={scenarioPnl >= 0 ? "green" : "red"}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
        <BetBasisBanner case_={case_} />
      </div>

      <main className="flex-1 grid grid-cols-12 gap-4 px-6 py-4 max-w-7xl mx-auto w-full">
        <section className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          <div className="panel-raised border-gold-dim p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-navy pulse-dot" />
              <div className="badge-kicker">
                {t("刚刚发生了什么", "WHAT JUST HAPPENED")}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
              <div className="panel p-3 min-h-[94px]">
                <div className="flex items-center gap-2 text-navy tracking-widest text-[10px] font-semibold">
                  <span className="w-7 h-7 border border-line-bright flex items-center justify-center text-sm">1</span>
                  PRICE
                </div>
                <div className="text-dim mt-2">
                  {t(
                    "锁定保费金额, 写一份合规保单 (受 Lloyd's 辛迪加 4812 承保)。",
                    "Premium locked, a regulatory-compliant policy was issued.",
                  )}
                </div>
                <div className="mt-2 text-green">{t("保费已锁定", "Premium locked")}</div>
              </div>
              {/* Connector arrow */}
              <div className="hidden">
                <svg width="40" height="12" viewBox="0 0 40 12" fill="none" className="opacity-60">
                  <path d="M0 6 L30 6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3"/>
                  <path d="M26 2 L32 6 L26 10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                </svg>
              </div>
              <div className="panel p-3 min-h-[94px]">
                <div className="flex items-center gap-2 text-navy tracking-widest text-[10px] font-semibold">
                  <span className="w-7 h-7 border border-line-bright flex items-center justify-center text-sm">2</span>
                  SPLIT
                </div>
                <div className="text-dim mt-2">
                  {t(
                    `把保费拆成 ${legs.length} 笔独立头寸, 并行下到多个市场和再保险层。`,
                    `Premium split into ${legs.length} parallel positions across market and reinsurance layers.`,
                  )}
                </div>
                <div className="mt-2 text-green">{t(`${legs.length} 笔订单并行提交`, `${legs.length} orders submitted in parallel`)}</div>
              </div>
              {/* Connector arrow */}
              <div className="hidden">
                <svg width="40" height="12" viewBox="0 0 40 12" fill="none" className="opacity-60">
                  <path d="M0 6 L30 6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3"/>
                  <path d="M26 2 L32 6 L26 10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                </svg>
              </div>
              <div className="panel p-3 min-h-[94px]">
                <div className="flex items-center gap-2 text-navy tracking-widest text-[10px] font-semibold">
                  <span className="w-7 h-7 border border-line-bright flex items-center justify-center text-sm">3</span>
                  WATCH
                </div>
                <div className="text-dim mt-2">
                  {t(
                    "AIS 船位 + 港到港数据持续监控。任一触发器命中, 自动结算赔付。",
                    "AIS + port-arrival data monitor triggers and automate payouts.",
                  )}
                </div>
                <div className="mt-2 text-green">{t("监控已生效", "Monitoring active")}</div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 md:grid-cols-5 gap-0 border border-line">
              <Metric label={t("你的保费", "YOUR PREMIUM")} value={fmtUsd(totalNotional)} sub={t("一次性保费", "One-time premium")} />
              <Metric label={t("最大赔付(P95)", "MAX PAYOUT (P95)")} value={fmtUsd(totalPayout)} sub={t("全触发上限", "At full trigger")} tone="green" />
              <Metric label={t("杠杆", "LEVERAGE")} value={`${(totalPayout / totalNotional).toFixed(1)}x`} sub={t("赔付 / 保费", "Payout / premium")} />
              <Metric label={t("支付速度", "PAYMENT SPEED")} value="< 72h" sub={t("触发确认后", "After confirmation")} />
              <div className="col-span-2 md:col-span-1 p-3 border-t md:border-t-0 md:border-l border-line">
                <div className="badge-kicker mb-2">{t("简单说", "IN SHORT")}</div>
                <p className="text-[11px] text-dim leading-relaxed">
                  {t(
                    `${legs.length} 笔头寸彼此独立, 任意触发都有对应赔付来源。`,
                    `${legs.length} independent positions with matched payout sources.`,
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="panel p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="badge-kicker">{t("资金流向 · 你的保费去哪了", "MONEY FLOW · WHERE YOUR PREMIUM GOES")}</div>
              <div className="text-[10px] text-faint">{t("4 大类 · 按比例显示", "4 categories · by proportion")}</div>
            </div>
            {/* Category-level bar */}
            <div className="flex h-7 w-full overflow-hidden border border-line rounded-sm">
              <div className="flex items-center justify-center text-[10px] text-white font-semibold" style={{ width: "58%", background: "#7c5cff" }}>
                58%
              </div>
              <div className="flex items-center justify-center text-[10px] text-white font-semibold" style={{ width: "22%", background: "#39d9ff" }}>
                22%
              </div>
              <div className="flex items-center justify-center text-[10px] text-white font-semibold" style={{ width: "15%", background: "#ff5fd7" }}>
                15%
              </div>
              <div className="flex items-center justify-center text-[10px] text-white font-semibold" style={{ width: "5%", background: "#6f7da8" }}>
                5%
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ background: "#7c5cff" }} />
                <span className="text-text font-medium">Polymarket / Kalshi</span>
                <span className="text-faint ml-auto tabular-nums">58%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ background: "#39d9ff" }} />
                <span className="text-text font-medium">{t("Baltic / ICE", "Baltic / ICE")}</span>
                <span className="text-faint ml-auto tabular-nums">22%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ background: "#ff5fd7" }} />
                <span className="text-text font-medium">{t("Swiss Re", "Swiss Re")}</span>
                <span className="text-faint ml-auto tabular-nums">15%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ background: "#6f7da8" }} />
                <span className="text-text font-medium">{t("自留 + 数据费", "Retained + fees")}</span>
                <span className="text-faint ml-auto tabular-nums">5%</span>
              </div>
            </div>
            {/* Individual legs bar */}
            <div className="mt-3 pt-2 border-t border-line">
              <div className="text-[9px] text-faint tracking-widest mb-1.5">{t("明细 · 每笔头寸", "DETAIL · each position")}</div>
              <div className="flex h-4 w-full overflow-hidden border border-line rounded-sm">
                {legs.map((l, i) => (
                  <div
                    key={l.id}
                    className="border-r border-bg/60 flex items-center justify-center text-[8px] text-white font-semibold tabular-nums overflow-hidden"
                    style={{
                      width: `${(l.notionalUsd / totalNotional) * 100}%`,
                      background: l.colorHex,
                      opacity: 0.85,
                    }}
                    title={`${l.venue} · ${fmtUsd(l.notionalUsd)} · ${((l.notionalUsd / totalNotional) * 100).toFixed(1)}%`}
                  >
                    {(l.notionalUsd / totalNotional) * 100 > 10
                      ? `${Math.round((l.notionalUsd / totalNotional) * 100)}%`
                      : ""}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel-raised overflow-hidden">
            <div className="px-4 py-2.5 border-b border-line flex items-center justify-between">
              <div className="badge-kicker">
                {t(
                  `所有头寸 · ${legs.length} 笔并行订单`,
                  `ALL POSITIONS · ${legs.length} parallel orders`,
                )}
              </div>
              <div className="text-[10px] text-faint">
                {t("按金额从大到小", "Sorted by allocation, descending")}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-[11px]">
                <thead className="text-[9px] text-faint tracking-widest border-b border-line sticky top-0 bg-bg-2/95 z-10">
                  <tr>
                    <th className="font-medium text-left px-3 py-2">#</th>
                    <th className="font-medium text-left px-3 py-2">{t("场所", "VENUE")}</th>
                    <th className="font-medium text-left px-3 py-2">{t("工具", "INSTRUMENT")}</th>
                    <th className="font-medium text-left px-3 py-2">{t("方向", "SIDE")}</th>
                    <th className="font-medium text-right px-3 py-2">{t("价格", "PRICE")}</th>
                    <th className="font-medium text-right px-3 py-2">{t("本金", "NOTIONAL")}</th>
                    <th className="font-medium text-right px-3 py-2">{t("命中赔付", "PAYOUT IF HIT")}</th>
                    <th className="font-medium text-left px-3 py-2">{t("触发 / 逻辑", "TRIGGER / RATIONALE")}</th>
                    <th className="font-medium text-left px-3 py-2">{t("状态", "STATUS")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...legs]
                    .sort((a, b) => b.notionalUsd - a.notionalUsd)
                    .map((leg, rowIdx) => {
                      const originalIdx = legs.findIndex((l) => l.id === leg.id);
                      const status = allFilled || originalIdx < fillIndex
                        ? "filled"
                        : originalIdx === fillIndex
                        ? "placing"
                        : "pending";
                      const statusClass =
                        status === "filled"
                          ? "border-green-dim text-green bg-green/10"
                          : status === "placing"
                          ? "border-amber-dim text-amber bg-amber/10"
                          : "border-line text-faint bg-panel-2/40";
                      return (
                        <tr key={leg.id} className={`border-b border-line/70 last:border-b-0 hover:bg-panel-2/45 transition-colors ${hitLegs.includes(leg.id) ? "bg-navy/10" : ""}`}>
                          <td className="px-3 py-2 text-faint tabular-nums">{rowIdx + 1}</td>
                          <td className="px-3 py-2">
                            <span className="px-1.5 py-0.5 border text-[10px]" style={{ borderColor: leg.colorHex, color: leg.colorHex }}>
                              {leg.venue}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-text whitespace-nowrap">{leg.instrument}</td>
                          <td className={`px-3 py-2 tabular-nums ${leg.side === "NO" ? "text-red" : leg.side === "YES" || leg.side === "Long" ? "text-green" : "text-dim"}`}>
                            {leg.side}
                          </td>
                          <td className="px-3 py-2 text-right text-dim tabular-nums">{leg.price}</td>
                          <td className="px-3 py-2 text-right text-amber tabular-nums">{fmtUsd(leg.notionalUsd)}</td>
                          <td className="px-3 py-2 text-right text-green tabular-nums">{leg.payoutIfHitUsd > 0 ? fmtUsd(leg.payoutIfHitUsd) : "N/A"}</td>
                          <td className="px-3 py-2 text-faint max-w-[250px]">
                            <div className="truncate">{lang === "en" ? leg.triggersEn ?? leg.triggersZh : leg.triggersZh}</div>
                          </td>
                          <td className="px-3 py-2">
                            <span className={`px-1.5 py-0.5 border text-[9px] tracking-widest ${statusClass}`}>
                              {status.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2 border-t border-line text-[10px] text-faint flex items-center justify-between">
              <span className="text-green">
                ● {allFilled ? legs.length : Math.min(legs.length, Math.max(0, fillIndex))} {t(` / ${legs.length} 笔已完成`, ` / ${legs.length} positions filled`)}
              </span>
              <span>{t("执行 ID: EXE-DEMO-8742", "Execution ID: EXE-DEMO-8742")}</span>
            </div>
          </div>
        </section>

        {/* Center column - Scenario Simulator */}
        <section className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <div className="panel-raised p-4 lg:sticky lg:top-4">
            <div className="flex items-center justify-between mb-3">
              <div className="badge-kicker">{t("情景模拟", "SCENARIO SIMULATOR")}</div>
              <div className="text-[9px] text-faint tracking-widest">{t("点击切换情景", "click to switch")}</div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-4">
              {scenarios.map((s, i) => {
                const tt = lang === "en" ? s.titleEn : s.titleZh;
                const isHit = i === scenarioIdx && hitLegs.length > 0;
                return (
                  <button
                    key={s.id}
                    onClick={() => setScenarioIdx(i)}
                    className={`text-[10px] px-2.5 py-1.5 border tracking-wider flex items-center gap-1.5 ${
                      i === scenarioIdx
                        ? "border-navy bg-navy/10 text-navy font-semibold"
                        : "border-line text-faint hover:border-navy-light hover:text-navy"
                    }`}
                  >
                    {tt.split(" · ")[0]}
                    {isHit && <span className="w-1.5 h-1.5 rounded-full bg-green" />}
                  </button>
                );
              })}
            </div>
            <div className="text-sm text-text leading-snug">
              {lang === "en" ? scenario.titleEn : scenario.titleZh}
            </div>
            <div className="text-[11px] text-dim mt-1 leading-relaxed">
              {lang === "en" ? scenario.narrativeEn : scenario.narrativeZh}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
              <div className="panel p-2">
                <div className="text-faint">{t("保费投入", "Premium paid")}</div>
                <div className="text-dim tabular-nums">-{fmtUsd(totalNotional)}</div>
              </div>
              <div className="panel p-2">
                <div className="text-faint">{t("本情景赔付", "Scenario payout")}</div>
                <div className="text-green tabular-nums">+{fmtUsd(scenarioPayout)}</div>
              </div>
              <div className="panel p-2 border-gold-dim">
                <div className="text-faint">{t("净收益", "Net P&L")}</div>
                <div className={`tabular-nums ${scenarioPnl >= 0 ? "text-green" : "text-red"}`}>
                  {scenarioPnl >= 0 ? "+" : ""}
                  {fmtUsd(scenarioPnl)}
                </div>
              </div>
            </div>

            <div className="mt-3 text-[10px] text-faint tracking-widest">
              {t("被触发的头寸", "TRIGGERED POSITIONS")}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {hitLegs.length === 0 ? (
                <span className="text-[10px] text-faint">
                  · {t("无头寸触发", "no positions triggered")}
                </span>
              ) : (
                legs
                  .filter((l) => hitLegs.includes(l.id))
                  .map((l) => (
                    <span
                      key={l.id}
                      className="text-[9px] px-1.5 py-0.5 border border-gold-dim text-navy tracking-wider"
                    >
                      {l.instrument.split(" · ")[0]}
                    </span>
                  ))
              )}
            </div>
          </div>

          <div className="panel-raised p-4">
            <div className="badge-kicker mb-2">{t("为什么这样拆", "WHY THIS SPLIT")}</div>
            <div className="text-[11px] text-dim leading-relaxed space-y-2">
              <p>
                <span className="text-navy font-semibold">
                  {t("不要把所有钱押在一个市场。", "Don't bet the whole premium on one market.")}
                </span>{" "}
                {t(
                  "海峡、天气、运价、商品价格彼此独立, 一类风险发生时另一类可能价格反向走, 对冲效果才稳。",
                  "Chokepoint / weather / freight / commodity risks are independent — when one fires, another may move the other way, which is what makes a portfolio hedge stable.",
                )}
              </p>
              <p>
                <span className="text-navy font-semibold">
                  {t("预测市场 ≠ 全部底层。", "Prediction markets ≠ the entire foundation.")}
                </span>{" "}
                {t("它是快速、透明、可验证的", "They're fast, transparent, verifiable ")}
                <span className="text-gold-dim font-medium">{t("价格信号", "price signals")}</span>{" "}
                {t("和", "and ")}
                <span className="text-gold-dim font-medium">{t("部分对冲工具", "partial hedge instruments")}</span>
                {t(", 大额尾部依然由再保险承接。", " — the large-loss tail is still absorbed by reinsurance.")}
              </p>
              <p>
                <span className="text-navy font-semibold">{t("费用透明。", "Transparent fees.")}</span>{" "}
                {t(
                  "平台费固定 6%, 不从赔付中抽成 · 你赔得越多我们不赚更多。",
                  "Platform fee is a fixed 6%, never taken from payouts. We don't earn more when you collect more.",
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Right column - Disclaimer only */}
        <aside className="col-span-12 lg:col-span-3 flex flex-col gap-4">
          <div className="panel p-4 text-[10px] text-faint leading-relaxed">
            <div className="badge-kicker mb-1">{t("真实市场数据", "REAL MARKET DATA")}</div>
            <p>
              {t(
                "示例中 Polymarket、Kalshi 价格取自 2026 年 4 月 23 日公开报价。FFA 价格来自 Baltic Exchange TD3C 当日收盘指示价。",
                "Polymarket / Kalshi prices from public quotes on April 23, 2026. FFA price from Baltic Exchange TD3C.",
              )}
            </p>
          </div>
        </aside>
      </main>

      <footer className="px-6 py-3 border-t border-line text-[10px] text-faint tracking-widest flex items-center justify-between max-w-7xl mx-auto w-full">
        <div>PreHedge · {t("拆单执行层 · DEMO", "EXECUTION LAYER · DEMO")}</div>
        <div>
          {t(
            "所有下单为模拟 · 不构成投资建议",
            "All orders simulated · not investment advice",
          )}
        </div>
      </footer>
    </div>
  );
}

function ExecMetric({
  label,
  value,
  tone = "navy",
}: {
  label: string;
  value: string;
  tone?: "navy" | "green" | "red";
}) {
  const cls =
    tone === "green" ? "text-green" : tone === "red" ? "text-red" : "text-navy";
  return (
    <div className="bg-panel px-4 py-3 min-h-[92px] flex flex-col justify-between">
      <div className="text-[9px] text-faint tracking-widest">{label}</div>
      <div className={`text-xl font-semibold tabular-nums leading-tight truncate ${cls}`}>{value}</div>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  tone = "navy",
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "navy" | "green";
}) {
  return (
    <div className="p-3 border-b md:border-b-0 md:border-r border-line">
      <div className="text-[9px] text-faint tracking-widest">{label}</div>
      <div className={`text-2xl tabular-nums mt-1 ${tone === "green" ? "text-green" : "text-navy"}`}>
        {value}
      </div>
      <div className="text-[10px] text-dim mt-0.5">{sub}</div>
    </div>
  );
}

function LegendDot({ color, label, sub }: { color: string; label: string; sub?: string }) {
  return (
    <div className="flex items-start gap-1.5 min-w-0">
      <span className="w-2 h-2 rounded-sm mt-1" style={{ background: color }} />
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {sub ? <span className="block text-dim tabular-nums">{sub}</span> : null}
      </span>
    </div>
  );
}

export function LegacySplitPage() {
  const t = useT();
  return (
    <Suspense fallback={<div className="p-8 text-faint">{t("初始化中…", "initializing…")}</div>}>
      <SplitInner />
    </Suspense>
  );
}
