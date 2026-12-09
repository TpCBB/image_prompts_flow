import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/contexts/ToastContext";
import { ToastContainer } from "@/components/Toast";
import { OfflineBanner } from "@/components/OfflineBanner";
import { resolveAppEdition } from "@/lib/edition";

const edition = resolveAppEdition();
const siteTitle = edition === "nas" ? "AI Image Prompts · NAS 私有版" : "AI Image Prompts · 提示词图库";

export const metadata: Metadata = {
  title: siteTitle,
  description:
    "发现和使用最佳 AI 图像生成提示词，包含 Midjourney、Stable Diffusion 等平台的精选提示词",
  keywords:
    "AI, prompts, 提示词, Midjourney, Stable Diffusion, AI绘画, 图像生成",
  authors: [{ name: "AI Prompts" }],
  openGraph: {
    title: siteTitle,
    description: "发现和使用最佳 AI 图像生成提示词",
    type: "website",
    locale: "zh_CN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh" className="dark">
      <body className="min-h-screen bg-[#182B30] text-[#D8D7D2] font-sans antialiased selection:bg-[#9E291E] selection:text-[#F4F3EF]">
        <ToastProvider>
          <OfflineBanner />
          {children}
          <ToastContainer />
        </ToastProvider>
      </body>
    </html>
  );
}
