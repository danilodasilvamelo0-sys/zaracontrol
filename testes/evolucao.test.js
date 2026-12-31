// Registros, recordes, sequência e conquistas da aba Evolução. Rodar: node testes/evolucao.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const ler = a => fs.readFileSync(path.join(__dirname, '..', a), 'utf8').replace(/\r\n/g, '\n');
const fonte = ler('gym.js'), comum = ler('zara-comum.js');
const trecho = (t, de, ate) => { const i = t.indexOf(de), f = t.indexOf(ate, i); assert(i >= 0 && f > i, 'Trecho não encontrado: ' + de); return t.slice(i, f); };
const juntar = new Function(trecho(comum, 'const ehObjeto', '/* Sincroniza os dados') + '\nreturn juntar;')();
const clone = v => JSON.parse(JSON.stringify(v));

// Funções da tela com relógio, campos e avisos de mentira
function abrir(gym, relogio) {
    const campos = {}, avisos = [];
    const document = { getElementById: id => campos[id] ||= { style: {}, value: '', textContent: '', innerHTML: '' }, querySelector: () => null };
    const f = new Function('gym', 'dataLocal', 'document', 'toast', 'esc', `
        const salvarDados=()=>{}, renderTreinos=()=>{}, renderCardio=()=>{}, renderDieta=()=>{}, redesenharTreinos=()=>{}, confirm=()=>true, hojeKey=dataLocal;
        const comVirgula = v => String(v).replace('.',',');
        ${trecho(fonte, 'function lerNumero', 'function calcularMacros')}
        ${trecho(fonte, 'const DIAS_SEMANA', 'function frequenciaMed')}
        ${trecho(fonte, 'function toggleExercicio', '// Não redesenha por cima de uma obs')}
        ${trecho(fonte, 'function marcarRefeicao', 'function renderDieta')}
        ${trecho(fonte, 'function salvarPeso', 'function contarCardio')}
        ${trecho(fonte, '//  EVOLUÇÃO\n', '// Render inicial')}
        return { toggleExercicio, marcarRefeicao, salvarPeso, registrarPeso, salvarCarga, excluirRegistro, textoCarga, calcularEvolucao, lerSerie, graficoSerie, renderEvolucao, somarDias };`)(
        gym, () => relogio.hoje, document, m => avisos.push(m), new Function(trecho(comum, 'function esc', '// Data de hoje') + '\nreturn esc;')());
    return { ...f, campos, avisos, ver: () => f.calcularEvolucao(gym, relogio.hoje) };
}
const novo = () => ({ treinos: [{ id: 't', nome: 'Treino A', exercicios: [{ id: 'e1', nome: 'Supino' }, { id: 'e2', nome: 'Remada' }] }], refeicoes: [{ id: 'r1', nome: 'Café' }, { id: 'r2', nome: 'Almoço' }], meds: [] });
const titulos = e => e.conquistas.map(c => c.titulo);
const dia = (e, t) => e.conquistas.find(c => c.titulo === t)?.data;

// Dados antigos: nada é inventado, nem a partir de "feito", "feitaEm" ou do peso sem data
{
    const g = { ...novo(), peso: 80 }; g.treinos[0].exercicios[0].feito = true; g.refeicoes[0].feitaEm = '2026-12-30';
    const antes = clone(g), e = abrir(g, { hoje: '2026-12-31' }).ver();
    assert(e.vazio); assert.deepEqual([e.conquistas, e.cargas, e.peso.pontos], [[], [], []]);
    assert.equal(e.proxima.titulo, 'Primeiro treino registrado');
    assert.deepEqual(g, antes);
}

// Marcar, desmarcar no mesmo dia e virada de dia, semana e ano
{
    const g = novo(), r = { hoje: '2026-12-31' }, a = abrir(g, r);
    a.toggleExercicio('t', 'e1'); a.toggleExercicio('t', 'e2');
    assert.equal(a.ver().estaSemana.treinos, 1); // dois exercícios, um dia de treino
    a.toggleExercicio('t', 'e1'); a.toggleExercicio('t', 'e2');
    assert(a.ver().vazio);
    a.toggleExercicio('t', 'e1');
    r.hoje = '2027-01-01'; a.toggleExercicio('t', 'e1');  // desmarcar no dia seguinte não apaga ontem
    assert.equal(dia(a.ver(), 'Primeiro treino registrado'), '2026-12-31');
    assert.equal(a.ver().sequencia, 1);                   // hoje ainda sem registro não encerra
    a.toggleExercicio('t', 'e1');
    assert.equal(a.ver().sequencia, 2);
    r.hoje = '2027-01-02'; a.toggleExercicio('t', 'e2');
    assert.equal(dia(a.ver(), '3 dias seguidos com registro'), '2027-01-02');
    assert.equal(dia(a.ver(), 'Primeira semana com 3 treinos'), '2027-01-02'); // semana de 28/12 a 03/01
    r.hoje = '2027-01-04';
    let e = a.ver();
    assert.deepEqual([e.inicioSemana, e.estaSemana.treinos, e.semanaPassada.treinos, e.sequencia, e.maiorSequencia], ['2027-01-04', 0, 3, 0, 3]);
    g.treinos = [];                                       // excluir o treino mantém o que foi conquistado
    assert.equal(a.ver().conquistas.length, e.conquistas.length);
}

