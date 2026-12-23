"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase, type Transaction, type TxType } from "@/lib/supabase";

const CATEGORIES: Record<TxType, string[]> = {
  income: ["월급", "용돈", "부수입", "이자·배당", "기타"],
  expense: ["식비", "카페·간식", "교통", "주거·통신", "쇼핑", "의료", "문화·여가", "교육", "기타"],
};

// 분류별 이모지와 파스텔 색 (Tailwind가 찾을 수 있도록 클래스는 문자열 그대로 둔다)
const CAT_STYLE: Record<string, { emoji: string; bg: string; bar: string }> = {
  식비: { emoji: "🍙", bg: "bg-orange-100", bar: "bg-orange-300" },
  "카페·간식": { emoji: "🧋", bg: "bg-amber-100", bar: "bg-amber-300" },
  교통: { emoji: "🚌", bg: "bg-sky-100", bar: "bg-sky-300" },
  "주거·통신": { emoji: "📱", bg: "bg-violet-100", bar: "bg-violet-300" },
  쇼핑: { emoji: "🛍️", bg: "bg-pink-100", bar: "bg-pink-300" },
  의료: { emoji: "💊", bg: "bg-rose-100", bar: "bg-rose-300" },
  "문화·여가": { emoji: "🎮", bg: "bg-lime-100", bar: "bg-lime-300" },
  교육: { emoji: "📚", bg: "bg-teal-100", bar: "bg-teal-300" },
  월급: { emoji: "💼", bg: "bg-blue-100", bar: "bg-blue-300" },
  용돈: { emoji: "💌", bg: "bg-pink-100", bar: "bg-pink-300" },
  부수입: { emoji: "🪙", bg: "bg-yellow-100", bar: "bg-yellow-300" },
  "이자·배당": { emoji: "🐣", bg: "bg-emerald-100", bar: "bg-emerald-300" },
  기타: { emoji: "✨", bg: "bg-purple-100", bar: "bg-purple-300" },
};
const catStyle = (c: string) => CAT_STYLE[c] ?? CAT_STYLE["기타"];

const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const MAX_AMOUNT = 100_000_000_000;

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function monthRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  return { start: `${ym}-01`, end: `${next}-01` };
}
function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
function formatDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const wd = "일월화수목금토"[new Date(y, m - 1, d).getDay()];
  return `${m}월 ${d}일 (${wd})`;
}

