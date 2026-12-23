create table if not exists public.site_content (
  id integer primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant update on public.site_content to authenticated;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content for select
  to anon, authenticated
  using (true);

drop policy if exists "Only the Ascend admin can update site content" on public.site_content;
create policy "Only the Ascend admin can update site content"
  on public.site_content for update
  to authenticated
  using (auth.uid() = 'REPLACE_WITH_ADMIN_USER_UUID'::uuid)
  with check (auth.uid() = 'REPLACE_WITH_ADMIN_USER_UUID'::uuid);

insert into public.site_content (id, content)
values (
  1,
  '{
    "demo": true,
    "description": "Standoff 2 sahnesinde hedefimiz net: birlikte gelişmek, her maçta daha iyisini oynamak ve zirveye yükselmek.",
    "about": "Ascend Esports, Standoff 2 rekabetçi sahnesinde aynı tutkuyu paylaşan oyuncuları bir araya getiriyor. Disiplin, takım oyunu ve sürekli gelişimle kendi hikâyemizi yazıyoruz.",
    "stats": [
      {"label":"KADRO OYUNCUSU","value":"05"},
      {"label":"TAMAMLANAN MAÇ","value":"24"},
      {"label":"KAZANMA ORANI","value":"%68"},
      {"label":"BİRLİKTE YÜKSELİŞ","value":"2024"}
    ],
    "players": [
      {"name":"Xhall","role":"Takım kaptanı","number":"01","tag":"IGL","kills":"—","kd":"—","mvp":"—","image":"assets/ascend-logo.png"},
      {"name":"Oyuncu 02","role":"Keskin nişancı","number":"07","tag":"AWPer","kills":"—","kd":"—","mvp":"—"},
      {"name":"Oyuncu 03","role":"Hücum oyuncusu","number":"11","tag":"Entry","kills":"—","kd":"—","mvp":"—"},
      {"name":"Oyuncu 04","role":"Destek oyuncusu","number":"21","tag":"Support","kills":"—","kd":"—","mvp":"—"},
      {"name":"Oyuncu 05","role":"Esnek oyuncu","number":"99","tag":"Flex","kills":"—","kd":"—","mvp":"—"}
    ],
    "matches": [
      {"date":"2025-03-18","event":"Haftalık Scrim","opponent":"Rakip takım","score":"13 : 9","result":"win","map":"Sandstone"},
      {"date":"2025-03-12","event":"Topluluk Kupası","opponent":"Rakip takım","score":"10 : 13","result":"loss","map":"Province"},
      {"date":"2025-03-06","event":"Hazırlık Maçı","opponent":"Rakip takım","score":"13 : 7","result":"win","map":"Rust"}
    ],
    "tournaments": [
      {"name":"Standoff 2 Topluluk Kupası","year":"2025","result":"Katılım","detail":"Rekabetçi sahnede yeni bir deneyim."},
      {"name":"Açık Eleme Serisi","year":"2025","result":"Katılım","detail":"Her maçta daha güçlü bir takım."},
      {"name":"Ascend Hazırlık Sezonu","year":"2024","result":"Tamamlandı","detail":"Birlikte yükselişimizin ilk adımları."}
    ],
    "socials": {"instagram":"","discord":"","youtube":"","tiktok":""}
  }'::jsonb
)
on conflict (id) do nothing;
