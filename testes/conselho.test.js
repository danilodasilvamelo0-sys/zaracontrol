// Conselhos da notificação. Rodar: node testes/conselho.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const { MANHA, NOITE, conselhoDoDia } = new Function(fs.readFileSync(path.join(__dirname, '..', 'conselhos.js'), 'utf8') + '\nreturn { MANHA, NOITE, conselhoDoDia };')();
for (const [hora, lista] of [[6, MANHA], [22, NOITE]]) {
    const mes = Array.from({ length: 31 }, (_, i) => conselhoDoDia(new Date(2026, 11, 20 + i, hora)));
    assert.equal(new Set(mes).size, 31);                     // 31 dias sem repetir, virando o ano
    assert(mes.every(c => lista.includes(c)));
    assert(lista.every(c => c.length <= 110));               // cabe na tela bloqueada
}
assert(!MANHA.some(c => /^amanhã/i.test(c)));
console.log('conselho: ok');
