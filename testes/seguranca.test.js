// Texto digitado ou vindo da nuvem não vira código no Financeiro. Rodar: node testes/seguranca.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'financeiro.js'), 'utf8').replace(/\r\n/g, '\n');
const i = fonte.indexOf('    function esc(s)'), f = fonte.indexOf('    let financeiro = limparCampos', i);
assert(i >= 0 && f > i, 'Trecho não encontrado');
const { esc, limparCampos, arquivoSeguro } = new Function(fonte.slice(i, f) + '\nreturn { esc, limparCampos, arquivoSeguro };')();

assert.equal(esc(`<b a="1">'&`), '&#60;b a=&#34;1&#34;&#62;&#39;&#38;');
assert.equal(esc(null), ''); assert.equal(esc(0), '0');

// Dados normais passam sem nenhuma mudança
const normal = { despesasAvulsas: [{ id: 1766871305123.45, descricao: `Bar d'Água <novo> & "bom"`, categoria: 'A & B', valor: 10.5, data: '2026-12-26', pago: false, dataPagamento: null,
    comprovante: { arquivo: 'data:image/jpeg;base64,/9j/4AAQ+Sk==', nomeArquivo: "nota d'água.jpg", tipoArquivo: 'application/pdf', dataPagamento: '2026-12-26T10:00:00.000Z' } }],
    despesasFixasMes: { '2026-12': [{ id: 'fixa_1-2', modeloId: 5 }] }, _localUpdatedAt: '2026-12-26T10:00:00.000Z' };
assert.deepEqual(limparCampos(normal), normal);
assert.equal(limparCampos(null), null);

// Campos internos entram em onclick="...": não podem fechar a aspa nem chamar função
const mau = limparCampos({ emprestimos: [{ id: "1');alert(1)//", data: `"><img onerror=x>` }], receitasMes: { "2026-12')": [] } });
assert.equal(mau.emprestimos[0].id, '1alert1'); assert(!/[<>"']/.test(mau.emprestimos[0].data)); assert.deepEqual(Object.keys(mau.receitasMes), ['2026-12']);

assert.deepEqual(['data:application/pdf;base64,x', 'https://a/b.jpg', 'javascript:alert(1)', 'data:text/html,x', undefined].map(arquivoSeguro), [true, true, false, false, false]);

// Nenhum campo de texto entra em linha com marcação HTML sem esc()
const cru = fonte.split('\n').map((l, n) => [n + 1, l]).filter(([, l]) => /<\w/.test(l) && /\$\{\s*[a-zA-Z]+\.(descricao|categoria|observacao|motivoAlteracao|notaParcela|nomeArquivo)\b(?! *(?:===|\? ))/.test(l));
assert.deepEqual(cru, []);
console.log('seguranca: ok');
