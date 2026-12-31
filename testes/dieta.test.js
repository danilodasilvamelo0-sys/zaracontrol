// Busca e cálculo dos alimentos da dieta. Rodar: node testes/dieta.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'gym.js'), 'utf8').replace(/\r\n/g, '\n');
const i = fonte.indexOf('// ── CÁLCULO DOS ALIMENTOS'), f = fonte.indexOf('function abrirModalAlimento', i);
assert(i >= 0 && f > i, 'Trecho não encontrado');
const { lerNumero, calcularMacros, referenciaDe, opcoesAlimentos, buscarAlimentos, emUso, trocasDe, usarOpcao, tirarOpcao } =
    new Function(fonte.slice(i, f) + '\nreturn { lerNumero, calcularMacros, referenciaDe, opcoesAlimentos, buscarAlimentos, emUso, trocasDe, usarOpcao, tirarOpcao };')();

const arroz = ['Arroz branco cozido', 128, 2.5, 28.1, 0.2, { 'colher de sopa': 25 }];
const ovo = ['Ovo de galinha cozido', 146, 13.3, 0.6, 9.5, { unidade: 50 }];
const tabela = [['Pão com ovo', 200, 9, 25, 7], arroz, ovo, ['Feijão carioca', 76, 4.8, 13.6, 0.5], ['Chuva de uva', 1, 0, 0, 0]];
const nomes = t => buscarAlimentos(t, tabela).map(x => x[0]);

assert.deepEqual(nomes('FEIJAO'), ['Feijão carioca']);                       // acento e maiúscula
assert.deepEqual(nomes('cozido arr'), ['Arroz branco cozido']);              // qualquer ordem, palavra incompleta
assert.deepEqual(nomes('ovos'), ['Ovo de galinha cozido', 'Pão com ovo']);   // plural; quem começa com o termo vem antes
assert.deepEqual(nomes('huva'), []);                                         // só do começo da palavra
assert.deepEqual(nomes('  '), []);

assert.deepEqual(['1,5', '1.5', ' 30 ', '', '0'].map(lerNumero), [1.5, 1.5, 30, 0, 0]);
['abc', '-5', '1.234,5', ','].forEach(t => assert(Number.isNaN(lerNumero(t)), t));

assert.deepEqual(calcularMacros(arroz, 150), [192, 3.8, 42.2, 0.3]);
assert.deepEqual(calcularMacros(ovo, 100), [146, 13.3, 0.6, 9.5]);

// Salvo com os valores da tabela volta à tabela; ajustado ou de fora vira opção própria, por 100 g
const daTabela = { nome: 'arroz branco cozido', qtd: 150, kcal: 192, prot: 3.8, carb: 42.2, gord: 0.3 };
const ajustado = { nome: 'Ovo de galinha cozido', qtd: 50, kcal: 80, prot: 6, carb: 0, gord: 5 };
const proprio = { nome: 'Bolo da mãe', qtd: 40, kcal: 120, prot: 2, carb: 20, gord: 4 };
assert.equal(referenciaDe(daTabela, tabela), arroz);
assert.deepEqual(referenciaDe(ajustado, tabela), ['Ovo de galinha cozido', 160, 12, 0, 10, { unidade: 50 }]);
const opcoes = opcoesAlimentos([{ alimentos: [daTabela, ajustado, proprio] }, { alimentos: [{ ...proprio, kcal: 160 }, { nome: 'Água', qtd: 200 }] }], tabela);
assert.equal(opcoes.length, tabela.length + 2);
assert.deepEqual(buscarAlimentos('bolo', opcoes)[0].slice(0, 5), ['Bolo da mãe', 400, 5, 50, 10]); // vale o último salvo
// Substituições: usar e voltar não perde nada
const clone = v => JSON.parse(JSON.stringify(v));
const base = { refeicoes: [{ id: 'r', alimentos: [
    { id: 'a', nome: 'Arroz', qtd: 400, kcal: 512, trocas: [{ id: 'x', nome: 'Macarrão', qtd: 400, kcal: 632 }, { id: 'y', nome: 'Mandioca', qtd: 400, kcal: 500 }] },
    { id: 'f', nome: 'Frango', qtd: 130, kcal: 206.7 }] }], metas: { kcal: 3600, agua: 4 } };
const arrozDe = d => d.refeicoes[0].alimentos[0];
const ids = l => l.map(o => o.id);
const estado = d => [emUso(arrozDe(d)).id, ...ids(trocasDe(arrozDe(d)))];
const mudar = f => { const d = clone(base); f(arrozDe(d), d); return d; };
assert.deepEqual(trocasDe(base.refeicoes[0].alimentos[1]), []); // dado antigo, sem o campo
const ida = mudar(a => usarOpcao(a, 'x'));
assert.deepEqual(estado(ida), ['x', 'a', 'y']);
assert.deepEqual(estado(mudar(a => { usarOpcao(a, 'x'); usarOpcao(a, 'a'); })), estado(base));
// Original excluído some da lista, mas volta se a opção em uso deixar de existir
assert.deepEqual(estado(mudar(a => { usarOpcao(a, 'x'); tirarOpcao(a, 'a'); })), ['x', 'y']);
assert.deepEqual(estado(mudar(a => { usarOpcao(a, 'x'); tirarOpcao(a, 'a'); a.trocas.shift(); })), ['a', 'y']);
assert.deepEqual(estado(mudar(a => tirarOpcao(a, 'x'))), ['a', 'y']);
assert(opcoesAlimentos(base.refeicoes, []).some(o => o[0] === 'Mandioca'));

