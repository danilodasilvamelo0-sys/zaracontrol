// Busca e cálculo dos alimentos da dieta. Rodar: node testes/dieta.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'gym.js'), 'utf8').replace(/\r\n/g, '\n');
const i = fonte.indexOf('// ── CÁLCULO DOS ALIMENTOS'), f = fonte.indexOf('function abrirModalAlimento', i);
assert(i >= 0 && f > i, 'Trecho não encontrado');
const { lerNumero, calcularMacros, referenciaDe, opcoesAlimentos, buscarAlimentos } =
    new Function(fonte.slice(i, f) + '\nreturn { lerNumero, calcularMacros, referenciaDe, opcoesAlimentos, buscarAlimentos };')();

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
console.log('dieta ok');
