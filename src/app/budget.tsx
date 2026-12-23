"use client";

import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase, type Transaction, type TxType } from "@/lib/supabase";
// 이미지는 정적 import로 불러와야 GitHub Pages의 하위 경로(basePath)가 자동으로 붙는다.
import backdropImg from "./assets/dragon/backdrop.webp";
import crestImg from "./assets/dragon/crest.webp";
import heroImg from "./assets/dragon/hero.webp";
import stateEmptyImg from "./assets/dragon/state-empty.webp";
import stateLoadingImg from "./assets/dragon/state-loading.webp";
import tileBalanceImg from "./assets/dragon/tile-balance.webp";
import tileExpenseImg from "./assets/dragon/tile-expense.webp";
import tileIncomeImg from "./assets/dragon/tile-income.webp";

const CATEGORIES: Record<TxType, string[]> = {
  income: ["월급", "용돈", "부수입", "이자·배당", "기타"],
  expense: ["식비", "카페·간식", "교통", "주거·통신", "쇼핑", "의료", "문화·여가", "교육", "기타"],
};

// 분류별 Material Symbols 아이콘 이름. 새 아이콘을 쓰면 layout.tsx의 ICONS에도 추가한다.
const CAT_ICON: Record<string, string> = {
  식비: "lunch_dining",
  "카페·간식": "local_cafe",
  교통: "directions_run",
  "주거·통신": "cottage",
  쇼핑: "shopping_bag",
  의료: "science",
  "문화·여가": "theater_comedy",
  교육: "menu_book",
  월급: "payments",
  용돈: "volunteer_activism",
  부수입: "military_tech",
  "이자·배당": "savings",
};
// '기타'는 수입·지출에 모두 있어 구분해서 고른다.
const catIcon = (c: string, type: TxType) =>
  CAT_ICON[c] ?? (type === "income" ? "diamond" : "explore");

