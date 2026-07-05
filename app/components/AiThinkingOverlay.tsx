"use client";
import { useLang, useT } from "@/app/lib/i18n";
import { useCallback, useEffect, useRef, useState } from "react";

export interface AiStep {
  icon: string;
  zh: string;
  en: string;
  detailZh: string;
  detailEn: string;
}

export type AiFlowId = "home-to-map" | "map-to-quote" | "quote-to-split";

const AI_FLOWS: Record<AiFlowId, AiStep[]> = {
  "home-to-map": [
    {
      icon: "◆",
      zh: "AI 风险 Copilot 读取案例",
      en: "AI Risk Copilot reads case",
      detailZh: "理解航线、货值、交期和最大损失",
      detailEn: "Understanding route, cargo value, dates, and worst-case loss",
    },
    {
      icon: "◉",
      zh: "预测市场匹配器搜索合约",
      en: "Market Matcher searches contracts",
      detailZh: "Polymarket / Kalshi / Metaculus 并行扫描",
      detailEn: "Scanning Polymarket / Kalshi / Metaculus in parallel",
    },
    {
      icon: "◎",
      zh: "预言机数据流获取实时信号",
      en: "Oracle feed fetches live signals",
      detailZh: "AIS 船位追踪 + 港口到港 + 市场结算数据",
      detailEn: "AIS vessel tracking + port arrivals + market settlement data",
    },
    {
      icon: "▸",
      zh: "自动对冲引擎计算风险概率",
      en: "Hedge Engine calculates odds",
      detailZh: "拟合蒙特卡洛损失分布, 计算 P50/P90/P99 延误",
      detailEn: "Fitting Monte Carlo loss distribution, computing P50/P90/P99 delays",
    },
    {
      icon: "⬡",
      zh: "参数化赔付引擎生成触发器",
      en: "Parametric Payout builds triggers",
      detailZh: "生成双源交叉确认的赔付条件",
      detailEn: "Generating dual-source cross-verified payout conditions",
    },
    {
      icon: "◇",
      zh: "再保险连接器评估超额风险",
      en: "Reinsurer Connect assesses tail risk",
      detailZh: "对接再保层, 管理超额损失分摊",
      detailEn: "Connecting to reinsurance layer, managing excess loss ceding",
    },
  ],
  "map-to-quote": [
    {
      icon: "◉",
      zh: "预测市场匹配器实时重估价格",
      en: "Market Matcher re-prices live",
      detailZh: "取最新 Polymarket 出价/要价, 更新对冲成本",
      detailEn: "Fetching latest Polymarket bid/ask, updating hedge cost",
    },
    {
      icon: "▸",
      zh: "自动对冲引擎优化保费拆单",
      en: "Hedge Engine optimizes split",
      detailZh: "按预测市场 / 衍生品 / 再保险计算最优分层",
      detailEn: "Computing optimal layering across markets / derivatives / reinsurance",
    },
    {
      icon: "◆",
      zh: "AI 风险 Copilot 验证航线变更",
      en: "Risk Copilot verifies route changes",
      detailZh: "检查最近 AIS 轨迹, 确认航线无重大偏移",
      detailEn: "Checking recent AIS tracks, confirming no major route deviation",
    },
    {
      icon: "⬡",
      zh: "参数化赔付引擎锁定赔付公式",
      en: "Parametric Payout locks payout formula",
      detailZh: "固化触发条件、赔付金额、结算时间窗口",
      detailEn: "Solidifying triggers, payout amounts, and settlement time window",
    },
    {
      icon: "◇",
      zh: "再保险连接器获取再保报价",
      en: "Reinsurer Connect fetches quote",
      detailZh: "Swiss Re / Munich Re 给出尾部承保条件",
      detailEn: "Swiss Re / Munich Re providing tail cover terms",
    },
  ],
  "quote-to-split": [
    {
      icon: "▸",
      zh: "自动对冲引擎拆单执行",
      en: "Hedge Engine splits and executes",
      detailZh: "保费拆成多笔独立头寸, 并行下到多个市场",
      detailEn: "Splitting premium into independent positions across venues",
    },
    {
      icon: "◉",
      zh: "预测市场匹配器下买单",
      en: "Market Matcher places orders",
      detailZh: "Polymarket / Kalshi 按锁定价格提交 YES/NO 单",
      detailEn: "Submitting YES/NO orders on Polymarket / Kalshi at locked prices",
    },
    {
      icon: "◎",
      zh: "预言机数据流注册监控",
      en: "Oracle feed registers monitors",
      detailZh: "在 AIS + 港口传感器注册该航次的触发器",
      detailEn: "Registering voyage triggers with AIS + port sensors",
    },
    {
      icon: "◆",
      zh: "AI 风险 Copilot 复核执行",
      en: "Risk Copilot reviews execution",
      detailZh: "对比预期 vs 实际成交价, 确认无滑点风险",
      detailEn: "Comparing expected vs actual fill prices, confirming no slippage",
    },
    {
      icon: "⬡",
      zh: "参数化赔付引擎激活保单",
      en: "Parametric Payout activates policy",
      detailZh: "保单号签发, 72 小时赔付时钟开始",
      detailEn: "Policy number issued, 72h payout clock starts",
    },
    {
      icon: "◇",
      zh: "再保险连接器确认分保",
      en: "Reinsurer Connect confirms cession",
      detailZh: "超额损失分保已到位, 尾部风险已覆盖",
      detailEn: "Excess loss cession in place, tail risk covered",
    },
  ],
};

