create table cert_srs (
  user_id uuid references auth.users not null,
  card_id text not null,
  cert text,
  ease real,
  interval_days real,
  due timestamptz,
  reps int,
  lapses int,
  last_reviewed timestamptz,
  updated_at timestamptz default now(),
  primary key (user_id, card_id)
);

alter table cert_srs enable row level security;

create policy "own rows" on cert_srs
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
