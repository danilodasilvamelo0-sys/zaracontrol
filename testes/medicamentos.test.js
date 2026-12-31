// Situação dos medicamentos por dia e por semana. Rodar: node testes/medicamentos.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'gym.js'), 'utf8');
const i = fonte.indexOf('const DIAS_SEMANA'), f = fonte.indexOf('const VIA_LABEL', i);
assert(i >= 0 && f > i, 'Trecho não encontrado');
const { situacaoMed, frequenciaMed } = new Function(fonte.slice(i, f) + '\nreturn { situacaoMed, frequenciaMed };')();

const med = (...datas) => ({ freq: 'dias', dias: [1, 4], apps: datas.map(data => ({ data })) });
const texto = (hoje, ...datas) => situacaoMed(med(...datas), hoje).texto;
// 28/12/2026 é segunda e 31/12/2026 é quinta
assert.equal(texto('2026-12-28'), '0 de 2 na semana · Próxima: hoje');
assert.equal(texto('2026-12-28', '2026-12-28'), '1 de 2 na semana · Próxima: quinta');
assert.equal(texto('2026-12-29'), '0 de 2 na semana · Próxima: quinta');
assert.equal(texto('2026-12-31', '2026-12-28'), '1 de 2 na semana · Próxima: hoje');
assert.equal(texto('2027-01-03', '2026-12-28', '2026-12-31'), '2 de 2 na semana · Próxima: segunda'); // domingo, já em outro ano
assert.equal(texto('2027-01-04', '2026-12-28', '2026-12-31'), '0 de 2 na semana · Próxima: hoje');    // segunda zera
assert.equal(situacaoMed(med('2026-12-28', '2026-12-31'), '2026-12-31').completo, true);
assert.equal(situacaoMed({ freq: 'dias', dias: [4], apps: [{ data: '2026-12-31' }] }, '2026-12-31').texto, '1 de 1 na semana · Próxima: quinta');
assert.equal(frequenciaMed(med()), 'Segunda e quinta');
assert.equal(frequenciaMed({ freq: 'dias', dias: [1, 3, 5] }), 'Segunda, quarta e sexta');
assert.equal(frequenciaMed({ freq: '2x' }), '2x/dia');
assert.equal(situacaoMed({ freq: '2x', apps: [{ data: '2026-12-31' }] }, '2026-12-31').texto, '1 de 2 hoje');
console.log('medicamentos: ok');