const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const MAX_AMOUNT = 100_000_000_000;
const MEMO_MAX = 200;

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

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden>
      {name}
    </span>
  );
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

  // 삭제 확인 창
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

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
    if (error) setError(`장부를 불러오지 못했습니다: ${error.message}`);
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
    if (error) return setError(`장부에 새기지 못했습니다: ${error.message}`);

    setAmount("");
    setMemo("");
    setDate(todayStr()); // 다음 입력은 다시 오늘 날짜부터
    const ym = date.slice(0, 7);
    if (ym === month) load(ym);
    else setMonth(ym);
  }

  function askDelete(t: Transaction) {
    setPendingDelete(t);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  async function confirmDelete() {
    const t = pendingDelete;
    closeDialog();
    if (!t) return;
    setDeletingId(t.id);
    setError(null);
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    setDeletingId(null);
    if (error) return setError(`기록을 파기하지 못했습니다: ${error.message}`);
    setItems((prev) => prev.filter((x) => x.id !== t.id));
  }

  const [y, m] = month ? month.split("-").map(Number) : [null, null];
  const isIncome = type === "income";
  const deficit = summary.balance < 0;

  return (
    <>
      {/* 화면 전체를 덮는 판타지 배경 + 글자 대비를 위한 어두운 막 */}
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
        <Image src={backdropImg} alt="" fill sizes="100vw" className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-surface/75 to-background/95" />
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-col gap-gutter-xl px-page-margin py-gutter-xl sm:px-gutter-xl sm:py-section">
        {/* 1. 머리 배너 */}
        <header className="relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-container shadow-2xl">
          <div className="relative h-44 w-full sm:h-56">
            <Image
              src={heroImg}
              alt="드래곤의 보물 창고 앞에 펼쳐진 엘프 모험가의 가죽 장부"
              fill
              sizes="(min-width: 672px) 672px, 100vw"
              loading="eager"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-surface-container/60 to-transparent" />
          </div>
          <div className="relative -mt-12 flex flex-col items-center gap-gutter-md px-gutter-lg pb-gutter-xl text-center">
            <div className="relative h-20 w-20 rounded-full border-2 border-primary bg-surface-container p-gutter-xs shadow-xl motion-safe:animate-ember sm:h-24 sm:w-24">
              <Image
                src={crestImg}
                alt="용과 엘프의 문장"
                width={96}
                height={96}
                loading="eager"
                className="h-full w-full rounded-full object-cover"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="text-balance font-display text-display-lg-mobile text-primary sm:text-display-lg">용의 장부</h1>
              <p className="text-pretty text-body-md text-on-surface-variant">
                고대 숲과 용의 보물 창고를 지키는 엘프 모험가의 가계부
              </p>
            </div>
          </div>
        </header>

        {/* 오류 알림 */}
        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-gutter-md rounded-xl border border-error bg-error-container p-gutter-lg shadow-lg"
          >
            <div className="flex min-w-0 items-start gap-gutter-md">
              <Icon name="gpp_bad" className="mt-0.5 shrink-0 text-headline-md text-error" />
              <div className="flex min-w-0 flex-col gap-gutter-xs">
                <p className="text-title-md text-on-error-container">인장이 어긋났습니다</p>
                <p className="break-words text-body-md text-on-error-container">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="오류 알림 닫기"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-on-error-container hover:bg-surface-container/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              <Icon name="close" className="text-title-md" />
            </button>
          </div>
        )}

        {/* 2. 입력 카드 */}
        <section aria-labelledby="input-title" className="card">
          <header className="card-head">
            <div className="flex items-center gap-gutter-sm">
              <Icon name="auto_stories" className="text-headline-md text-primary" />
              <h2 id="input-title" className="font-display text-headline-md text-primary">오늘의 기록</h2>
            </div>
            <span className="text-label-sm text-outline">수입 · 지출 기입</span>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
            {/* 지출 / 수입 전환 */}
            <div
              className="grid grid-cols-2 gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-gutter-xs"
              role="radiogroup"
              aria-label="기록 유형"
            >
              {(["expense", "income"] as const).map((k) => {
                const on = type === k;
                const onStyle =
                  k === "income"
                    ? "border-secondary bg-secondary-container text-on-secondary-container"
                    : "border-tertiary bg-tertiary-container text-on-tertiary-container";
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => changeType(k)}
                    className={`flex items-center justify-center gap-gutter-xs rounded-lg border px-gutter-sm py-gutter-sm text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-gutter-sm sm:px-gutter-md ${
                      on ? onStyle : "border-transparent text-on-surface-variant hover:bg-surface-container-high"
                    }`}
                  >
                    <Icon name={k === "income" ? "toll" : "local_fire_department"} className="text-title-md" />
                    <span className="whitespace-nowrap">{k === "income" ? "들어온 돈 (수입)" : "나간 돈 (지출)"}</span>
                  </button>
                );
              })}
            </div>

            {/* 금액 · 날짜 */}
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <label className="field">
                <span className="field-label">금액 (얼마인가요?)</span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-gutter-md text-title-md text-primary" aria-hidden>
                    ₩
                  </span>
                  <input
                    name="amount"
                    inputMode="numeric"
                    placeholder="0"
                    value={amount ? Number(amount).toLocaleString("ko-KR") : ""}
                    onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12))}
                    aria-describedby="amount-hint"
                    className="input pl-gutter-xl text-title-lg tabular-nums"
                    required
                  />
                </div>
                <span id="amount-hint" className="field-hint">최대 ₩100,000,000,000</span>
              </label>

              <label className="field">
                <span className="field-label">날짜 (언제인가요?)</span>
                <input
                  name="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input font-mono"
                  required
                />
                <span className="field-hint">기록할 여정의 날짜</span>
              </label>
            </div>

            {/* 분류: 모바일 3열, 데스크톱 5열 */}
            <div className="field gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span id="cat-label" className="field-label">분류 (어디에 쓰였나요?)</span>
                <span className="text-label-sm text-outline">
                  {isIncome ? "수입" : "지출"} {CATEGORIES[type].length}개 분류
                </span>
              </div>
              <div role="radiogroup" aria-labelledby="cat-label" className="grid grid-cols-3 gap-gutter-sm sm:grid-cols-5">
                {CATEGORIES[type].map((c) => {
                  const on = category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCategory(c)}
                      className={`flex min-w-0 flex-col items-center justify-center gap-gutter-xs rounded-xl border p-gutter-sm transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        on
                          ? "border-primary bg-surface-variant text-primary"
                          : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:bg-surface-container-high"
                      }`}
                    >
                      <Icon name={catIcon(c, type)} className="text-title-lg" />
                      <span className="break-keep text-center text-label-sm">{c}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 메모 */}
            <label className="field">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="field-label">여정 메모 (선택)</span>
                <span className="font-mono text-mono-md tabular-nums text-outline">
                  {memo.length} / {MEMO_MAX}
                </span>
              </div>
              <textarea
                name="memo"
                rows={2}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                maxLength={MEMO_MAX}
                placeholder="예: 고대 숲 여관에서 사냥꾼들과 나눈 훈제 고기와 흑맥주"
                className="input resize-y text-body-md"
              />
            </label>

            {/* 저장 (봉랍 인장 버튼) */}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-gutter-sm rounded-xl border border-primary-container bg-primary px-gutter-xl py-gutter-md text-label-lg text-on-primary shadow-lg transition-colors duration-120 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon name="history_edu" className="text-title-md" />
              {saving ? "인장 찍는 중..." : "장부에 새기기"}
            </button>
          </form>
        </section>

        {/* 3. 월 요약 */}
        <section aria-labelledby="month-title" className="card flex flex-col gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <button
              type="button"
              onClick={() => month && setMonth(shiftMonth(month, -1))}
              disabled={!month}
              className="navbtn"
              aria-label="이전 달"
            >
              <Icon name="chevron_left" className="text-title-md" />
            </button>
            <h2 id="month-title" className="font-display text-headline-md tabular-nums text-primary">
              {month ? `${y}년 ${m}월` : "이번 달"}
            </h2>
            <button
              type="button"
              onClick={() => month && setMonth(shiftMonth(month, 1))}
              disabled={!month}
              className="navbtn"
              aria-label="다음 달"
            >
              <Icon name="chevron_right" className="text-title-md" />
            </button>
          </header>

          <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-3">
            <Stat
              image={tileIncomeImg}
              imageAlt="금화와 에메랄드 보물"
              icon="toll"
              label="들어온 돈"
              value={`+${won.format(summary.income)}`}
              tone="text-secondary"
            />
            <Stat
              image={tileExpenseImg}
              imageAlt="용의 불꽃과 청동 주화"
              icon="local_fire_department"
              label="나간 돈"
              value={`−${won.format(summary.expense)}`}
              tone="text-tertiary"
            />
            <Stat
              image={tileBalanceImg}
              imageAlt="호박색 용의 보석"
              icon={deficit ? "warning" : "diamond"}
              label={deficit ? "적자 경보" : "남은 금화"}
              value={won.format(summary.balance)}
              tone={deficit ? "text-error" : "text-primary"}
              valueTone={deficit ? "text-on-error-container" : undefined}
              tile={deficit ? "border-error bg-error-container" : undefined}
              note={deficit ? "금고가 비어갑니다 — 지출이 수입을 넘어섰습니다" : undefined}
            />
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="text-title-md text-on-surface">분류별 모험 경비</h3>
              <span className="text-label-sm text-outline">금액 · 비율</span>
            </div>
            {summary.cats.length === 0 ? (
              <p className="text-body-sm text-outline">
                {loading ? "집계 두루마리를 계산하는 중..." : "표시할 지출 내역이 없습니다."}
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-md">
                {summary.cats.map(([cat, sum]) => {
                  const pct = (sum / summary.expense) * 100;
                  return (
                    <li key={cat} className="flex flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center justify-between gap-x-gutter-sm">
                        <span className="flex min-w-0 items-center gap-gutter-xs text-body-md text-on-surface">
                          <Icon name={catIcon(cat, "expense")} className="shrink-0 text-body-lg text-primary" />
                          <span className="break-words">{cat}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-gutter-sm tabular-nums">
                          <span className="text-body-md text-on-surface">{won.format(sum)}</span>
                          <span className="w-10 text-right font-mono text-mono-md text-outline">{pct.toFixed(0)}%</span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full border border-outline-variant bg-surface-container-lowest">
                        <div className="h-full rounded-full bg-tertiary-container" style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* 4. 기록 목록 */}
        <section aria-labelledby="records-title" className="card flex flex-col gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Icon name="receipt_long" className="text-headline-md text-primary" />
              <h2 id="records-title" className="font-display text-headline-md text-primary">여정 기록 목록</h2>
            </div>
            <span className="rounded-full border border-outline-variant bg-surface-container-highest px-gutter-md py-gutter-xs text-label-md tabular-nums text-on-surface-variant">
              총 {loading ? 0 : items.length}건
            </span>
          </header>

          {loading ? (
            <StateNote
              image={stateLoadingImg}
              imageAlt="고대 두루마리를 펼치는 중"
              title="고대 두루마리를 펼치는 중..."
              body="보물 창고의 기록을 불러오고 있습니다."
              titleTone="text-primary"
            />
          ) : items.length === 0 ? (
            <StateNote
              image={stateEmptyImg}
              imageAlt="비어 있는 보물 상자"
              title="아직 이번 달에 기록된 여정이 없습니다"
              body="위 장부에 첫 금화의 흐름을 새겨 보물 창고를 채워보세요."
              titleTone="text-on-surface"
            />
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              {grouped.map(([day, list]) => (
                <div key={day} className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <h3 className="inline-flex items-center rounded-sm border border-outline-variant bg-surface-variant px-gutter-md py-gutter-xs text-label-md text-primary">
                      {formatDay(day)}
                    </h3>
                    <div className="h-px flex-1 bg-outline-variant" />
                  </div>
                  <ul className="flex flex-col gap-gutter-sm">
                    {list.map((t) => {
                      const inc = t.type === "income";
                      return (
                        <li
                          key={t.id}
                          className="flex items-start justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low p-gutter-md transition-colors duration-120 hover:border-outline"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-gutter-md">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-high ${
                                inc ? "text-secondary" : "text-primary"
                              }`}
                            >
                              <Icon name={catIcon(t.category, t.type)} className="text-title-lg" />
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                              <span className="break-words text-title-md text-on-surface">{t.category}</span>
                              {t.memo && <p className="break-words text-body-sm text-on-surface-variant">{t.memo}</p>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-gutter-sm">
                            <span className={`text-title-md tabular-nums ${inc ? "text-secondary" : "text-tertiary"}`}>
                              {inc ? "+" : "−"}
                              {won.format(t.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => askDelete(t)}
                              disabled={deletingId === t.id}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-outline transition-colors duration-120 hover:bg-surface-container-high hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error disabled:opacity-30"
                              aria-label={`${t.category} ${won.format(t.amount)} 기록 파기`}
                              title="기록 파기"
                            >
                              <Icon name="delete_outline" className="text-title-md" />
                            </button>
                          </div>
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

      {/* 삭제 확인 창 */}
      <dialog
        ref={dialogRef}
        role="alertdialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        onClose={() => setPendingDelete(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-outline-variant bg-surface-container p-gutter-xl text-on-surface shadow-2xl backdrop:bg-scrim/80"
      >
        <header className="mb-gutter-md flex items-center gap-gutter-sm">
          <Icon name="warning" className="text-headline-md text-error" />
          <h2 id="delete-title" className="font-display text-title-lg text-on-surface">기록을 파기할까요?</h2>
        </header>
        <p id="delete-desc" className="mb-gutter-xl break-words text-body-md text-on-surface-variant">
          {pendingDelete && (
            <strong className="text-on-surface">
              {pendingDelete.category} {won.format(pendingDelete.amount)}
            </strong>
          )}{" "}
          기록을 지우면 되돌릴 수 없습니다. 정말로 파기하시겠습니까?
        </p>
        <footer className="flex justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={closeDialog}
            className="rounded-lg border border-outline-variant bg-surface-container-high px-gutter-lg py-gutter-sm text-label-lg text-on-surface hover:bg-surface-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            돌아가기
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="rounded-lg border border-error bg-error-container px-gutter-lg py-gutter-sm text-label-lg text-on-error-container hover:bg-tertiary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
          >
            기록 파기
          </button>
        </footer>
      </dialog>
    </>
  );
}

function Stat({
  image,
  imageAlt,
  icon,
  label,
  value,
  tone,
  valueTone,
  tile,
  note,
}: {
  image: StaticImageData;
  imageAlt: string;
  icon: string;
  label: string;
  value: string;
  tone: string;
  valueTone?: string;
  tile?: string;
  note?: string;
}) {
  return (
    <div
      className={`flex min-w-0 flex-col overflow-hidden rounded-xl border ${
        tile ?? "border-outline-variant bg-surface-container-low"
      }`}
    >
      <div className="relative h-20 w-full">
        <Image src={image} alt={imageAlt} fill sizes="(min-width: 640px) 200px, 100vw" className="object-cover" />
        <div
          className={`absolute inset-0 bg-gradient-to-t to-transparent ${
            tile ? "from-error-container" : "from-surface-container-low"
          }`}
        />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-gutter-xs p-gutter-md pt-gutter-xs">
        <div className={`flex items-center gap-gutter-xs ${tone}`}>
          <Icon name={icon} className="text-title-md" />
          <span className="text-label-md">{label}</span>
        </div>
        <p className={`break-all text-title-lg tabular-nums ${valueTone ?? tone}`}>{value}</p>
        {note && <p className="text-body-sm text-error">{note}</p>}
      </div>
    </div>
  );
}

function StateNote({
  image,
  imageAlt,
  title,
  body,
  titleTone,
}: {
  image: StaticImageData;
  imageAlt: string;
  title: string;
  body: string;
  titleTone: string;
}) {
  return (
    <div className="flex flex-col items-center gap-gutter-md py-gutter-xl text-center">
      <Image
        src={image}
        alt={imageAlt}
        width={192}
        height={144}
        className="h-36 w-48 rounded-xl border border-outline-variant object-cover shadow-md"
      />
      <p className={`font-display text-title-md ${titleTone}`}>{title}</p>
      <p className="text-body-sm text-on-surface-variant">{body}</p>
    </div>
  );
}
