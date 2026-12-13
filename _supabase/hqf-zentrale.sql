-- HQF Dashboard (dashboard.html): Speicher für Verkäufe, Partner, Abos, Investitionen,
-- Instagram- und Newsletter-Zahlen.
-- Einmalig im Supabase-Dashboard unter "SQL Editor" einfügen und auf "Run" klicken.
--
-- VORHER den Platzhalter ersetzen (nur im SQL Editor, NICHT in dieser Datei speichern):
--   DEINE_ADMIN_EMAIL  -> die E-Mail, mit der du dich auf /admin.html anmeldest
--
-- Nur dein Konto darf lesen und schreiben. Besucher (anon) und alle anderen Konten
-- sehen nichts – auch nicht, wenn sich jemand ein eigenes Konto anlegt.

create table if not exists public.hqf_tracker (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.hqf_tracker enable row level security;
revoke all on public.hqf_tracker from anon;

drop policy if exists hqf_tracker_owner on public.hqf_tracker;
create policy hqf_tracker_owner on public.hqf_tracker
  for all to authenticated
  using      ((auth.jwt() ->> 'email') = 'leonradanovic@icloud.com')
  with check ((auth.jwt() ->> 'email') = 'leonradanovic@icloud.com');