// Dois aparelhos, com a função juntar de verdade: ids únicos, mesma ordem e nenhuma opção a mais ou a menos
const comum = fs.readFileSync(path.join(__dirname, '..', 'zara-comum.js'), 'utf8').replace(/\r\n/g, '\n');
const juntar = new Function(comum.slice(comum.indexOf('const ehObjeto'), comum.indexOf('/* Sincroniza os dados')) + '\nreturn juntar;')();
const outros = {
    usouOutra: a => usarOpcao(a, 'y'), editouOriginal: a => { a.qtd = 300; a.kcal = 384; }, editouUsada: a => { a.trocas[0].qtd = 200; },
    mudouAgua: (a, d) => { d.metas.agua = 3; }, voltou: a => { usarOpcao(a, 'x'); usarOpcao(a, 'a'); },
};
for (const [nome, f] of Object.entries(outros)) for (const [m, d] of [[ida, mudar(f)], [mudar(f), ida]]) {
    const j = juntar(base, m, d);
    assert.deepEqual(ids(j.refeicoes[0].alimentos), ['a', 'f'], nome);
    assert.deepEqual(estado(j).sort(), ['a', 'x', 'y'], nome);
}
const junto = juntar(base, ida, mudar(outros.editouOriginal));
assert.deepEqual([emUso(arrozDe(junto)).nome, arrozDe(junto).nome, arrozDe(junto).qtd, arrozDe(junto).kcal], ['Macarrão', 'Arroz', 300, 384]);
const duasNovas = juntar(base, mudar(a => a.trocas.push({ id: 'n1', nome: 'Nhoque' })), mudar(a => a.trocas.push({ id: 'n2', nome: 'Quinoa' })));
assert.deepEqual(estado(duasNovas), ['a', 'x', 'y', 'n1', 'n2']);

// Salvar alimento, totais e água pelo código da tela, com campos de mentira
const campos = {}, avisos = [];
const el = id => campos[id] ||= { style: {}, value: '', textContent: '', setAttribute() {}, removeAttribute() {}, focus() {}, select() {} };
const tela = new Function('gym', 'document', 'esc', 'getRefIcon', 'toast',
    `const salvarDados=()=>{}, abrirModal=()=>{}, fecharModal=()=>{}, setTimeout=()=>{}, gerarId=()=>'novo', hojeKey=()=>gym.hoje, registrarRefeicoes=()=>{};
    ${fonte.slice(i, fonte.indexOf('//  MEDICAMENTOS', i))}
    return { abrirModalAlimento, salvarAlimento, abrirModalMetas, salvarMetas, renderDieta, marcarRefeicao, toggleRefeicao };`);
const g = clone(ida);
const t = tela(g, { getElementById: el }, String, () => '', m => avisos.push(m));
g.hoje = '2026-12-31';
t.renderDieta();
const lista = () => campos.refeicoesListEl.innerHTML;
assert.match(lista(), /alimentos-list" hidden/);        // entra encolhida
t.toggleRefeicao('r'); assert.doesNotMatch(lista(), /alimentos-list" hidden/);
t.marcarRefeicao('r', true); assert.match(lista(), /feita hoje" checked/);
assert.doesNotMatch(lista(), /alimentos-list" hidden/); // marcar não encolhe
g.hoje = '2027-01-01'; t.renderDieta(); assert.doesNotMatch(lista(), /feita hoje" checked/); // zera no dia seguinte
assert.equal(campos.macroKcalVal.textContent, 839); // 632 + 206,7: só a opção em uso
assert.equal(campos.metaAguaVal.textContent, '4');
el('alMedida').value = '1';
const gravar = (qtd, ...alvo) => { t.abrirModalAlimento('r', ...alvo); campos.alMedida.value = '1'; if (!campos.alNome.value) campos.alNome.value = 'Nova'; campos.alQtd.value = qtd; t.salvarAlimento(); };
gravar('150', 'a', 'a');
assert.equal(arrozDe(g).qtd, 150);
assert.deepEqual(arrozDe(g).trocas, arrozDe(ida).trocas); // editar o alimento mantém as trocas
gravar('90', 'a', 'y');
assert.equal(arrozDe(g).trocas[1].qtd, 90);
gravar('50', 'f');
assert.deepEqual(g.refeicoes[0].alimentos[1].trocas.map(o => [o.id, o.qtd]), [['novo', 50]]);
t.abrirModalMetas();
assert.equal(campos.metaAgua.value, '4');
campos.metaAgua.value = '3,5'; t.salvarMetas();
assert.equal(g.metas.agua, 3.5);
campos.metaAgua.value = 'abc'; t.salvarMetas();
assert.equal(g.metas.agua, 3.5);
campos.metaAgua.value = ''; t.salvarMetas();
assert(!('agua' in g.metas) && campos.metaAguaLinha.hidden);
console.log('dieta ok');
