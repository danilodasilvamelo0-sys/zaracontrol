// Conselhos da notificação. Rodar: node testes/conselho.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const { MANHA, NOITE, conselhoDoDia } = new Function(fs.readFileSync(path.join(__dirname, '..', 'conselhos.js'), 'utf8') + '\nreturn { MANHA, NOITE, conselhoDoDia };')();
for (const [hora, lista] of [[6, MANHA], [22, NOITE]]) {
    const mes = Array.from({ length: 31 }, (_, i) => conselhoDoDia(new Date(2026, 11, 20 + i, hora)));
    assert.equal(new Set(mes).size, 31);                     // 31 dias sem repetir, virando o ano
    assert(mes.every(c => lista.includes(c)));
    assert(lista.every(c => c.length <= 110));               // cabe na tela bloqueada
}
// Entrega atrasada mantém o texto do horário em que saiu
const em = (dia, h, m = 0) => conselhoDoDia(new Date(2026, 11, dia, h, m));
assert.equal(em(31, 0, 30), em(30, 22));
assert.equal(em(31, 4, 10), em(30, 22));
assert.equal(em(31, 12, 10), em(31, 6));
assert(!MANHA.some(c => /^amanhã/i.test(c)));
console.log('conselho: ok');
