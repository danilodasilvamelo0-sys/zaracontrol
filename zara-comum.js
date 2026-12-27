/* Funções usadas pelo GYM: texto seguro, data local e sincronização com a nuvem. */

// Texto digitado pelo usuário, seguro para entrar no HTML (inclusive dentro de value="...").
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

// Data de hoje no horário do aparelho (toISOString usa UTC e vira o dia às 21h).
function dataLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

const ehObjeto = v => !!v && typeof v === 'object' && !Array.isArray(v);
const copiar = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));

// Mesmo conteúdo, sem ligar para a ordem dos campos (o banco devolve em outra ordem).
function iguais(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => iguais(v, b[i]));
    if (!ehObjeto(a) || !ehObjeto(b)) return false;
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => iguais(a[k], b[k]));
}

/* Junta as mudanças de dois aparelhos a partir da última versão em comum (base).
   Listas são juntadas item a item, pelo id. Se os dois mudaram o mesmo campo, vale o deste aparelho.
   Item excluído em um e alterado no outro é mantido. Sem base, nada é excluído. */
function juntar(base, meu, deles) {
    if (iguais(meu, deles) || iguais(deles, base)) return meu;
    if (iguais(meu, base)) return deles;
    const comId = v => Array.isArray(v) && v.every(x => ehObjeto(x) && x.id != null);
    if (comId(meu) && comId(deles)) {
        const mapa = l => new Map((comId(l) ? l : []).map(x => [String(x.id), x]));
        const b = mapa(base), m = mapa(meu), d = mapa(deles);
        return [...new Set([...m.keys(), ...d.keys()])]
            .map(id => juntar(b.get(id), m.get(id), d.get(id))).filter(x => x !== undefined);
    }
    if (ehObjeto(meu) && ehObjeto(deles)) {
        const junto = {};
        new Set([...Object.keys(meu), ...Object.keys(deles)]).forEach(k => {
            const v = juntar(ehObjeto(base) ? base[k] : undefined, meu[k], deles[k]);
            if (v !== undefined) junto[k] = v;
        });
        return junto;
    }
    return meu === undefined ? deles : meu;
}

/* Sincroniza os dados de uma página, juntando o que mudou em cada aparelho.
   Busca novidades ao abrir, ao voltar para a tela, ao reconectar e a cada minuto.
   ler()         devolve os dados atuais
   aplicar(d)    recebe os dados juntados, guarda no aparelho e redesenha
   avisar(texto) mostra a falha, uma vez só até voltar a funcionar */
function criarSync(tabela, ler, aplicar, avisar) {
    const USUARIO = 'default_user';
    const ms = v => Date.parse(v || '') || 0;
    let sb = null, avisou = false, fila = Promise.resolve();
    try {
        sb = supabase.createClient('https://ltwamldgdwqzyssoukzl.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0d2FtbGRnZHdxenlzc291a3psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4NzEzMDUsImV4cCI6MjA4MjQ0NzMwNX0.UVyo0c0BHslB7mCU74Qx8rdo42HA0WPAyDQ6J-FIakE');
    } catch (e) { console.warn('Supabase offline:', e); }

    // Última versão em comum com a nuvem. Fica na memória de cada aba e é gravada junto com os dados dela.
    const CHAVE_BASE = 'zara_base_' + tabela;
    const semHora = d => { const c = copiar(d); delete c._localUpdatedAt; return c; };
    let base = null;
    try { if (ler()._localUpdatedAt) base = JSON.parse(localStorage.getItem(CHAVE_BASE)); } catch { /* sem base: só soma */ }
    function gravarBase() {
        // Sem espaço, melhor ficar sem base do que com uma velha, que pareceria exclusão.
        try { base ? localStorage.setItem(CHAVE_BASE, JSON.stringify(base)) : localStorage.removeItem(CHAVE_BASE); }
        catch { localStorage.removeItem(CHAVE_BASE); }
    }

    // true = sincronizado; false = outro aparelho gravou no meio, repetir
    async function trocar() {
        const inicio = copiar(ler());
        const limite = () => AbortSignal.timeout(20000); // rede travada não pode prender a fila
        const { data, error } = await sb.from(tabela).select('dados,updated_at').eq('user_id', USUARIO).abortSignal(limite()).maybeSingle();
        if (error) throw error; // falha de leitura não é nuvem vazia: não envia nada
        const nuvem = ms(data?.updated_at), antes = ms(inicio._localUpdatedAt);
        // Sem base e com a nuvem mais nova (primeira vez neste aparelho): vale a nuvem, mais o que for clicado durante a carga.
        const comum = base || (data?.dados && (nuvem > antes || !antes) ? semHora(inicio) : undefined);
        const meu = semHora(ler());
        const deles = data?.dados ? semHora(data.dados) : null;
        const junto = deles ? juntar(comum, meu, deles) : meu;
        const enviar = deles ? !iguais(junto, deles) : !!ler()._localUpdatedAt || Object.values(meu).some(v => Array.isArray(v) && v.length); // nuvem vazia: só envia se já houve uso
        const hora = enviar ? new Date(Math.max(Date.now(), nuvem + 1, ms(ler()._localUpdatedAt))).toISOString()
                            : (data?.updated_at || inicio._localUpdatedAt);
        if (!iguais(junto, meu)) aplicar({ ...copiar(junto), _localUpdatedAt: hora });
        if (deles) { base = copiar(deles); gravarBase(); } // já somado aos dados daqui
        if (!enviar) return true;
        const linha = { dados: { ...junto, _localUpdatedAt: hora }, updated_at: hora };
        if (data) {
            // Só grava por cima da versão que acabou de ser lida.
            const alvo = sb.from(tabela).update(linha).eq('user_id', USUARIO);
            const res = await (data.updated_at ? alvo.eq('updated_at', data.updated_at) : alvo.is('updated_at', null)).select('user_id').abortSignal(limite());
            if (res.error) throw res.error;
            if (!res.data.length) return false;
        } else {
            const res = await sb.from(tabela).insert({ id: USUARIO, user_id: USUARIO, ...linha }).abortSignal(limite());
            if (res.error) throw res.error;
        }
        base = copiar(junto); gravarBase();
        return true;
    }

    // Uma operação por vez, para um envio antigo não chegar depois de um novo.
    function sincronizar() {
        if (!sb) return fila;
        return fila = fila.then(async () => {
            try {
                for (let i = 0; !(await trocar()); i++) if (i === 4) throw new Error('Nuvem não aceitou a gravação');
                avisou = false;
            } catch (e) {
                console.error('Sincronização:', e);
                if (!avisou) { avisou = true; avisar('Não sincronizou. Salvo só neste aparelho.'); }
            }
        });
    }

    const seVisivel = () => { if (!document.hidden) sincronizar(); };
    window.addEventListener('online', sincronizar);
    window.addEventListener('focus', seVisivel);
    document.addEventListener('visibilitychange', seVisivel);
    setInterval(seVisivel, 60000);
    return {
        iniciar: sincronizar,
        salvar: sincronizar,
        // Chamar antes de gravar no aparelho. Nunca volta no tempo, mesmo com o relógio atrasado.
        marcar(dados) { gravarBase(); dados._localUpdatedAt = new Date(Math.max(Date.now(), ms(dados._localUpdatedAt) + 1)).toISOString(); }
    };
}