export default function Budget() {
  // 오늘 날짜·이번 달은 기기 시계 기준이라 서버 렌더링 때는 비워 두고, 브라우저에서 채운다.
  const [month, setMonth] = useState<string | null>(null);
  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 입력 폼
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState(""); // 숫자만
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [memo, setMemo] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async (ym: string) => {
    setLoading(true);
    setError(null);
    const { start, end } = monthRange(ym);
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .gte("date", start)
      .lt("date", end)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) setError(`불러오기 실패: ${error.message}`);
    else setItems(data as Transaction[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!month) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 월 변경 시 서버 데이터 동기화
    load(month);
  }, [month, load]);

  // 탭을 켜 둔 채 자정이 지나면, 날짜 칸이 아직 '어제(=그때의 오늘)'라면 새 오늘로 바꿔 준다.
  const lastToday = useRef("");
  useEffect(() => {
    const today = todayStr();
    lastToday.current = today;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 기기 시계는 브라우저에서만 읽는다
    setDate(today);
    setMonth(today.slice(0, 7));

    function syncToday() {
      const now = todayStr();
      if (now === lastToday.current) return;
      const prev = lastToday.current;
      lastToday.current = now;
      setDate((d) => (d === prev ? now : d));
    }
    const timer = setInterval(syncToday, 60_000);
    document.addEventListener("visibilitychange", syncToday);
    window.addEventListener("focus", syncToday);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", syncToday);
      window.removeEventListener("focus", syncToday);
    };
  }, []);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCat = new Map<string, number>();
    for (const t of items) {
      if (t.type === "income") income += t.amount;
      else {
        expense += t.amount;
        byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
      }
    }
    const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
    return { income, expense, balance: income - expense, cats };
  }, [items]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of items) {
      const arr = map.get(t.date) ?? [];
      arr.push(t);
      map.set(t.date, arr);
    }
    return [...map.entries()];
  }, [items]);

  function changeType(next: TxType) {
    setType(next);
    setCategory(CATEGORIES[next][0]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) return setError("금액을 입력해 주세요.");
    if (value > MAX_AMOUNT) return setError("금액이 너무 큽니다.");
    if (!date) return setError("날짜를 선택해 주세요.");

    setSaving(true);
    setError(null);
    const { error } = await supabase.from("transactions").insert({
      type,
      amount: value,
      category,
      memo: memo.trim() || null,
      date,
    });
    setSaving(false);
    if (error) return setError(`저장 실패: ${error.message}`);

    setAmount("");
    setMemo("");
    setDate(todayStr()); // 다음 입력은 다시 오늘 날짜부터
    const ym = date.slice(0, 7);
    if (ym === month) load(ym);
    else setMonth(ym);
  }

  async function handleDelete(t: Transaction) {
    const label = `${t.category} ${won.format(t.amount)}`;
    if (!confirm(`'${label}' 내역을 삭제할까요?`)) return;
    setDeletingId(t.id);
    setError(null);
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    setDeletingId(null);
    if (error) return setError(`삭제 실패: ${error.message}`);
    setItems((prev) => prev.filter((x) => x.id !== t.id));
  }

  const [y, m] = month ? month.split("-").map(Number) : [null, null];
  const isIncome = type === "income";

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-8 sm:pt-12">
      <header className="mb-7 flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-pink-100 text-3xl ring-4 ring-white motion-safe:animate-wiggle">
          🐷
        </div>
        <div className="min-w-0">
          <h1 className="font-paper text-3xl font-bold text-pink-500">꿀꿀 가계부</h1>
          <p className="mt-0.5 text-sm text-plum-soft">받은 용돈, 쓴 돈을 콕콕 기록해요!</p>
        </div>
      </header>

      {/* 입력 */}
      <section className="card mb-6">
        <h2 className="mb-4 font-cute text-xl text-plum">✏️ 오늘의 기록</h2>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-pink-50 p-1 sm:col-span-2" role="radiogroup" aria-label="구분">
            {(["expense", "income"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={type === k}
                onClick={() => changeType(k)}
                className={`rounded-full py-2.5 font-cute text-base transition ${
                  type === k
                    ? k === "income"
                      ? "bg-sky-400 text-white shadow-[0_3px_0_#38a3d6]"
                      : "bg-pink-400 text-white shadow-[0_3px_0_#e0709a]"
                    : "text-plum-soft hover:bg-white/70"
                }`}
              >
                {k === "income" ? "💰 들어온 돈" : "💸 나간 돈"}
              </button>
            ))}
          </div>

          <label className="field">
            <span>얼마예요?</span>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-cute text-lg text-pink-300">₩</span>
              <input
                name="amount"
                inputMode="numeric"
                placeholder="0"
                value={amount ? Number(amount).toLocaleString("ko-KR") : ""}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12))}
                className="input pl-10 text-right font-cute text-xl tabular-nums"
                required
              />
            </div>
          </label>

          <label className="field">
            <span>언제요?</span>
            <input name="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" required />
          </label>

          <div className="field sm:col-span-2">
            <span id="cat-label">어디에 썼어요?</span>
            <div role="radiogroup" aria-labelledby="cat-label" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {CATEGORIES[type].map((c) => {
                const s = catStyle(c);
                const on = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setCategory(c)}
                    className={`flex min-w-0 flex-col items-center gap-0.5 rounded-2xl border-2 px-1 py-2 transition active:scale-95 ${
                      on
                        ? `${s.bg} ${isIncome ? "border-sky-300" : "border-pink-300"} -translate-y-0.5 shadow-[0_3px_0_#f3c6d8]`
                        : "border-pink-50 bg-white hover:border-pink-200"
                    }`}
                  >
                    <span className="text-2xl leading-none" aria-hidden>{s.emoji}</span>
                    <span className="break-keep text-center text-xs font-semibold text-plum">{c}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="field sm:col-span-2">
            <span>한 줄 메모 (안 써도 돼요)</span>
            <input
              name="memo"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              maxLength={200}
              placeholder="예: 친구랑 떡볶이 🍢"
              className="input"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className={`rounded-full py-3 font-cute text-lg text-white transition active:translate-y-1 active:shadow-none disabled:opacity-60 sm:col-span-2 ${
              isIncome
                ? "bg-sky-400 shadow-[0_5px_0_#38a3d6] hover:bg-sky-500"
                : "bg-pink-400 shadow-[0_5px_0_#e0709a] hover:bg-pink-500"
            }`}
          >
            {saving ? "저장 중… 🐷" : isIncome ? "💰 들어온 돈 기록하기" : "💸 나간 돈 기록하기"}
          </button>
        </form>
      </section>

      {error && (
        <p role="alert" className="mb-6 break-words rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
          😵 {error}
        </p>
      )}

      {/* 월 선택 + 요약 */}
      <section className="card mb-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button onClick={() => month && setMonth(shiftMonth(month, -1))} disabled={!month} className="navbtn" aria-label="이전 달">‹</button>
          <h2 className="font-cute text-xl text-plum tabular-nums">🗓️ {month ? `${y}년 ${m}월` : "이번 달"}</h2>
          <button onClick={() => month && setMonth(shiftMonth(month, 1))} disabled={!month} className="navbtn" aria-label="다음 달">›</button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Stat label="💰 들어온 돈" value={summary.income} tile="bg-sky-50 ring-sky-100" text="text-sky-500" />
          <Stat label="💸 나간 돈" value={summary.expense} tile="bg-pink-50 ring-pink-100" text="text-pink-500" />
          <Stat
            label={summary.balance < 0 ? "😢 남은 돈 (앗, 마이너스!)" : "😊 남은 돈"}
            value={summary.balance}
            tile="col-span-2 bg-yellow-50 ring-yellow-100"
            text={summary.balance < 0 ? "text-rose-500" : "text-amber-500"}
          />
        </div>

        {summary.cats.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 font-cute text-base text-plum">🍩 어디에 많이 썼을까?</h3>
            <ul className="space-y-3">
              {summary.cats.map(([cat, sum]) => {
                const pct = (sum / summary.expense) * 100;
                const s = catStyle(cat);
                return (
                  <li key={cat} className="text-sm">
                    <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2">
                      <span className="font-semibold text-plum">
                        <span aria-hidden>{s.emoji}</span> {cat}
                      </span>
                      <span className="tabular-nums text-plum-soft">
                        {won.format(sum)} · {pct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-pink-50">
                      <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${Math.max(pct, 2)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* 목록 */}
      <section className="card">
        <h2 className="mb-4 font-cute text-xl text-plum">
          📒 기록 모아보기 <span className="text-base text-plum-soft">{items.length}개</span>
        </h2>
        {loading ? (
          <p className="py-10 text-center font-cute text-plum-soft">🐷 꿀꿀… 불러오는 중</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center font-cute text-plum-soft">🐣 이번 달은 아직 기록이 없어요!</p>
        ) : (
          <div className="space-y-5">
            {grouped.map(([day, list]) => (
              <div key={day}>
                <h3 className="mb-2 inline-block rounded-full bg-violet-50 px-3 py-1 font-cute text-sm text-violet-500">
                  {formatDay(day)}
                </h3>
                <ul className="space-y-2">
                  {list.map((t) => {
                    const s = catStyle(t.category);
                    const inc = t.type === "income";
                    return (
                      <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-2 ring-pink-50">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${s.bg}`} aria-hidden>
                          {s.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-plum">{t.category}</div>
                          {t.memo && <div className="break-words text-xs text-plum-soft">{t.memo}</div>}
                        </div>
                        <span className={`shrink-0 font-cute text-base tabular-nums ${inc ? "text-sky-500" : "text-pink-500"}`}>
                          {inc ? "+" : "−"}
                          {won.format(t.amount)}
                        </span>
                        <button
                          onClick={() => handleDelete(t)}
                          disabled={deletingId === t.id}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm opacity-50 transition hover:bg-rose-50 hover:opacity-100 disabled:opacity-30"
                          aria-label={`${t.category} ${won.format(t.amount)} 삭제`}
                          title="삭제"
                        >
                          🗑️
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value, tile, text }: { label: string; value: number; tile: string; text: string }) {
  return (
    <div className={`min-w-0 rounded-2xl px-3 py-3 text-center ring-2 ${tile}`}>
      <div className="text-xs font-semibold text-plum-soft">{label}</div>
      <div className={`mt-1 break-all font-cute text-xl tabular-nums ${text}`}>{won.format(value)}</div>
    </div>
  );
}
