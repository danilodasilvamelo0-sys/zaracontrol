/* Funções usadas por GYM e Operações: texto seguro, data local e sincronização com a nuvem. */

// Texto digitado pelo usuário, seguro para entrar no HTML (inclusive dentro de value="...").
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

// Data de hoje no horário do aparelho (toISOString usa UTC e vira o dia às 21h).
function dataLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/* Sincroniza o documento inteiro de uma página: vale a alteração mais nova.
   ler()         devolve os dados atuais
   aplicar(d)    recebe os dados da nuvem, guarda no aparelho e redesenha
   avisar(texto) mostra a falha, uma vez só até voltar a funcionar
   shortcut: compara o documento todo; se dois aparelhos mudarem sem internet, fica só a mudança mais nova. */
function criarSync(tabela, ler, aplicar, avisar) {
    const USUARIO = 'default_user';
    const ms = v => Date.parse(v || '') || 0;
    let sb = null, conferido = false, avisou = false, fila = Promise.resolve();
    try {
        sb = supabase.createClient('https://ltwamldgdwqzyssoukzl.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0d2FtbGRnZHdxenlzc291a3psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4NzEzMDUsImV4cCI6MjA4MjQ0NzMwNX0.UVyo0c0BHslB7mCU74Qx8rdo42HA0WPAyDQ6J-FIakE');
    } catch (e) { console.warn('Supabase offline:', e); }

    async function enviar() {
        const dados = ler();
        const { error } = await sb.from(tabela).upsert({
            id: USUARIO, user_id: USUARIO, dados,
            updated_at: dados._localUpdatedAt || new Date().toISOString()
        });
        if (error) throw error;
    }

    async function conferir() {
        const antes = ms(ler()._localUpdatedAt);
        const { data, error } = await sb.from(tabela).select('dados,updated_at').eq('user_id', USUARIO).maybeSingle();
        if (error) throw error; // falha de leitura não é nuvem vazia: não envia nada
        if (!data?.dados) {
            if (Object.values(ler()).some(v => Array.isArray(v) && v.length)) await enviar();
            return;
        }
        const nuvem = ms(data.updated_at);
        // Compara com o estado de antes da leitura: um clique durante a carga não derruba dados mais novos da nuvem.
        if (nuvem > antes || !antes) aplicar({ ...data.dados, _localUpdatedAt: new Date(nuvem).toISOString() });
        else if (ms(ler()._localUpdatedAt) > nuvem) await enviar();
    }

    // Uma operação por vez, para um envio antigo não chegar depois de um novo.
    function sincronizar(forcarConferir) {
        if (!sb) return fila;
        return fila = fila.then(async () => {
            try {
                await (conferido && !forcarConferir ? enviar() : conferir());
                conferido = true; avisou = false;
            } catch (e) {
                console.error('Sincronização:', e);
                conferido = false;
                if (!avisou) { avisou = true; avisar('Não sincronizou. Salvo só neste aparelho.'); }
            }
        });
    }

    window.addEventListener('online', () => sincronizar(true));
    return {
        iniciar: () => sincronizar(true),
        salvar: () => sincronizar(false),
        // Chamar antes de gravar no aparelho. Nunca volta no tempo, mesmo com o relógio atrasado.
        marcar(dados) { dados._localUpdatedAt = new Date(Math.max(Date.now(), ms(dados._localUpdatedAt) + 1)).toISOString(); }
    };
}
