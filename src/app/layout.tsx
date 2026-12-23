import type { Metadata } from "next";
import { Jua } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// 둥글둥글한 한글 제목용 글꼴 (한글 글자 수가 많아 미리 불러오기는 끈다)
const jua = Jua({ weight: "400", subsets: ["latin"], preload: false, variable: "--font-jua" });

// 메인 제목용 페이퍼로지 Bold (눈누 배포 파일을 프로젝트에 내려받아 직접 제공)
const paperlogy = localFont({
  src: "./fonts/Paperlogy-7Bold.woff2",
  weight: "700",
  display: "swap",
  variable: "--font-paperlogy",
});

export const metadata: Metadata = {
  title: "가계부",
  description: "Supabase 클라우드 가계부",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${paperlogy.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
