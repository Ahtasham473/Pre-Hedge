"use client";
import UploadBox from "./components/UploadBox";
import AiThinkingOverlay, { type AiFlowId } from "./components/AiThinkingOverlay";
import { useLang, useT } from "./lib/i18n";
import Link from "next/link";
import { useState, useCallback } from "react";

const PAIN_POINTS = [
  {
    zh: "保险公司拒绝困难案件",
    en: "Insurers reject difficult cases",
    descZh: "有价值的非标准案件因为风险难以定价而被拒之门外。我们的服务帮助保险公司设计预测市场对冲方案，将部分被拒案件转化为可接受案件。",
    descEn: "Valuable non-standard cases get rejected because risk is hard to price. Our service helps insurers design prediction-market hedge packages to accept more cases.",
  },
  {
    zh: "传统模型不够灵活",
    en: "Traditional models aren't flexible enough",
    descZh: "传统定价严重依赖历史数据，但许多事件风险取决于快速变化的地缘政治、天气和航线状况。预测市场提供基于市场价格的概率信号。",
    descEn: "Traditional pricing relies on historical data, but event-based risks depend on fast-changing geopolitics, weather, and routes. Prediction markets provide market-based probability signals.",
  },
  {
    zh: "缺乏预测市场专业知识",
    en: "Lack prediction-market expertise",
    descZh: "多数保险公司没有内部团队搜索合约、比较结算规则、计算对冲成本或构建多头寸篮子。我们提供这项专业服务。",
    descEn: "Most insurers lack in-house teams to search contracts, compare settlement rules, calculate hedge costs, or build multi-leg baskets. We provide this expertise.",
  },
  {
    zh: "现有保障覆盖不足",
    en: "Existing coverage falls short",
    descZh: "演唱会取消退票但不退酒店交通费，航班延误仅赔很少——实际损失远大于表面退款。更灵活的保障需求真实存在。",
    descEn: "Concert tickets refund but hotels don't, flight delays pay pennies — real losses far exceed surface refunds. Demand for flexible protection is real.",
  },
];

// Enterprise Agent Connect modules (6)
const AGENT_MODULES = [
  {
    id: "risk-copilot",
    zh: "AI 风险 Copilot",
    en: "AI Risk Copilot",
    icon: "◆",
    color: "#7c5cff",
    descZh: "读取提单/合同，识别航线、货值、交期，匹配活跃 chokepoint，拟合损失分布。",
    descEn: "Reads B/L & contracts, identifies route / value / dates, matches active chokepoints, fits a loss distribution.",
    status: "active",
  },
  {
    id: "market-matcher",
    zh: "预测市场匹配器",
    en: "Market Matcher",
    icon: "◉",
    color: "#39d9ff",
    descZh: "搜索 Polymarket / Kalshi / Metaculus 相关合约，比较结算规则，计算对冲成本。",
    descEn: "Searches Polymarket / Kalshi / Metaculus contracts, compares settlement rules, calculates hedge cost.",
    status: "active",
  },
  {
    id: "hedge-engine",
    zh: "自动对冲引擎",
    en: "Auto Hedge Engine",
    icon: "▸",
    color: "#53f6b0",
    descZh: "保费拆单，预测市场 / 运价衍生品 / 再保险，自动建仓，实时监控。",
    descEn: "Premium splits across markets / derivatives / reinsurance, auto-executes, monitors live.",
    status: "active",
  },
  {
    id: "parametric-payout",
    zh: "参数化赔付引擎",
    en: "Parametric Payout",
    icon: "⬡",
    color: "#ff5fd7",
    descZh: "AIS + 到港数据 + 市场信号交叉触发，不看定损单，72 小时到账。",
    descEn: "AIS + port data + market signals cross-trigger, no adjusters needed, payout within 72h.",
    status: "active",
  },
  {
    id: "reinsurer-connect",
    zh: "再保险连接器",
    en: "Reinsurer Connect",
    icon: "◇",
    color: "#b46cff",
    descZh: "对接 Swiss Re / Hannover Re / Munich Re / Lloyd's，管理超额损失分摊。",
    descEn: "Connects to Swiss Re / Hannover Re / Munich Re / Lloyd's, manages excess loss ceding.",
    status: "active",
  },
  {
    id: "oracle-feed",
    zh: "预言机数据流",
    en: "Oracle Data Feed",
    icon: "◎",
    color: "#ffcc66",
    descZh: "AIS 船位追踪 + 港口到港记录 + 市场结算数据，双源交叉验证。",
    descEn: "AIS vessel tracking + port arrival records + market settlement data, dual-source cross-verification.",
    status: "active",
  },
];

