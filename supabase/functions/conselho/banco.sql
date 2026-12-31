-- Aparelhos que recebem a notificação. Só a função "conselho" acessa: sem regras e sem permissão para o site.
create table if not exists public.push_inscricoes (
    endpoint text primary key,
    enviado_em date,
    criado_em timestamptz not null default now()
);
alter table public.push_inscricoes enable row level security;
revoke all on public.push_inscricoes from public, anon, authenticated;
grant select, insert, update, delete on public.push_inscricoes to service_role;

-- 21:00, 21:10 e 21:20 de Brasília (o pg_cron usa UTC). A função não repete no mesmo dia.
select cron.schedule('conselho-21h', '0,10,20 0 * * *', $c$select net.http_post(url := 'https://ltwamldgdwqzyssoukzl.supabase.co/functions/v1/conselho', body := '{}'::jsonb)$c$);
