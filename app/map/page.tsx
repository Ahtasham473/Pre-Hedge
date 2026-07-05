"use client";
import BetBasisBanner from "@/app/components/BetBasisBanner";
import ChokepointPanel from "@/app/components/ChokepointPanel";
import Globe from "@/app/components/Globe";
import ShipmentPanel from "@/app/components/ShipmentPanel";
import AiThinkingOverlay, { type AiFlowId } from "@/app/components/AiThinkingOverlay";
import { caseById, chokepointsFor, L } from "@/app/lib/cases";
import { useLang, useT } from "@/app/lib/i18n";
import { useLiveChokepoints } from "@/app/lib/markets";
import { buildRiskModel, fmtMoney, fmtMoneyLong, fmtPct } from "@/app/lib/risk";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useCallback } from "react";

function MapInner() {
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

  const focus = useMemo(() => {
    const midLat = chokepoints.reduce((s, c) => s + c.lat, 0) / Math.max(1, chokepoints.length);
    const midLng = chokepoints.reduce((s, c) => s + c.lng, 0) / Math.max(1, chokepoints.length);
    return { lat: midLat, lng: midLng, altitude: 2.4 };
  }, [chokepoints]);

  const title = L(case_.title, case_.titleEn, lang);
  const painPoint = L(case_.painPointZh, case_.painPointEn, lang);
  const realCtx = L(case_.realContext, case_.realContextEn, lang);
  const altRouteLabel = L(case_.altRouteLabel, case_.altRouteLabelEn, lang);

  return (
    <>
      {aiFlow && <AiThinkingOverlay flowId={aiFlow} onDone={handleAiDone} />}
      <div className="min-h-screen flex flex-col">
        <div className="px-6 pt-4 flex items-center justify-between flex-wrap gap-2 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-3 text-[11px]">
            <Link href="/" className="text-faint hover:text-navy">
              ← {t("录入", "INTAKE")}
            </Link>
            <span className="text-faint">/</span>
            <span className="text-navy font-medium">{title}</span>
            <span className="text-faint">· {case_.subtitle}</span>
          </div>
          <a
            href={`/quote?case=${case_.id}`}
            onClick={triggerAiClick(`/quote?case=${case_.id}`, "map-to-quote")}
            className="btn-navy px-4 py-1.5 text-xs tracking-widest inline-block"
          >
            {t("下一步 · 报价 →", "NEXT · QUOTE →")}
          </a>
        </div>

        {(realCtx || painPoint) && (
          <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {painPoint && (
                <div className="panel border-navy bg-navy/5 px-4 py-3 text-[11px] leading-relaxed flex gap-3">
                  <div className="flex-shrink-0 text-navy tracking-widest text-[10px] pt-0.5 font-medium">
                    ⚠ {t("客户的真实痛点", "REAL CUSTOMER PAIN")}
                  </div>
                  <div className="text-text flex-1">{painPoint}</div>
                </div>
              )}
              {realCtx && (
                <div className="panel border-gold-dim bg-panel-2/60 px-4 py-3 text-[11px] leading-relaxed flex gap-3">
                  <div className="flex-shrink-0 text-gold-dim tracking-widest text-[10px] pt-0.5 font-medium">
                    🛰 {t("真实背景", "LIVE CONTEXT")}
                  </div>
                  <div className="text-dim flex-1">
                    {realCtx}
                    {case_.sources && (
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-faint">
                        {case_.sources.map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-navy underline"
                          >
                            {s.label} ↗
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: t("台风预警 · 南海", "TYPHOON ALERT · SCS"), color: "text-amber border-amber-dim/50", icon: "🌀" },
                { label: t("霍尔木兹通行下降 62%", "HORMUZ TRANSIT ↓62%"), color: "text-red border-red-dim/50", icon: "⚠" },
                { label: t("Brent 突破 $95", "BRENT BREAKS $95"), color: "text-red border-red-dim/50", icon: "📈" },
                { label: t("苏伊士低通行量", "SUEZ LOW TRANSITS"), color: "text-amber border-amber-dim/50", icon: "⛵" },
              ].map((alert, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-1.5 px-2.5 py-1 border text-[9px] tracking-wider ${alert.color} bg-bg/60`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber pulse-dot" />
                  <span>{alert.icon} {alert.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="panel p-3 text-center">
              <div className="text-[9px] text-faint tracking-widest mb-1">{t("航次", "VOYAGE")}</div>
              <div className="text-xs text-text font-semibold truncate">{title}</div>
            </div>
            <div className="panel p-3 text-center">
              <div className="text-[9px] text-faint tracking-widest mb-1">{t("货值", "VALUE")}</div>
              <div className="text-xs text-navy font-semibold tabular-nums">{fmtMoneyLong(case_.cargoValueUsd, case_.currency)}</div>
            </div>
            <div className="panel p-3 text-center">
              <div className="text-[9px] text-faint tracking-widest mb-1">{t("出事概率", "ODDS")}</div>
              <div className="text-xs text-navy font-semibold tabular-nums">{fmtPct(risk.combinedDisruptionProb, 1)}</div>
            </div>
            <div className="panel p-3 text-center">
              <div className="text-[9px] text-faint tracking-widest mb-1">{t("P90 延误", "P90 DELAY")}</div>
              <div className="text-xs text-navy font-semibold tabular-nums">{risk.p90DelayDays} {t("天", "days")}</div>
            </div>
            <div className="panel p-3 text-center">
              <div className="text-[9px] text-faint tracking-widest mb-1">{t("建议保额", "COVERAGE")}</div>
              <div className="text-xs text-navy font-semibold tabular-nums">{fmtMoneyLong(risk.recommendedCoverageUsd, case_.currency)}</div>
            </div>
          </div>
        </div>

        <div className="px-6 mt-3 max-w-7xl mx-auto w-full">
          <BetBasisBanner case_={case_} />
        </div>

        <main className="flex-1 grid grid-cols-12 gap-4 px-6 py-4 max-w-7xl mx-auto w-full">
          <aside className="col-span-12 lg:col-span-3 flex flex-col gap-4">
            <ShipmentPanel case_={case_} />
            <div className="panel-raised p-4">
              <div className="badge-kicker mb-2">{t("AI 路线解读", "AI ROUTE NOTES")}</div>
              <p className="text-[11px] text-dim leading-relaxed">
                {t(
                  `本航线途经 ${chokepoints.length} 个受监控的海峡/通道。综合扰动概率为 `,
                  `This voyage transits ${chokepoints.length} monitored chokepoints. Combined disruption probability `,
                )}
                <span className="text-navy font-semibold">{fmtPct(risk.combinedDisruptionProb, 1)}</span>
                {t(
                  `, P90 延误估计 `,
                  `, P90 delay estimate `,
                )}
                <span className="text-navy font-semibold">
                  {risk.p90DelayDays} {t("天", "days")}
                </span>
                {t(
                  `, 已超过买方 ${case_.bufferDays} 天库存缓冲, 会在第 ${case_.bufferDays + 1} 天起触发违约金。`,
                  ` — exceeds the buyer's ${case_.bufferDays}-day buffer, triggering LD penalties from day ${case_.bufferDays + 1}.`,
                )}
              </p>
              {altRouteLabel && (
                <p className="text-[11px] text-faint mt-2 leading-relaxed">
                  {t("备选航线: ", "Alt route: ")}
                  <span className="text-green-dim">{altRouteLabel}</span>
                  {t("。可作为期权式对冲提前锁定。", " — can be locked as an option-style hedge.")}
                </p>
              )}
            </div>
          </aside>

          <section className="col-span-12 lg:col-span-6 panel-raised overflow-hidden relative">
            <div className="flex items-center justify-between px-4 py-2 border-b border-line">
              <div className="flex items-center gap-3">
                <div className="badge-kicker">
                  {t("航线 · 风险点叠加", "ROUTE · CHOKEPOINTS OVERLAY")}
                </div>
              </div>
              <div className="text-[10px] text-faint tracking-widest flex items-center gap-3">
                <span>{t("投影 · 正交", "PROJ · ORTHO")}</span>
                <span className="w-1 h-1 bg-line" />
                <span>{t("倾角 · 0°", "TILT · 0°")}</span>
                <span className="w-1 h-1 bg-line" />
                <span className="text-navy">{t("刷新 · 1.4s", "REFRESH · 1.4s")}</span>
              </div>
            </div>
            <Globe
              case_={case_}
              chokepoints={chokepoints}
              factors={case_.factors}
              focus={focus}
              height={620}
            />
            <div className="absolute top-12 right-4 panel p-3 min-w-[180px]">
              <div className="label-kicker mb-1">{t("综合扰动概率", "COMBINED DISRUPTION")}</div>
              <div className="text-2xl text-navy font-semibold tabular-nums">
                {fmtPct(risk.combinedDisruptionProb, 1)}
              </div>
              <div className="text-[10px] text-faint mt-1">
                {t("60 天窗口 · 任一扰动", "60-day window · any disruption")}
              </div>
              <div className="h-px bg-line my-2" />
              <div className="grid grid-cols-3 gap-1 text-center">
                <div>
                  <div className="text-[9px] text-faint">P50</div>
                  <div className="text-sm text-dim tabular-nums">{risk.p50DelayDays}d</div>
                </div>
                <div>
                  <div className="text-[9px] text-faint">P90</div>
                  <div className="text-sm text-navy font-semibold tabular-nums">{risk.p90DelayDays}d</div>
                </div>
                <div>
                  <div className="text-[9px] text-faint">P99</div>
                  <div className="text-sm text-red tabular-nums">{risk.p99DelayDays}d</div>
                </div>
              </div>
            </div>
          </section>

          <aside className="col-span-12 lg:col-span-3 flex flex-col gap-4">
            <ChokepointPanel chokepoints={chokepoints} factors={case_.factors} />
            <div className="panel-raised p-4">
              <div className="badge-kicker mb-2">{t("风险敞口一览", "RISK EXPOSURE")}</div>
              <div className="text-[11px] space-y-2">
                <Row
                  k={t("货值", "Cargo value")}
                  v={fmtMoneyLong(case_.cargoValueUsd, case_.currency)}
                />
                <Row
                  k={t("P90 延误损失", "P90 delay loss")}
                  v={fmtMoney(risk.scenarios[1].lossUsd, case_.currency)}
                  tone="navy"
                />
                <Row
                  k={t("P99 延误损失", "P99 delay loss")}
                  v={fmtMoney(risk.scenarios[2].lossUsd, case_.currency)}
                  tone="red"
                />
                <Row
                  k={t("期望损失", "Expected loss")}
                  v={fmtMoney(risk.expectedLossUsd, case_.currency)}
                />
                <div className="h-px bg-line my-1" />
                <Row
                  k={t("建议保额", "Suggested limit")}
                  v={fmtMoney(risk.recommendedCoverageUsd, case_.currency)}
                  tone="navy"
                />
                <Row
                  k={t("预估保费", "Estimated premium")}
                  v={fmtMoney(risk.premiumUsd, case_.currency)}
                  tone="green"
                />
              </div>
              <a
                href={`/quote?case=${case_.id}`}
                onClick={triggerAiClick(`/quote?case=${case_.id}`, "map-to-quote")}
                className="mt-3 btn-navy w-full text-center py-2 text-xs tracking-widest inline-block"
              >
                {t("去报价 →", "GO TO QUOTE →")}
              </a>
            </div>
          </aside>
        </main>
      </div>
    </>
  );
}

function Row({ k, v, tone }: { k: string; v: string; tone?: "navy" | "red" | "green" }) {
  const cls =
    tone === "navy" ? "text-navy font-semibold" : tone === "red" ? "text-red" : tone === "green" ? "text-green" : "text-dim";
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-faint">{k}</span>
      <span className={`${cls} tabular-nums`}>{v}</span>
    </div>
  );
}

export default function MapPage() {
  const t = useT();
  return (
    <Suspense fallback={<div className="p-8 text-faint">{t("初始化中…", "initializing…")}</div>}>
      <MapInner />
    </Suspense>
  );
}