// Refeições: o total fica no dia
{
    const g = novo(), r = { hoje: '2026-12-31' }, a = abrir(g, r), todas = 'Primeiro dia com todas as refeições';
    g.refeicoes[0].feitaEm = '2026-12-31';                // marcada hoje, antes da atualização
    a.marcarRefeicao('r2', true);
    assert.equal(dia(a.ver(), todas), '2026-12-31'); assert.equal(a.ver().estaSemana.refeicoes, 2);
    a.marcarRefeicao('r2', false); assert(!titulos(a.ver()).includes(todas));
    a.marcarRefeicao('r2', true);
    r.hoje = '2027-01-01'; g.refeicoes.push({ id: 'r3', nome: 'Jantar' }); g.refeicoes.shift();
    a.marcarRefeicao('r3', true);
    assert.equal(dia(a.ver(), todas), '2026-12-31');
    assert.deepEqual(g.dias['2027-01-01'], { ref: { r3: 1 }, total: 2 });
}

// Cardio já datado conta; menos de 1 minuto, data inválida e data futura não
{
    const g = novo(), a = abrir(g, { hoje: '2026-12-31' });
    g.cardios = [['2026-12-29', 1800], ['2026-12-30', 1790], ['2026-12-31', 10], ['2027-05-01', 9000], ['', 900], [undefined, 900]].map(([data, seg], id) => ({ id, data, seg }));
    let e = a.ver();
    assert.equal(e.estaSemana.seg, 3590); assert.deepEqual(titulos(e), ['Primeiro cardio']);
    assert.deepEqual([e.proxima.titulo, e.proxima.valor, e.proxima.alvo], ['1 hora somada de cardio', 59, 60]);
    g.cardios.push({ id: 'x', data: '2026-12-31', seg: 60 });
    assert.equal(dia(a.ver(), '1 hora somada de cardio'), '2026-12-31');
}

// Marcos longos e primeira semana que ainda cabe
{
    const g = novo(), a = abrir(g, { hoje: '2026-12-31' });
    g.dias = {}; for (let n = 0; n < 30; n++) g.dias[a.somarDias('2026-12-31', -n)] = { ex: { e1: 1 } };
    const e = a.ver();
    for (const t of ['3', '7', '14', '30'].map(n => n + ' dias seguidos com registro')) assert(titulos(e).includes(t), t);
    assert(titulos(e).includes('10 treinos') && titulos(e).includes('25 treinos') && !titulos(e).includes('50 treinos'));
    assert.equal(new Set(titulos(e)).size, titulos(e).length);
    g.dias = { '2027-01-02': { ex: { e1: 1 } } };
    assert.equal(a.calcularEvolucao(g, '2027-01-02').proxima.k, 'sequencia'); // só resta domingo: 3 treinos não cabem
    assert.equal(a.calcularEvolucao({ ...g, dias: { '2026-12-28': { ex: { e1: 1 } }, '2026-12-30': { ex: { e1: 1 } } } }, '2026-12-31').proxima.titulo, 'Primeira semana com 3 treinos');
}

// Carga: vírgula, limites, recorde, correção no mesmo dia e exclusão
{
    const g = novo(), r = { hoje: '2026-12-30' }, a = abrir(g, r), carga = v => a.salvarCarga({ value: v }, 't', 'e1');
    carga('60'); assert.equal(a.textoCarga('e1'), 'Primeiro registro · Recorde: 60 kg');
    for (const v of ['abc', '-5', '0', '1001', '1.234,5']) carga(v);
    assert.deepEqual(g.cargas.e1, { nome: 'Supino', kg: { '2026-12-30': 60 } });
    r.hoje = '2027-01-01'; carga('62,5');
    assert.equal(a.avisos.at(-1), 'Novo recorde: 62,5 kg');
    assert.equal(a.textoCarga('e1'), '+2,5 kg desde 30/12/2026 · Recorde: 62,5 kg');
    assert.deepEqual([dia(a.ver(), 'Recorde em Supino: 62,5 kg'), dia(a.ver(), 'Primeira carga registrada')], ['2027-01-01', '2026-12-30']);
    r.hoje = '2027-01-02'; carga('60');
    assert.equal(a.textoCarga('e1'), '−2,5 kg desde 01/01/2027 · Recorde: 62,5 kg');
    carga(''); assert.equal(a.textoCarga('e1'), 'Última: 62,5 kg em 01/01/2027 · Recorde: 62,5 kg');
    g.treinos = []; assert(titulos(a.ver()).includes('Recorde em Supino: 62,5 kg'));
    a.excluirRegistro('2027-01-01', 'e1'); a.excluirRegistro('2026-12-30', 'e1'); assert.deepEqual(a.ver().cargas, []);
}

