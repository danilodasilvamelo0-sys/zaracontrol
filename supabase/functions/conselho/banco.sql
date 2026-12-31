-- Aparelhos que recebem a notificação. Só a função "conselho" acessa: sem regras e sem permissão para o site.
create table if not exists public.push_inscricoes (
    endpoint text primary key,
    enviado_em timestamptz,
    criado_em timestamptz not null default now()
);
alter table public.push_inscricoes enable row level security;
revoke all on public.push_inscricoes from public, anon, authenticated;
grant select, insert, update, delete on public.push_inscricoes to service_role;

-- 6:00 e 22:00 de Brasília, com duas novas tentativas (o pg_cron usa UTC). A função não repete no mesmo horário.
select cron.schedule('conselho', '0,10,20 1,9 * * *', $c$select net.http_post(url := 'https://ltwamldgdwqzyssoukzl.supabase.co/functions/v1/conselho', body := '{}'::jsonb)$c$);
