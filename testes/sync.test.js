// Dois aparelhos na mesma nuvem não perdem nem ressuscitam dados. Rodar: node testes/sync.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'zara-comum.js'), 'utf8');
const clone = v => JSON.parse(JSON.stringify(v));
// O banco (jsonb) devolve os campos em outra ordem
const reordenar = v => Array.isArray(v) ? v.map(reordenar) : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().reverse().map(k => [k, reordenar(v[k])])) : v;
let linha = null, gravacoes = 0, noMeio = null;

const consulta = () => {
    const filtros = []; let acao = 'ler', valor;
    const q = {
        select: () => q, abortSignal: () => q, eq: (c, v) => (filtros.push([c, v]), q), is: (c, v) => (filtros.push([c, v]), q),
        maybeSingle: () => q, update: v => (acao = 'update', valor = clone(v), q), insert: v => (acao = 'insert', valor = clone(v), q),
        then: (ok, erro) => Promise.resolve().then(async () => {
            if (acao === 'ler') return { data: linha && reordenar(clone(linha)), error: null };
            if (noMeio) { const f = noMeio; noMeio = null; await f(); }
            if (acao === 'insert') { assert(!linha); linha = valor; gravacoes++; return { error: null }; }
            if (!linha || !filtros.every(([c, v]) => linha[c] === v)) return { data: [], error: null };
            Object.assign(linha, valor); gravacoes++; return { data: [{}], error: null };
        }).then(ok, erro),
    };
    return q;
};
const cliente = { from: consulta };
function abrir(disco = new Map()) {
    const localStorage = { getItem: k => disco.get(k) ?? null, setItem: (k, v) => disco.set(k, v), removeItem: k => disco.delete(k) };
    const criarSync = new Function('zaraNuvem', 'supabase', 'localStorage', 'window', 'document', 'setInterval', 'console', fonte + '\nreturn criarSync;')(
        cliente, { createClient: () => cliente }, localStorage, { addEventListener() {} }, { addEventListener() {} }, () => {}, { ...console, error() {} });
    const ap = { disco, avisos: [], d: JSON.parse(localStorage.getItem('gym')) || { meds: [], metas: { kcal: 2000 } } };
    const guardar = () => localStorage.setItem('gym', JSON.stringify(ap.d));
    const n = criarSync('gym', () => ap.d, d => { ap.d = { ...ap.d, ...d }; guardar(); }, m => ap.avisos.push(m));
    ap.sync = n.iniciar;
    ap.mudar = f => { f(ap.d); n.marcar(ap.d); guardar(); return n.salvar(); };
    ap.offline = f => { f(ap.d); n.marcar(ap.d); guardar(); };
    return ap;
}
const apps = d => d.meds.flatMap(m => m.apps.map(a => a.id)).sort().join();

(async () => {
    const note = abrir(); await note.sync(); assert.equal(linha, null); // vazio não cria nada
    await note.mudar(d => d.meds.push({ id: 'm', nome: 'A', apps: [] }));
    const cel = abrir(); await cel.sync(); assert.equal(cel.d.meds.length, 1);

    // o caso real: celular marca, notebook desatualizado marca em seguida
    await cel.mudar(d => d.meds[0].apps.push({ id: 'cel' }));
    await note.mudar(d => d.meds[0].apps.push({ id: 'note' }));
    await cel.sync();
    for (const d of [linha.dados, note.d, cel.d]) assert.equal(apps(d), 'cel,note');

    // nada mudou: não grava à toa
    const g = gravacoes; await note.sync(); await cel.sync(); assert.equal(gravacoes, g);

    // exclusão chega ao outro aparelho e não volta
    await cel.mudar(d => { d.meds[0].apps = d.meds[0].apps.filter(a => a.id !== 'note'); });
    await note.mudar(d => { d.meds[0].nome = 'B'; }); await cel.sync();
    assert.equal(apps(linha.dados), 'cel'); assert.equal(cel.d.meds[0].nome, 'B');

    // excluído em um, marcado no outro: a marcação não some
    await cel.mudar(d => { d.meds = []; });
    await note.mudar(d => d.meds[0].apps.push({ id: 'n2' })); await cel.sync();
    assert.equal(apps(cel.d), 'cel,n2');

    // os dois gravam no mesmo instante
    noMeio = () => cel.mudar(d => d.meds[0].apps.push({ id: 'c3' }));
    await note.mudar(d => d.meds[0].apps.push({ id: 'n3' })); await cel.sync();
    assert.equal(apps(linha.dados), 'c3,cel,n2,n3'); assert.equal(apps(cel.d), 'c3,cel,n2,n3');

    // marcou sem internet, fechou e reabriu; o outro mudou nesse meio tempo
    note.offline(d => d.meds[0].apps.push({ id: 'n4' }));
    await cel.mudar(d => d.meds[0].apps.push({ id: 'c4' }));
    const reaberto = abrir(note.disco); await reaberto.sync();
    assert.equal(apps(linha.dados), 'c3,c4,cel,n2,n3,n4');

    // duas abas no mesmo aparelho: a aba velha não apaga o que a nova recebeu
    const disco = reaberto.disco, abaA = abrir(disco), abaB = abrir(disco);
    await abaB.mudar(d => d.meds[0].apps.push({ id: 'b5' }));
    abaA.offline(d => d.meds[0].apps.push({ id: 'a5' }));
    await abrir(disco).sync();
    assert.equal(apps(linha.dados), 'a5,b5,c3,c4,cel,n2,n3,n4');

    // dados do aparelho apagados (com a base sobrando) não apagam a nuvem
    disco.delete('gym'); const limpo = abrir(disco); await limpo.sync();
    assert.equal(apps(linha.dados), apps(limpo.d)); assert.equal(linha.dados.meds.length, 1);

    // aparelho vindo da versão antiga, sem base e com marcação feita antes da primeira conferência: soma
    disco.delete('zara_base_gym'); await cel.mudar(d => d.meds[0].apps.push({ id: 'c6' }));
    const antigo = abrir(disco); await antigo.mudar(d => d.meds[0].apps.push({ id: 'v6' }));
    assert(apps(linha.dados).includes('c6') && apps(linha.dados).includes('v6'));
    // dados sem nenhuma lista preenchida também criam a primeira linha
    linha = null; const semLista = abrir(); await semLista.mudar(d => { d.dias = { h: { provas: { a: true } } }; });
    assert.deepEqual(linha.dados.dias, { h: { provas: { a: true } } });
    assert.deepEqual([note, cel, reaberto, antigo, limpo].flatMap(a => a.avisos), []);
    console.log('sync: ok');
})().catch(e => { console.error(e); process.exit(1); });