// Sample voyage risk data
const VOYAGE_RISKS = [
  {
    voyage: "MEG→Yantai",
    cargo: "Saudi Crude",
    prob: "34.2%",
    p90: "25d",
    aiScore: 87,
    status: "high",
  },
  {
    voyage: "Valparaíso→Rotterdam",
    cargo: "Copper Cathode",
    prob: "12.8%",
    p90: "8d",
    aiScore: 42,
    status: "medium",
  },
  {
    voyage: "Singapore→Shanghai",
    cargo: "Beer (Frozen)",
    prob: "8.1%",
    p90: "5d",
    aiScore: 28,
    status: "low",
  },
  {
    voyage: "Houston→London",
    cargo: "LNG Carrier",
    prob: "22.5%",
    p90: "18d",
    aiScore: 65,
    status: "high",
  },
];

function StatusBadge({ status, t }: { status: string; t: (zh: string, en: string) => string }) {
  const cls =
    status === "high" ? "text-red border-red-dim/50" :
    status === "medium" ? "text-amber border-amber-dim/50" :
    "text-green border-green-dim/50";
  const label =
    status === "high" ? t("高风险", "HIGH") :
    status === "medium" ? t("中风险", "MED") :
    t("低风险", "LOW");
  return (
    <span className={`px-1.5 py-0.5 border text-[9px] tracking-widest font-medium ${cls}`}>
      {label}
    </span>
  );
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 70 ? "text-red" : score >= 40 ? "text-amber" : "text-green";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-12 h-1.5 bg-panel-2 border border-line rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${score >= 70 ? "bg-red" : score >= 40 ? "bg-amber" : "bg-green"}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className={`text-[10px] tabular-nums font-medium ${color}`}>{score}</span>
    </div>
  );
}

