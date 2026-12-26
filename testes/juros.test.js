// Juros automáticos dos empréstimos. Rodar: node testes/juros.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'financeiro.js'), 'utf8').replace(/\r\n/g, '\n');
const trecho = (inicio, fim) => {
    const i = fonte.indexOf(inicio), f = fonte.indexOf(fim, i);
    assert(i >= 0 && f > i, 'Trecho não encontrado: ' + inicio);
    return fonte.slice(i, f);
};
const app = new Function(`
    let hoje = '2026-12-26', financeiro = { emprestimos: [] };
    const hojeISO = () => hoje, gravarLocal = () => true;
    ${trecho('const mesDe =', '\n')}
    ${trecho('function dataNoMes', '\n    function formatarData')}
    ${trecho('function emprestimosDoMes', '\n    function contasDoMes')}
    ${trecho('function saldoLimitaParcela', 'function abrirModalPagarParcela')}
    ${trecho('function reabrirJuros', 'function removerHistorico')}
    ${trecho('const centavos', '// Lançamento manual')}
    return { lancar: (dia, e) => { hoje = dia; financeiro.emprestimos = [e]; return lancarJurosAutomaticos(); }, recalcularJurosApos, reabrirJuros, centavos,
        mes: (dia, key, e) => { hoje = dia; financeiro.emprestimos = [e]; return emprestimosDoMes(key); } };
`)();
const divida = extra => ({ principal: 1000, taxaJuros: 10, jurosAcumulados: 0, historicoPagamentos: [], ...extra });
const amortizar = (e, valor, data) => {
    e.principal -= valor;
    app.recalcularJurosApos(e, data, -valor);
    e.historicoPagamentos.push({ tipo: 'amortizacao', valor, data });
};

let e = divida();
app.lancar('2026-12-31', e); assert.equal(e.jurosAcumulados, 0);      // antes da virada
app.lancar('2027-01-01', e); assert.equal(e.jurosAcumulados, 100);    // virou
assert.equal(app.lancar('2027-01-31', e), false); assert.equal(e.jurosAcumulados, 100); // uma vez por mês
amortizar(e, 400, '2027-01-10'); assert.equal(e.jurosAcumulados, 100); // janeiro já estava devido
app.lancar('2027-02-01', e); assert.equal(e.jurosAcumulados, 160);    // fevereiro sobre 600
amortizar(e, 100, '2027-01-20'); assert.equal(e.jurosAcumulados, 150); // retroativa: fevereiro sobre 500
app.recalcularJurosApos(e, '2027-01-20', 100); assert.equal(e.jurosAcumulados, 160); // remoção desfaz

e = divida(); app.lancar('2027-03-15', e);                            // meses sem abrir
assert.deepEqual(e.historicoPagamentos.map(h => [h.data, h.valor]), [['2027-01-01', 100], ['2027-02-01', 100], ['2027-03-01', 100]]);

e = divida(); amortizar(e, 400, '2027-01-05'); app.lancar('2027-01-05', e); // amortizou antes de lançar
assert.equal(e.jurosAcumulados, 100);

e = divida({ parcelado: true }); app.lancar('2027-01-01', e); assert.equal(e.jurosAcumulados, 0);
e = divida({ arquivado: true }); app.lancar('2027-01-01', e); assert.equal(e.jurosAcumulados, 0);
e = divida({ taxaJuros: 0 }); app.lancar('2027-02-01', e); e.taxaJuros = 10; app.lancar('2027-02-02', e);
assert.equal(e.jurosAcumulados, 0);                                   // taxa nova não cobra o passado

// Previsão nos meses seguintes
e = divida();
assert.equal(app.mes('2026-12-26', '2026-12', e).jurosDoMes, 0);
assert.equal(app.mes('2026-12-26', '2027-01', e).jurosDoMes, 100);
amortizar(e, 400, '2026-12-27');
assert.equal(app.mes('2026-12-27', '2027-01', e).jurosDoMes, 60);     // amortizou: a previsão cai
app.lancar('2027-01-01', e);
assert.equal(app.mes('2027-01-01', '2027-01', e).jurosDoMes, 60);     // o lançado é igual ao previsto, sem dobrar
assert.equal(app.mes('2027-01-01', '2027-02', e).jurosDoMes, 60);

// Cadastrado com janeiro na tela: começa em janeiro, primeiros juros em fevereiro
e = divida({ jurosAte: '2027-01' });
assert.equal(app.mes('2026-12-26', '2027-01', e).jurosDoMes, 0);
assert.equal(app.mes('2026-12-26', '2027-02', e).jurosDoMes, 100);
app.lancar('2027-01-05', e); assert.equal(e.jurosAcumulados, 0);
app.lancar('2027-02-01', e); assert.equal(e.jurosAcumulados, 100);

