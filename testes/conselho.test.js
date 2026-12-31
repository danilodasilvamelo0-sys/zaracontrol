// Conselho do dia. Rodar: node testes/conselho.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const { CONSELHOS, conselhoDoDia } = new Function(fs.readFileSync(path.join(__dirname, '..', 'conselhos.js'), 'utf8') + '\nreturn { CONSELHOS, conselhoDoDia };')();
const mes = Array.from({ length: 31 }, (_, i) => conselhoDoDia(new Date(2026, 11, 20 + i, 21)));
assert.equal(new Set(mes).size, 31);                                                              // 31 dias sem repetir, virando o ano
assert.equal(conselhoDoDia(new Date(2026, 11, 31, 0, 1)), conselhoDoDia(new Date(2026, 11, 31, 23, 59))); // o mesmo o dia todo
assert(CONSELHOS.every(c => c.length <= 110));                                                    // cabe na tela bloqueada
console.log('conselho: ok');
