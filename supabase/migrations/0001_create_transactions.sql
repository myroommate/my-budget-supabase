-- Supabase MCP 로 my-project 에 적용된 마이그레이션 (기록용)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0 and amount <= 100000000000),
  category text not null check (char_length(category) between 1 and 30),
  memo text check (memo is null or char_length(memo) <= 200),
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index transactions_date_idx on public.transactions (date desc);

alter table public.transactions enable row level security;

-- 로그인 없이 공개 사용 (임시): anon/authenticated 에 조회·추가·삭제 허용
create policy "public read" on public.transactions
  for select to anon, authenticated using (true);
create policy "public insert" on public.transactions
  for insert to anon, authenticated with check (true);
create policy "public delete" on public.transactions
  for delete to anon, authenticated using (true);

revoke update on public.transactions from anon, authenticated;
