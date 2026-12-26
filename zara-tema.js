/* Tema claro (padrão) ou escuro, escolhido no botão do início e válido em todas as páginas. Carregar no <head>, antes do CSS, para a página não piscar.
   As cores ficam em :root[data-tema="escuro"], no CSS de cada página. */
(() => {
    const raiz = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'), claro = meta.content;
    const ICONES = {
        lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
        sol: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>'
    };
    let escuro = false;

    function aplicar() {
        raiz.dataset.tema = escuro ? 'escuro' : 'claro';
        meta.content = escuro ? meta.dataset.escuro : claro;
        const botao = document.querySelector('.btn-tema');
        if (!botao) return;
        botao.setAttribute('aria-pressed', escuro);
        botao.title = escuro ? 'Usar tema claro' : 'Usar tema escuro';
        botao.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${escuro ? ICONES.sol : ICONES.lua}</svg>`;
    }
    function ler() {
        try { escuro = localStorage.getItem('zara_tema') === 'escuro'; } catch (_) {}
        aplicar();
    }

    ler();
    document.addEventListener('DOMContentLoaded', () => {
        aplicar();
        document.querySelector('.btn-tema')?.addEventListener('click', () => {
            escuro = !escuro;
            try { localStorage.setItem('zara_tema', escuro ? 'escuro' : 'claro'); } catch (_) {}
            aplicar();
        });
    });
    window.addEventListener('storage', e => { if (e.key === 'zara_tema' || e.key === null) ler(); }); // outra aba
    window.addEventListener('pageshow', e => { if (e.persisted) ler(); }); // botão voltar do navegador
})();
