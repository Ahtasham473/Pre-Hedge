"use client";
import { useLang, useT } from "@/app/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function fmtTime(d: Date) {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours(),
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`;
}

const NAV: { label: Record<"zh" | "en", string>; href: string }[] = [
  { label: { zh: "录入", en: "INTAKE" }, href: "/" },
  { label: { zh: "地图", en: "MAP" }, href: "/map" },
  { label: { zh: "报价", en: "QUOTE" }, href: "/quote" },
  { label: { zh: "拆分", en: "SPLIT" }, href: "/split" },
];

export default function TopBar() {
  const { lang, setLang } = useLang();
  const t = useT();
  const pathname = usePathname();
  const [now, setNow] = useState<Date | null>(null);
  const [portfolioCount] = useState(3);

  useEffect(() => {
    setNow(new Date());
    const tt = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tt);
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 bg-bg/80 backdrop-blur-xl border-b border-line">
      <div className="flex items-center gap-4 px-6 py-2 text-[12px] max-w-7xl mx-auto">
        {/* Logo with hex icon */}
        <Link href="/" className="flex items-baseline gap-2.5 no-underline group">
          <div className="relative w-6 h-6 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-full h-full" fill="none">
              <path d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z" stroke="url(#logoGrad)" strokeWidth="1.5"/>
              <path d="M12 6L16.98 8.8V14.2L12 17L7.02 14.2V8.8L12 6Z" fill="url(#logoGrad)" opacity="0.2"/>
              <text x="12" y="13" textAnchor="middle" fill="url(#logoGrad)" fontSize="8" fontWeight="bold" fontFamily="monospace">P</text>
              <defs>
                <linearGradient id="logoGrad" x1="3" y1="2" x2="21" y2="22">
                  <stop stopColor="#7c5cff"/><stop offset="0.5" stopColor="#39d9ff"/><stop offset="1" stopColor="#53f6b0"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="text-navy tracking-[0.3em] font-semibold text-[14px] group-hover:text-text transition-colors">PreHedge</span>
        </Link>

        {/* Main nav - PORTFOLIO / MAP / QUOTE / SPLIT */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.label.en}
              href={n.href}
              className={`px-2.5 py-1.5 text-[10px] tracking-widest font-medium transition-colors flex items-center gap-1.5 ${
                isActive(n.href)
                  ? "text-amber bg-navy/10 border border-line"
                  : "text-faint hover:text-amber hover:bg-panel-2/60 border border-transparent"
              }`}
            >
              {n.label[lang]}
            </Link>
          ))}
        </nav>

        {/* Mobile nav */}
        <nav className="flex lg:hidden items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.label.en}
              href={n.href}
              className={`px-2 py-1 text-[9px] tracking-wider ${
                isActive(n.href) ? "text-amber" : "text-faint"
              }`}
            >
              {n.label[lang].slice(0, 2)}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Data Feed indicator */}
        <div className="hidden md:flex items-center gap-2 text-[9px] text-faint tracking-widest">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green pulse-dot" />
            <span className="text-green">{t("数据源", "DATA FEED")}</span>
          </span>
          <span className="text-line">│</span>
          <span>{t("组合", "PORTFOLIO")} · {portfolioCount}</span>
        </div>

        <button
          type="button"
          className="btn-navy px-3 py-1.5 text-[10px] tracking-widest"
        >
          {t("预约演示", "Request a Demo")}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang("zh")}
            aria-pressed={lang === "zh"}
            className={`px-2 py-0.5 text-[10px] tracking-widest font-medium transition-colors ${
              lang === "zh"
                ? "text-amber bg-navy/10 border border-line-bright"
                : "text-faint hover:text-amber border border-transparent"
            }`}
          >
            中
          </button>
          <button
            type="button"
            onClick={() => setLang("en")}
            aria-pressed={lang === "en"}
            className={`px-2 py-0.5 text-[10px] tracking-widest font-medium transition-colors ${
              lang === "en"
                ? "text-amber bg-navy/10 border border-line-bright"
                : "text-faint hover:text-amber border border-transparent"
            }`}
          >
            EN
          </button>
        </div>

        <div className="text-dim tabular-nums text-[11px] tracking-tight font-mono">
          {now ? fmtTime(now) : "···"}
        </div>
      </div>
    </header>
  );
}