export { AI_FLOWS };

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

interface Props {
  flowId: AiFlowId;
  onDone: () => void;
}

const FLOW_STAGES: Record<AiFlowId, { fromZh: string; toZh: string; fromEn: string; toEn: string }> = {
  "home-to-map":   { fromZh: "录入", toZh: "地图", fromEn: "INTAKE", toEn: "MAP" },
  "map-to-quote":  { fromZh: "地图", toZh: "报价", fromEn: "MAP",   toEn: "QUOTE" },
  "quote-to-split":{ fromZh: "报价", toZh: "拆分", fromEn: "QUOTE", toEn: "CUSTOMIZE" },
};

export default function AiThinkingOverlay({ flowId, onDone }: Props) {
  const t = useT();
  const { lang } = useLang();
  const steps = AI_FLOWS[flowId];
  const [currentStep, setCurrentStep] = useState(0);
  const [stepState, setStepState] = useState<("pending" | "active" | "done")[]>(
    steps.map(() => "pending"),
  );
  const [key, setKey] = useState(0);
  const mountedRef = useRef(true);
  const [visible, setVisible] = useState(true);

  const run = useCallback(async () => {
    for (let i = 0; i < steps.length; i++) {
      if (!mountedRef.current) break;
      setCurrentStep(i);
      setStepState((prev) => prev.map((s, j) => (j === i ? "active" : s)));
      await sleep(700 + Math.random() * 500);
      if (!mountedRef.current) break;
      setStepState((prev) => prev.map((s, j) => (j === i ? "done" : s)));
    }
    if (!mountedRef.current) return;
    // Brief pause showing all done before navigating
    await sleep(400);
    if (!mountedRef.current) return;
    setVisible(false);
    setTimeout(() => onDone(), 300);
  }, [steps, onDone]);

  useEffect(() => {
    mountedRef.current = true;
    run();
    return () => {
      mountedRef.current = false;
    };
  }, [run]);

  // Re-key on flow change
  useEffect(() => {
    setKey((k) => k + 1);
  }, [flowId]);

  if (!visible) return null;

  return (
    <div
      key={key}
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: "rgba(5, 7, 22, 0.92)",
        backdropFilter: "blur(16px)",
      }}
    >
      <div className="w-full max-w-2xl px-6 py-8 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-accent pulse-dot" />
          <div>
            <div className="badge-kicker text-accent">
              {t("AI 智能体正在运行", "AI AGENTS RUNNING")}
            </div>
            <div className="text-lg text-text font-semibold mt-0.5">
              {t("思考 · 搜索 · 定价 · 执行", "THINKING · SEARCHING · PRICING · EXECUTING")}
            </div>
          </div>
        </div>

        {/* Navigation breadcrumb */}
        <div className="flex items-center gap-2 text-[10px] tracking-widest">
          <span className="px-2 py-0.5 border border-line/50 bg-panel-2/50 text-dim">
            {lang === "zh" ? FLOW_STAGES[flowId].fromZh : FLOW_STAGES[flowId].fromEn}
          </span>
          <span className="text-faint">→</span>
          <span className="px-2 py-0.5 border border-accent/50 bg-accent/10 text-accent font-semibold">
            {lang === "zh" ? FLOW_STAGES[flowId].toZh : FLOW_STAGES[flowId].toEn}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full border border-line bg-panel-2 overflow-hidden rounded-full">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${((currentStep + (stepState[currentStep] === "done" ? 1 : 0)) / steps.length) * 100}%`,
              background: "linear-gradient(90deg, var(--primary), var(--accent))",
            }}
          />
        </div>

        {/* Completed steps summary */}
        {(() => {
          const doneCount = stepState.filter((s) => s === "done").length;
          if (doneCount === 0) return null;
          return (
            <div className="border border-green-dim/50 bg-green/10 px-4 py-2.5">
              <div className="text-[10px] text-green tracking-widest font-semibold mb-1.5">
                {t("已完成", "COMPLETED")} · {doneCount}/{steps.length}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {steps.map((step, i) => {
                  if (stepState[i] !== "done") return null;
                  return (
                    <span key={i} className="text-[11px] text-green-dim flex items-center gap-1.5">
                      <span className="text-green">✓</span>
                      {t(step.zh, step.en)}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Step list */}
        <div className="flex flex-col gap-1.5">
          {steps.map((step, i) => {
            const state = stepState[i];
            const isActive = state === "active";
            const isDone = state === "done";
            return (
              <div
                key={i}
                className={`flex items-start gap-3 px-4 py-2.5 border transition-all duration-300 ${
                  isActive
                    ? "border-accent/70 bg-accent/10"
                    : isDone
                    ? "border-green-dim/50 bg-green/10"
                    : "border-line/40 bg-panel-2/30"
                }`}
              >
                {/* Status icon */}
                <div className="flex-shrink-0 w-6 pt-0.5 text-center">
                  {isDone ? (
                    <span className="text-green text-sm">✓</span>
                  ) : isActive ? (
                    <span className="w-2 h-2 rounded-full bg-accent pulse-dot block mx-auto" />
                  ) : (
                    <span className="text-faint text-[9px]">{step.icon}</span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-sm font-medium ${
                      isDone ? "text-green" : isActive ? "text-accent" : "text-dim"
                    }`}
                  >
                    {t(step.zh, step.en)}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      isDone ? "text-green-dim/80" : isActive ? "text-dim" : "text-faint"
                    }`}
                  >
                    {t(step.detailZh, step.detailEn)}
                  </div>
                </div>

                {/* Status badge */}
                <div className="flex-shrink-0">
                  <span
                    className={`text-[9px] tracking-widest px-1.5 py-0.5 border ${
                      isDone
                        ? "border-green-dim/40 text-green"
                        : isActive
                        ? "border-accent/50 text-accent"
                        : "border-line/30 text-faint"
                    }`}
                  >
                    {isDone
                      ? t("完成", "DONE")
                      : isActive
                      ? t("进行中", "NOW")
                      : t("待处理", "NEXT")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer hint */}
        <div className="text-[10px] text-faint text-center tracking-widest">
          {t("所有 Agent 模块并行运行 · 完成后自动跳转", "ALL AGENT MODULES RUNNING IN PARALLEL · AUTO-NAVIGATING ON COMPLETE")}
        </div>
      </div>
    </div>
  );
}