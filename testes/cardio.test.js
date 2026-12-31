// Tempo e calorias do cardio livre. Rodar: node testes/cardio.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'gym.js'), 'utf8');
const i = fonte.indexOf('const VELOCIDADES'), f = fonte.indexOf('const CARDIO_KEY', i);
assert(i >= 0 && f > i, 'Trecho não encontrado');
const { CARDIOS, somarCardio, kcalCardio, tempoCardio } = new Function(fonte.slice(i, f) + '\nreturn { CARDIOS, somarCardio, kcalCardio, tempoCardio };')();

const min = 60000, inicio = { tipo: 'bike', nivel: 0, ms: 0, esforco: 0, desde: 1000 };
let c = somarCardio(inicio, 1000 + 30 * min);
assert.equal(c.ms, 30 * min);
assert.equal(Math.round(kcalCardio(c, 80)), 160);                       // MET 4 × 80 kg × 0,5 h
c = somarCardio({ ...c, nivel: 2 }, c.desde + 30 * min);                // muda no meio: o trecho anterior não é recalculado
assert.equal(Math.round(kcalCardio(c, 80)), 480);
const pausado = { ...c, desde: null };
assert.deepEqual(somarCardio(pausado, c.desde + 99 * min), pausado);    // pausado não conta
assert.equal(somarCardio(inicio, 0).ms, 0);                             // relógio atrasado não volta o tempo
assert.equal(kcalCardio(c, undefined), 0);
assert.deepEqual([0, 59999, 61000, 3600000, 36061000].map(tempoCardio), ['00:00', '00:59', '01:01', '1:00:00', '10:01:01']);
for (const m of Object.values(CARDIOS)) assert(m.niveis.every((n, k) => n[1] > (m.niveis[k - 1]?.[1] ?? 0)), m.nome);
console.log('cardio: ok');
