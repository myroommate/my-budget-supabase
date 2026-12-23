import { preconnect } from "react-dom";
import Budget from "./budget";

export default function Home() {
  // 내역 데이터를 받아올 Supabase 서버와 미리 연결해 둔다 (첫 요청의 연결 준비 시간 절약).
  // supabase-js 요청은 쿠키 없이 보내므로 crossOrigin은 anonymous로 맞춘다.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) preconnect(new URL(supabaseUrl).origin, { crossOrigin: "anonymous" });

  // 화면 뼈대(제목·입력 폼·카드)는 서버에서 미리 그려 두고, 날짜와 내역만 브라우저에서 채운다.
  return <Budget />;
}
