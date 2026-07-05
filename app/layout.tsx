import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import TopBar from "./components/TopBar";
import "./globals.css";
import { LangProvider } from "./lib/i18n";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PreHedge — 航运事件风险参数化保障",
  description:
    "基于预测市场的风险对冲服务，为保险机构处理复杂事件型风险提供 AI 分析、对冲设计与执行支持。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hans"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LangProvider>
          <TopBar />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