// Parcelas fixas: com juros embutidos (12x100 para 1000), todas são cobradas; sem, a cobrança para no saldo
const parcelas = (principal, extra) => {
    const p = divida({ parcelado: true, principal, principalOriginal: principal, totalParcelas: 12, parcelasPagas: 0, valorParcela: 100, diaVencimento: 10, proximaParcelaData: '2027-01-10', ...extra });
    return ['2027-01', '2027-11', '2027-12', '2028-01'].map(k => app.mes('2026-12-26', k, p).parcelasPendentes);
};
assert.deepEqual(parcelas(1000), [100, 100, 100, 0]);
assert.deepEqual(parcelas(1200), [100, 100, 100, 0]);
assert.deepEqual(parcelas(1200, { principal: 1050 }), [100, 50, 0, 0]); // amortização extra

// Remover o pagamento dos juros devolve a cobrança com a data original
e = divida(); app.lancar('2027-01-01', e);
let j = e.historicoPagamentos[0];
j.valor = 80; j.jaPago = 20;
app.reabrirJuros(e, { tipo: 'juros', valor: 20, data: '2027-01-05', dataJuros: '2027-01-01' });
assert.deepEqual([j.valor, j.jaPago, e.historicoPagamentos.length], [100, 0, 1]);
Object.assign(j, { tipo: 'juros', dataPagamento: '2027-01-06' });
assert.equal(app.reabrirJuros(e, j), true);
assert.deepEqual([j.tipo, j.data, j.dataPagamento], ['juros_gerado', '2027-01-01', undefined]);
assert.equal(app.centavos(333.33 - 100.11 - 100.11), 133.11);

// Quitação desfeita meses depois: os juros do período voltam
e = divida({ principal: 1000 });
app.lancar('2027-01-10', e); amortizar(e, 1000, '2027-01-10'); app.lancar('2027-03-05', e);
assert.equal(e.jurosAcumulados, 100);
e.principal = 1000; e.historicoPagamentos = e.historicoPagamentos.filter(h => h.tipo !== 'amortizacao');
app.recalcularJurosApos(e, '2027-01-10', 1000); assert.equal(e.jurosAcumulados, 300);

e = divida({ valorParcela: 200 }); app.lancar('2027-01-01', e); assert.equal(e.jurosAcumulados, 0); // parcela fixa antiga, sem a marca
e = divida({ jurosAcumulados: 100, historicoPagamentos: [{ tipo: 'juros_gerado', valor: 100, data: '2027-01-01' }] });
app.lancar('2027-01-01', e); assert.equal(e.jurosAcumulados, 100);    // já lançado à mão

// Juros do mês: pagos + a pagar, uma única vez dentro do total
const soma = (dia, key, d) => { const m = app.mes(dia, key, d); return [m.juros, m.pago, m.pendente, m.total, m.atraso]; };
e = divida();
assert.deepEqual(soma('2026-12-26', '2026-12', e), [0, 0, 0, 0, 0]);
assert.deepEqual(soma('2026-12-26', '2027-01', e), [100, 0, 100, 100, 0]);
assert.deepEqual(soma('2026-12-26', '2027-06', e), [100, 0, 100, 100, 0]);
amortizar(e, 400, '2026-12-26');
assert.deepEqual(soma('2026-12-26', '2027-01', e), [60, 0, 60, 60, 0]);
e = divida(); app.lancar('2027-01-01', e);                            // pago em parte: 40 pagos, 60 a pagar
Object.assign(e.historicoPagamentos[0], { valor: 60, jaPago: 40 }); e.jurosAcumulados = 60;
e.historicoPagamentos.push({ tipo: 'juros', valor: 40, data: '2027-01-05', dataJuros: '2027-01-01' });
assert.deepEqual(soma('2027-01-05', '2027-01', e), [100, 40, 60, 100, 0]);
assert.deepEqual(soma('2027-01-05', '2027-02', e), [100, 0, 100, 100, 60]); // janeiro vira atraso, fora do total
assert.equal(app.mes('2026-12-26', '2027-01', divida({ parcelado: true, principalOriginal: 1000, totalParcelas: 12, parcelasPagas: 0, valorParcela: 100, diaVencimento: 10, proximaParcelaData: '2027-01-10' })).juros, 0);
console.log('juros: ok');