export default function Home() {
  const t = useT();
  const { lang } = useLang();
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

  return (
    <>
    {aiFlow && <AiThinkingOverlay flowId={aiFlow} onDone={handleAiDone} />}
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 w-full px-6 py-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left sidebar - Hero branding */}
          <aside className="lg:col-span-4 flex flex-col gap-6">
            {/* Hero card */}
            <div className="panel-raised p-6 flex flex-col gap-4">
              <div className="label-kicker text-navy font-semibold tracking-[0.3em]">
                {t("预测市场风险对冲服务", "PREDICTION-MARKET RISK HEDGING")}
              </div>
              <h1 className="text-2xl md:text-3xl leading-tight font-semibold text-navy">
                {t(
                  "帮助保险公司承保那些他们原本会拒绝的案件",
                  "Helping insurers cover the cases they'd normally turn away",
                )}
              </h1>
              <p className="text-dim text-sm leading-relaxed">
                {t(
                  "我们分析风险、搜索相关预测市场合约、计算对冲成本和潜在赔付，为保险公司设计完整的对冲方案。",
                  "We analyze risk, search relevant prediction-market contracts, calculate hedge cost and potential payout, and design a complete hedge package for insurers.",
                )}
              </p>
              <a
                href="/map?case=valparaiso-copper"
                onClick={triggerAiClick("/map?case=valparaiso-copper", "home-to-map")}
                className="btn-navy px-6 py-2.5 text-xs tracking-widest w-fit inline-block"
              >
                {t("查看演示案例 →", "VIEW DEMO CASE →")}
              </a>
            </div>

            {/* Core capabilities */}
            <div className="panel p-4 flex flex-col gap-3">
              <div className="badge-kicker">{t("核心能力", "CORE CAPABILITIES")}</div>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-start gap-2">
                  <span className="text-accent text-sm">◆</span>
                  <div>
                    <div className="text-text font-semibold">{t("AI 风险 Copilot", "AI Risk Copilot")}</div>
                    <div className="text-dim">{t("读取提单/合同，识别航线、货值、交期", "Reads B/L & contracts, identifies route/value/dates")}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-accent text-sm">◆</span>
                  <div>
                    <div className="text-text font-semibold">{t("参数化赔付", "Parametric Payout")}</div>
                    <div className="text-dim">{t("AIS + 到港数据 + 市场信号交叉触发", "AIS + port data + market signals cross-trigger")}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-accent text-sm">◆</span>
                  <div>
                    <div className="text-text font-semibold">{t("自动对冲引擎", "Auto Hedge Engine")}</div>
                    <div className="text-dim">{t("保费拆单，预测市场 / 运价衍生品 / 再保险", "Premium splits across markets/derivatives/reinsurance")}</div>
                  </div>
                </div>
              </div>
            </div>

          </aside>

          {/* Right panel - Dashboard */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Enterprise Agent Connect Grid */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="badge-kicker">{t("企业智能体连接", "ENTERPRISE AGENT CONNECT")}</div>
                <div className="text-[10px] text-faint tracking-widest">
                  {t("6 个模块 · 全部在线", "6 modules · all online")}
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {AGENT_MODULES.map((mod) => (
                  <div
                    key={mod.id}
                    className="panel p-3 flex flex-col gap-2 group hover:border-line-bright transition-colors cursor-default"
                    style={{ borderTop: `2px solid ${mod.color}` }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold tracking-wide" style={{ color: mod.color }}>
                        {mod.icon} {lang === "zh" ? mod.zh : mod.en}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-green pulse-dot" />
                    </div>
                    <p className="text-[10px] text-dim leading-relaxed flex-1">
                      {lang === "zh" ? mod.descZh : mod.descEn}
                    </p>
                    <div className="flex items-center justify-between text-[9px] text-faint pt-1 border-t border-line/50">
                      <span>{t("状态", "STATUS")}</span>
                      <span className="text-green font-mono tracking-wider">{t("在线", "ACTIVE")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* How it works (3-step) */}
            <section className="flex flex-col gap-4">
              <div className="badge-kicker">{t("工作流程", "HOW IT WORKS")}</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="panel p-5">
                  <div className="text-navy text-lg font-bold mb-1">01</div>
                  <div className="text-sm font-semibold text-navy mb-2">
                    {t("提交风险案件", "Submit risk case")}
                  </div>
                  <div className="text-sm text-dim leading-relaxed">
                    {t(
                      "用户描述风险场景和预期损失。系统读取航线、货值、交期等关键参数。",
                      "User describes the risk scenario and expected loss. The system reads route, cargo value, delivery dates.",
                    )}
                  </div>
                </div>
                <div className="panel p-5">
                  <div className="text-navy text-lg font-bold mb-1">02</div>
                  <div className="text-sm font-semibold text-navy mb-2">
                    {t("AI 分析 + 市场匹配", "AI analyzes + matches markets")}
                  </div>
                  <div className="text-sm text-dim leading-relaxed">
                    {t(
                      "AI 分解关键风险因素，搜索 Polymarket / Kalshi 相关合约，计算对冲成本。",
                      "AI decomposes key risk factors, searches Polymarket / Kalshi for relevant contracts, calculates hedge cost.",
                    )}
                  </div>
                </div>
                <div className="panel p-5">
                  <div className="text-navy text-lg font-bold mb-1">03</div>
                  <div className="text-sm font-semibold text-navy mb-2">
                    {t("获得对冲方案", "Get hedge recommendation")}
                  </div>
                  <div className="text-sm text-dim leading-relaxed">
                    {t(
                      "平台展示对冲成本、潜在赔付、匹配分数和基础风险提示。用户自行决定是否执行。",
                      "Platform shows hedge cost, potential payout, match score, and basis risk warnings. User decides independently.",
                    )}
                  </div>
                </div>
              </div>
              <div className="panel bg-panel-2 p-3 text-xs text-dim leading-relaxed border-gold-dim">
                <span className="text-gold-dim font-semibold">
                  {t("⚠ MVP 声明：", "⚠ MVP NOTICE: ")}
                </span>
                {t(
                  "本平台不是保险，不保证赔付，不执行交易。这是一个测试和推荐工具。收集的数据将用于未来 B2B 保险服务。",
                  "This platform is not insurance, does not guarantee compensation, and does not execute trades. It is a testing and recommendation tool. Collected data will support future B2B insurance services.",
                )}
              </div>
            </section>

            {/* Voyage Risk Table */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="badge-kicker">{t("航次风险总览", "VOYAGE RISK OVERVIEW")}</div>
                <div className="text-[10px] text-faint tracking-widest">{t("最近 4 票货", "Last 4 shipments")}</div>
              </div>
              <div className="panel-raised overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-[11px]">
                    <thead className="text-[9px] text-faint tracking-widest border-b border-line bg-bg-2/50">
                      <tr>
                        <th className="font-medium text-left px-3 py-2">{t("航次", "VOYAGE")}</th>
                        <th className="font-medium text-left px-3 py-2">{t("货物", "CARGO")}</th>
                        <th className="font-medium text-right px-3 py-2">{t("出事概率", "ODDS")}</th>
                        <th className="font-medium text-right px-3 py-2">{t("P90 延误", "P90 DELAY")}</th>
                        <th className="font-medium text-center px-3 py-2">{t("AI 评分", "AI SCORE")}</th>
                        <th className="font-medium text-center px-3 py-2">{t("风险等级", "RISK")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {VOYAGE_RISKS.map((row, i) => (
                        <tr key={i} className="border-b border-line/60 last:border-b-0 hover:bg-navy/5 transition-colors">
                          <td className="px-3 py-2.5 font-mono text-text">{row.voyage}</td>
                          <td className="px-3 py-2.5 text-dim">{row.cargo}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-navy">{row.prob}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-navy">{row.p90}</td>
                          <td className="px-3 py-2.5 text-center">
                            <ScoreBar score={row.aiScore} />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <StatusBadge status={row.status} t={t} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Upload / Connect */}
        <div className="max-w-7xl mx-auto mt-6">
          <UploadBox />
        </div>

        {/* Pain points */}
        <section className="flex flex-col gap-4">
          <div className="badge-kicker">
            {t(
              "保险公司的痛点 — 以及我们如何解决",
              "INSURER PAIN POINTS — AND HOW WE SOLVE THEM",
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PAIN_POINTS.map((p, i) => (
              <div key={i} className="panel p-4">
                <div className="text-xs text-gold-dim font-semibold mb-1 tracking-wider">
                  0{i + 1}
                </div>
                <div className="text-sm font-semibold text-navy mb-1">
                  {t(p.zh, p.en)}
                </div>
                <div className="text-sm text-dim leading-relaxed">
                  {t(p.descZh, p.descEn)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="pt-6 pb-8 border-t border-line text-[10px] text-faint tracking-widest flex items-center justify-between">
          <div>
            PreHedge · {t("DEMO MODE · 模拟数据", "DEMO MODE · mock data")}
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green pulse-dot" />
              {t("系统在线", "SYSTEM ONLINE")}
            </span>
            <span>·</span>
            <span>v0.9.4-mvp</span>
          </div>
        </footer>
      </main>
    </div>
    </>
  );
}