// Peso: datado, um por dia, sem virar conquista
{
    const g = novo(), r = { hoje: '2026-12-31' }, a = abrir(g, r), peso = v => { a.campos.evoPeso = { value: v }; a.registrarPeso({ preventDefault() {} }); };
    peso('82,5'); peso(''); peso('10'); peso('82,3');
    r.hoje = '2027-01-01'; peso('28');
    assert.deepEqual(g.pesos, { '2026-12-31': 82.3, '2027-01-01': 28 });
    assert.equal(a.ver().peso.mudanca.toFixed(1), '-54.3'); assert.deepEqual(titulos(a.ver()), []);
    a.excluirRegistro('2027-01-01'); assert.equal(g.peso, 82.3); // o cardio volta a usar o anterior
    assert.equal(a.graficoSerie(a.ver().peso, 'Peso'), '');
    assert.doesNotMatch(a.graficoSerie(a.lerSerie({ '2026-12-30': 80, '2026-12-31': 80 }, r.hoje), 'Peso'), /NaN|Infinity/);
}

// Dois aparelhos no mesmo dia: nada some nem duplica, em qualquer ordem de chegada
{
    const r = { hoje: '2026-12-31' }, base = { ...novo(), cardios: [] };
    const muda = (de, f) => { const g = clone(de); f(abrir(g, r)); return g; };
    const cel = muda(base, a => { a.toggleExercicio('t', 'e1'); a.marcarRefeicao('r1', true); a.salvarCarga({ value: '60' }, 't', 'e1'); });
    const note = muda(base, a => { a.toggleExercicio('t', 'e1'); a.toggleExercicio('t', 'e2'); a.marcarRefeicao('r2', true); a.salvarCarga({ value: '40' }, 't', 'e2'); a.salvarPeso({ value: '80' }); });
    for (const [m, d] of [[cel, note], [note, cel]]) for (const b of [base, undefined]) {
        const j = juntar(b, m, d), e = abrir(j, r).ver();
        assert.deepEqual(j.dias['2026-12-31'].ref, { r1: 1, r2: 1 }); assert.equal(j.dias['2026-12-31'].total, 2);
        assert.deepEqual(Object.keys(j.dias['2026-12-31'].ex).sort(), ['e1', 'e2']);
        assert.deepEqual([e.estaSemana.treinos, e.estaSemana.refeicoes, e.cargas.length, j.pesos['2026-12-31']], [1, 2, 2, 80]);
        assert(titulos(e).includes('Primeiro dia com todas as refeições'));
    }
    // desmarcado em um, outra marcação no outro
    const comumAos2 = juntar(base, cel, note);
    const j = juntar(comumAos2, muda(comumAos2, a => a.toggleExercicio('t', 'e1')), muda(comumAos2, a => a.marcarRefeicao('r1', false)));
    assert.deepEqual([j.dias['2026-12-31'].ex, j.dias['2026-12-31'].ref], [{ e2: 1 }, { r2: 1 }]);
}

// Nome digitado não vira código na aba; um ano cheio continua pequeno
{
    const g = novo(), r = { hoje: '2026-12-31' }, a = abrir(g, r);
    g.treinos[0].nome = g.treinos[0].exercicios[0].nome = '<img src=x>';
    a.salvarCarga({ value: '10' }, 't', 'e1'); g.cargas.e1.kg['2026-12-30'] = 5; a.toggleExercicio('t', 'e1');
    a.renderEvolucao();
    const tela = Object.values(a.campos).map(c => c.innerHTML).join('');
    assert(tela.includes('&lt;img') && !tela.includes('<img') && !/undefined|NaN/.test(tela));

    const id = n => '1766871305123' + String(n).padStart(5, 'x'), ano = { dias: {}, pesos: {}, cargas: {} };
    for (let n = 0; n < 365; n++) {
        const d = a.somarDias('2026-01-01', n), dia = ano.dias[d] = { ref: {}, total: 6 }; ano.pesos[d] = 82.5;
        for (let k = 0; k < 6; k++) dia.ref[id(k)] = 1;
        if (n % 7 < 5) { dia.ex = {}; for (let k = 0; k < 8; k++) { const e = id(n % 5 * 8 + k); dia.ex[e] = 1; (ano.cargas[e] ||= { nome: 'Supino inclinado com halteres', kg: {} }).kg[d] = 62.5; } }
    }
    const kb = JSON.stringify(ano).length / 1024;
    assert(kb < 200, kb + ' KB');
    console.log(`evolucao: ok (um ano cheio: ${kb.toFixed(0)} KB)`);
}
