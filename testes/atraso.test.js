// Despesa cadastrada em mês futuro não pode aparecer em atraso. Rodar: node testes/atraso.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'financeiro.js'), 'utf8').replace(/\r\n/g, '\n');
const trecho = (inicio, fim) => {
    const i = fonte.indexOf(inicio), f = fonte.indexOf(fim, i);
    assert(i >= 0 && f > i, 'Trecho não encontrado: ' + inicio);
    return fonte.slice(i, f);
};
const criar = new Function('Date', 'mesSelecionado', 'anoSelecionado', `
    const campos = {}, nada = () => {};
    const campo = id => campos[id] = campos[id] || { value: '', innerHTML: 'x', dataset: {}, classList: { add: nada }, closest: () => null };
    const document = { getElementById: campo, querySelector: () => null, querySelectorAll: () => [] }, window = {};
    const financeiro = { despesasFixas: [], despesasFixasMes: {}, despesasVariaveis: [], despesasAvulsas: [], emprestimos: [], arquivados: { emprestimos: [] } };
    const salvarDados = nada, gravarLocal = nada, esconderForm = nada, renderizar = nada, mostrarStatus = nada;
    ${trecho('function getMesAnoKey', 'function getMesAnteriorKey')}
    ${trecho('function hojeISO', 'function formatarData')}
    ${trecho('const mesDe =', '// Tudo o que falta pagar')}
    ${trecho('function getDataVencimento', 'function filtrarPorMes')}
    ${trecho('function getStatusVencimento', '// Nunca repete neste aparelho')}
    ${trecho('let _ultimoId', '// ==========')}
    ${trecho('function mostrarForm', 'function esconderForm')}
    ${trecho('function salvarDespesaFixa', '// ── Adiar despesa')}
    const fecharModal = nada; let itemEditando;
    ${trecho('function salvarEdicaoModelo', 'function encerrarDespesaFixa')}
    ${trecho('function salvarDespesaVariavel', '// ==========')}
    ${trecho('function salvarDespesaAvulsa', 'function togglePagoAvulsa')}
    ${trecho('function limparDadosAntigos', 'async function init')}
    ${trecho('const centavos', '// Na virada do mês')}
    ${trecho('function saldoLimitaParcela', 'function abrirModalPagarParcela')}
    return {
        cadastrar(tipo, valores) {
            mostrarForm(tipo[0].toLowerCase() + tipo.slice(1));
            Object.entries(valores).forEach(([k, v]) => Object.assign(campo(tipo[0].toLowerCase() + tipo.slice(1) + k), v === true ? { checked: true } : { value: v }));
            ({ DespesaFixa: salvarDespesaFixa, DespesaVariavel: salvarDespesaVariavel, DespesaAvulsa: salvarDespesaAvulsa })[tipo]();
        },
        ver(ano, mes) { anoSelecionado = ano; mesSelecionado = mes; gerarInstanciasDespesasFixas(); return contasDoMes(); },
        mudarInicio(mes) {
            const m = financeiro.despesasFixas[0];
            itemEditando = { id: m.id };
            Object.entries({ Descricao: m.descricao, Valor: m.valor, Categoria: m.categoria, Dia: m.diaVencimento, Inicio: mes })
                .forEach(([k, v]) => { campo('edit' + k).value = String(v); });
            campo('editVaria').checked = false;
            salvarEdicaoModelo();
        },
        limpar: limparDadosAntigos,
        vencida: data => getStatusVencimento(data, false).classe === 'vencido',
        financeiro
    };
`);
const abrir = (hoje, mes, ano) => criar(class extends Date {
    constructor(...a) { a.length ? super(...a) : super(hoje + 'T12:00:00'); }
    static now() { return new Date(hoje + 'T12:00:00').getTime(); }
}, mes, ano);
const resumo = c => [c.pendente, c.atraso];

// Fixa cadastrada com janeiro na tela: dezembro não é cobrado, nem depois de navegar por ele
let app = abrir('2026-12-26', '01', 2027);
app.cadastrar('DespesaFixa', { Descricao: 'Aluguel', Valor: '100', Dia: '10' });
assert.deepEqual(resumo(app.ver(2026, '12')), [0, 0]);
assert.deepEqual(resumo(app.ver(2027, '01')), [100, 0]);
assert.equal(app.vencida('2027-01-10'), false);
assert.deepEqual(resumo(app.ver(2027, '02')), [100, 0]);

// Fixa cadastrada em dezembro, já vencida: o atraso verdadeiro continua aparecendo
app = abrir('2026-12-26', '12', 2026);
app.cadastrar('DespesaFixa', { Descricao: 'Aluguel', Valor: '100', Dia: '10' });
app.ver(2026, '12');
assert.deepEqual(resumo(app.ver(2027, '01')), [100, 100]);

// "Começa em" corrige a que ficou retroativa: some o atraso e a cobrança de dezembro
app.mudarInicio('2027-01');
assert.deepEqual(resumo(app.ver(2027, '01')), [100, 0]);
assert.deepEqual(resumo(app.ver(2026, '12')), [0, 0]);

// Avulsa e parcelada: a data sugerida acompanha o mês que está na tela
app = abrir('2026-12-26', '01', 2027);
app.cadastrar('DespesaAvulsa', { Descricao: 'Presente', Valor: '50' });
app.cadastrar('DespesaVariavel', { Descricao: 'TV', ValorTotal: '30' });
assert.equal(app.financeiro.despesasAvulsas[0].data, '2027-01-01');
assert.deepEqual(resumo(app.ver(2027, '01')), [80, 0]);

// No mês corrente, a sugestão continua sendo hoje
app = abrir('2026-12-26', '12', 2026);
app.cadastrar('DespesaAvulsa', { Descricao: 'Mercado', Valor: '50' });
assert.equal(app.financeiro.despesasAvulsas[0].data, '2026-12-26');

// Cadastrada em dezembro de 2027: nenhum mês anterior é cobrado
app = abrir('2026-12-26', '12', 2027);
app.cadastrar('DespesaFixa', { Descricao: 'Seguro', Valor: '100', Dia: '10' });
for (let m = 12; m < 24; m++) assert.deepEqual(resumo(app.ver(2026 + Math.floor((m - 1) / 12), String((m - 1) % 12 + 1).padStart(2, '0'))), [0, 0]);
assert.deepEqual(resumo(app.ver(2027, '12')), [100, 0]);

// Gravada pela versão antiga com dezembro de 2027 na tela: o início é recuperado ao abrir a página
app.financeiro.despesasFixas[0].mesInicio = '2026-12'; app.ver(2026, '12');
assert.deepEqual(resumo(app.ver(2027, '01')), [100, 100]);
app.limpar();
assert.equal(app.financeiro.despesasFixas[0].mesInicio, '2027-12');
assert.deepEqual(resumo(app.ver(2027, '01')), [0, 0]);
app.mudarInicio('2026-12'); app.limpar();                              // escolha do usuário é respeitada
assert.equal(app.financeiro.despesasFixas[0].mesInicio, '2026-12');

// Cadastro legítimo de dezembro não é alterado, mesmo com meses futuros já abertos
app = abrir('2026-12-26', '12', 2026);
app.cadastrar('DespesaFixa', { Descricao: 'Luz', Valor: '100', Dia: '10' });
app.ver(2027, '01'); app.ver(2027, '12'); app.limpar();
assert.equal(app.financeiro.despesasFixas[0].mesInicio, '2026-12');
console.log('atraso: ok');
