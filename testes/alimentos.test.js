// Tabela de alimentos sem repetição nem valor impossível. Rodar: node testes/alimentos.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'alimentos.js'), 'utf8');
const ALIMENTOS = new Function(fonte + '; return ALIMENTOS;')();
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// A fonte publica mesmo estes valores; a conta 4p+4c+9g não serve para eles
const EXCECOES = new Set([
    // Fibra entra no carboidrato, mas quase não dá energia
    'Farelo de aveia cru', 'Cacau em pó sem açúcar',
    // A fonte usa fatores de energia próprios do alimento, menores que 4/4/9
    'Milho-verde cozido', 'Feijoada',
    // Ácido cítrico conta como carboidrato
    'Limão-taiti cru',
    // Álcool: 7 kcal/g fora dos três macros
    'Cerveja pilsen', 'Vinho tinto', 'Cachaça',
]);

const nomes = new Set();
for (const [nome, kcal, p, c, g, medidas] of ALIMENTOS) {
    assert(!nomes.has(norm(nome)), `repetido: ${nome}`);
    nomes.add(norm(nome));
    for (const v of [kcal, p, c, g]) assert(Number.isFinite(v) && v >= 0, `valor inválido: ${nome}`);
    assert(p + c + g <= 102, `macros acima de 100 g: ${nome}`);
    for (const [m, gramas] of Object.entries(medidas || {})) assert(Number.isFinite(gramas) && gramas > 0, `medida inválida: ${nome}, ${m}`);
    const conta = 4 * p + 4 * c + 9 * g;
    const fora = Math.abs(kcal - conta) > Math.max(12, conta * 0.12);
    assert.strictEqual(fora, EXCECOES.has(nome), `kcal ${kcal}, conta ${conta.toFixed(0)}: ${nome}`);
}
for (const nome of EXCECOES) assert(nomes.has(norm(nome)), `exceção sem alimento: ${nome}`);
console.log('alimentos: ok');
