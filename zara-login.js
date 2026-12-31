/* Conexão com a nuvem e tela de entrada. Carregar depois do supabase-js e antes do script da página.
   Quem protege os dados são as regras do banco; esta tela só obtém a sessão que elas exigem. */
const zaraNuvem = (() => {
    const CHAVE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0d2FtbGRnZHdxenlzc291a3psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4NzEzMDUsImV4cCI6MjA4MjQ0NzMwNX0.UVyo0c0BHslB7mCU74Qx8rdo42HA0WPAyDQ6J-FIakE';
    let sb = null;

    function estilo() {
        if (document.getElementById('zaraEstilo')) return;
        document.head.insertAdjacentHTML('beforeend', `<style id="zaraEstilo">
            .zara-tela { width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 20px; border: 0; overflow: auto; background: var(--bg); color: var(--text); font: 14px/1.5 'Archivo', system-ui, sans-serif; }
            .zara-tela form { width: 100%; max-width: 360px; margin: 12vh auto 0; padding: 24px; background: var(--s2); border: 1px solid var(--linha); border-radius: 2px; }
            .zara-tela h1 { margin: 0 0 20px; color: var(--text); font: 400 28px/1.2 'Baskervville', Georgia, serif; }
            .zara-tela label { display: block; margin-bottom: 16px; color: var(--text-sub); font-size: 13px; font-weight: 500; }
            .zara-tela input { display: block; width: 100%; height: 44px; margin-top: 6px; padding: 0 12px; box-sizing: border-box; background: var(--s2); border: 1px solid var(--linha-forte); border-radius: 2px; color: var(--text); font: inherit; font-size: 16px; }
            .zara-tela button { width: 100%; height: 44px; border: 0; border-radius: 2px; background: var(--text); color: var(--tinta); font: inherit; font-weight: 600; cursor: pointer; }
            .zara-tela button:disabled { opacity: 0.6; cursor: default; }
            .zara-tela :is(input, button):focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
            .zara-tela p { min-height: 21px; margin: 0 0 12px; color: var(--red); font-size: 13px; }
            .zara-tela p.nota { color: var(--text-sub); }
            .zara-tela button.secundario { margin-top: 8px; background: none; color: var(--text-sub); }
        </style>`);
    }

    /* Trava deste aparelho com Face ID ou digital. Evita que alguém com o celular na mão abra a página;
       quem protege os dados na nuvem continua sendo a senha com as regras do banco. */
    const BIOMETRIA = 'zara_biometria', ABERTO = 'zara_aberto', ESPERA = 5 * 60000; // fora da tela por mais que isso, trava de novo
    const abrir = () => sessionStorage.setItem(ABERTO, Date.now());
    const credencial = () => { const v = localStorage.getItem(BIOMETRIA); return v === 'nao' ? null : v; };
    const bytes = n => crypto.getRandomValues(new Uint8Array(n));

    function telaBiometria(titulo, texto, acao, outra) {
        if (document.getElementById('zaraTrava')) return null;
        estilo();
        document.body.insertAdjacentHTML('beforeend', `<dialog id="zaraTrava" class="zara-tela" aria-labelledby="zaraTravaTitulo"><form>
            <h1 id="zaraTravaTitulo">${titulo}</h1>
            <p role="alert" class="nota">${texto}</p>
            <button>${acao}</button>
            <button type="button" class="secundario">${outra}</button>
        </form></dialog>`);
        const tela = document.getElementById('zaraTrava');
        tela.addEventListener('cancel', e => e.preventDefault());
        tela.addEventListener('close', () => { if (tela.isConnected) tela.showModal(); });
        tela.showModal();
        return tela;
    }
    function travar() {
        const tela = telaBiometria('ZARA', '', 'Abrir com Face ID ou digital', 'Entrar com a senha');
        if (!tela) return;
        const pedir = async () => {
            try {
                const id = Uint8Array.from(atob(credencial()), c => c.charCodeAt(0));
                await navigator.credentials.get({ publicKey: { challenge: bytes(32), allowCredentials: [{ type: 'public-key', id, transports: ['internal'] }], userVerification: 'required' } });
                abrir(); tela.remove();
            } catch { tela.querySelector('p').textContent = 'Não reconhecido. Toque para tentar de novo.'; }
        };
        tela.querySelector('form').addEventListener('submit', e => { e.preventDefault(); pedir(); });
        tela.querySelector('.secundario').addEventListener('click', () => {
            if (!sb) { tela.querySelector('p').textContent = 'Sem internet para entrar com a senha.'; return; }
            // Só destrava depois que a sessão saiu; a trava é oferecida de novo depois da senha
            sb.auth.signOut({ scope: 'local' }).then(() => localStorage.removeItem(BIOMETRIA));
        });
    }
    async function oferecerBiometria() {
        if (localStorage.getItem(BIOMETRIA) || !matchMedia('(pointer: coarse)').matches) return;
        if (!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable()) return;
        const tela = telaBiometria('Abrir com Face ID', 'Neste aparelho, a página passa a pedir seu rosto ou sua digital.', 'Ativar', 'Agora não');
        if (!tela) return;
        tela.querySelector('form').addEventListener('submit', async e => {
            e.preventDefault();
            try {
                const c = await navigator.credentials.create({ publicKey: {
                    challenge: bytes(32), rp: { name: 'ZARA' }, user: { id: bytes(16), name: 'ZARA', displayName: 'ZARA' },
                    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
                    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
                } });
                localStorage.setItem(BIOMETRIA, btoa(String.fromCharCode(...new Uint8Array(c.rawId))));
                abrir(); tela.remove();
            } catch { tela.querySelector('p').textContent = 'Não foi ativado. Tente de novo ou toque em Agora não.'; }
        });
        tela.querySelector('.secundario').addEventListener('click', () => { tela.remove(); localStorage.setItem(BIOMETRIA, 'nao'); });
    }
    const travado = () => credencial() && !(Date.now() - sessionStorage.getItem(ABERTO) < ESPERA);
    if (travado()) travar();
    // Enquanto a página está à vista, renova o prazo; ao voltar depois dele, trava
    setInterval(() => { if (!document.hidden && !document.getElementById('zaraTrava')) { if (travado()) travar(); else abrir(); } }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!document.getElementById('zaraTrava')) abrir(); } else if (travado()) travar(); });

    if (!window.supabase && !localStorage.getItem('sb-ltwamldgdwqzyssoukzl-auth-token')) {
        // Ninguém entrou neste aparelho: sem internet, não mostra os dados guardados
        const tela = telaBiometria('ZARA', 'Conecte-se à internet para entrar.', 'Tentar de novo', '');
        tela?.querySelector('.secundario').remove();
        tela?.querySelector('form').addEventListener('submit', e => { e.preventDefault(); location.reload(); });
    }
    if (!window.supabase) return null; // sem internet: a página segue com os dados do aparelho

    sb = supabase.createClient('https://ltwamldgdwqzyssoukzl.supabase.co', CHAVE, {
        global: {
            // Sem sessão, nada é lido nem gravado: a página trata como falha e mantém os dados do aparelho.
            fetch(url, op) {
                const semSessao = new Headers(op?.headers).get('Authorization') === 'Bearer ' + CHAVE;
                if (semSessao && String(url?.url || url).includes('/rest/')) return Promise.reject(new Error('Entre na sua conta'));
                return fetch(url, op);
            }
        }
    });

    function mostrarEntrada() {
        document.getElementById('zaraTrava')?.remove();
        if (document.getElementById('zaraLogin')) return;
        estilo();
        document.body.insertAdjacentHTML('beforeend', `<dialog id="zaraLogin" class="zara-tela" aria-labelledby="zaraLoginTitulo"><form>
            <h1 id="zaraLoginTitulo">Entrar no ZARA</h1>
            <label>Usuário<input type="text" name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
            <label>Senha<input type="password" name="senha" autocomplete="current-password" required></label>
            <p role="alert"></p>
            <button>Entrar</button>
        </form></dialog>`);
        const tela = document.getElementById('zaraLogin'), form = tela.querySelector('form');
        const erro = tela.querySelector('p'), botao = tela.querySelector('button');
        tela.addEventListener('cancel', e => e.preventDefault());
        tela.addEventListener('close', () => tela.showModal()); // Esc repetido fecha mesmo com preventDefault
        form.addEventListener('submit', async e => {
            e.preventDefault();
            botao.disabled = true; botao.textContent = 'Entrando…'; erro.textContent = '';
            const usuario = form.usuario.value.trim().toLowerCase();
            // O Supabase só aceita e-mail: "zara" vira zara@zaracontrol.invalid (.invalid nunca é de ninguém)
            const email = usuario.includes('@') ? usuario : usuario + '@zaracontrol.invalid';
            const { error } = await sb.auth.signInWithPassword({ email, password: form.senha.value }).catch(error => ({ error })); // armazenamento cheio lança em vez de devolver
            if (!error) {
                abrir();
                if (localStorage.getItem(BIOMETRIA) === 'nao') localStorage.removeItem(BIOMETRIA); // entrou de novo: volta a oferecer
                return location.reload();
            }
            erro.textContent = error.code === 'invalid_credentials' ? 'Usuário ou senha incorretos.'
                : error.code === 'email_not_confirmed' ? 'Esta conta ainda não foi confirmada no Supabase.'
                : error.status === 429 ? 'Muitas tentativas. Espere alguns minutos.'
                : 'Não foi possível entrar. Verifique a internet e tente de novo.';
            botao.disabled = false; botao.textContent = 'Entrar';
        });
        tela.showModal();
    }

    // Falha de rede ao renovar a sessão não é falta de login: quem já entrou continua usando sem internet.
    sb.auth.getSession().then(({ data, error }) => {
        if (!data.session && error?.name !== 'AuthRetryableFetchError') mostrarEntrada();
        else if (data.session) oferecerBiometria();
    });
    sb.auth.onAuthStateChange(evento => { if (evento === 'SIGNED_OUT') mostrarEntrada(); });
    return sb;
})();
