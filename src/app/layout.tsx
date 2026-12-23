import type { Metadata } from "next";
import { Noto_Sans_KR, Noto_Serif_KR, Source_Code_Pro } from "next/font/google";
import "./globals.css";

// 한글 글꼴은 글자 수가 많아 미리 불러오기는 끈다 (subsets에 korean이 없어 latin만 지정).
const notoSerif = Noto_Serif_KR({
  weight: ["600", "700"],
  subsets: ["latin"],
  preload: false,
  variable: "--font-noto-serif-kr",
});
const notoSans = Noto_Sans_KR({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  preload: false,
  variable: "--font-noto-sans-kr",
});
const sourceCode = Source_Code_Pro({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-source-code-pro",
});

// 화면에서 쓰는 Material Symbols 아이콘만 받아 용량을 줄인다 (이름은 알파벳 순이어야 한다).
const ICONS = [
  "auto_stories", "chevron_left", "chevron_right", "close", "cottage", "delete_outline", "diamond",
  "directions_run", "explore", "gpp_bad", "history_edu", "local_cafe", "local_fire_department",
  "lunch_dining", "menu_book", "military_tech", "payments", "receipt_long", "savings", "science",
  "shopping_bag", "theater_comedy", "toll", "volunteer_activism", "warning",
];
const ICON_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" +
  `&icon_names=${ICONS.join(",")}&display=block`;

export const metadata: Metadata = {
  title: "용의 장부",
  description: "고대 숲과 용의 보물 창고를 지키는 엘프 모험가의 가계부",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${notoSerif.variable} ${notoSans.variable} ${sourceCode.variable} h-full antialiased`}
    >
      <head>
        <link rel="stylesheet" href={ICON_FONT_URL} precedence="default" />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-on-surface">{children}</body>
    </html>
  );
}
