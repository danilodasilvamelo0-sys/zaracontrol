// ══════════════════════════════════════════
//  ZARA GYM — Data Layer
// ══════════════════════════════════════════

const GYM_KEY = 'zara_gym_v1';
let gym = carregarDados();

function carregarDados() {
    try {
        return JSON.parse(localStorage.getItem(GYM_KEY)) || dadosVazios();
    } catch { return dadosVazios(); }
}
function dadosVazios() {
    return {
        treinos: [],
        refeicoes: [],
        meds: [],
        metas: { kcal: 2000, prot: 150, carb: 250, gord: 70 }
    };
}
const nuvem = criarSync('gym', () => gym, dados => {
    gym = { ...gym, ...dados };
    localStorage.setItem(GYM_KEY, JSON.stringify(gym));
    redesenharTreinos();
    renderDieta(); renderMeds(); renderCardio(); renderEvolucao();
    toast('Dados atualizados','success');
}, msg => toast(msg,'error'));

function salvarDados() {
    nuvem.marcar(gym);
    localStorage.setItem(GYM_KEY, JSON.stringify(gym));
    nuvem.salvar();
}
function gerarId() { return Date.now() + Math.random().toString(36).slice(2,7); }

// ── TOAST ──
function toast(msg, tipo) {
    const el = document.getElementById('gymStatus');
    const icones = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
        error:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        info:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    };
    const cores = { success:'rgba(47,84,62,0.98)', error:'rgba(128,48,44,0.98)', info:'rgba(49,58,68,0.98)' };
    el.innerHTML = (icones[tipo||'info']||icones.info) + `<span>${msg}</span>`;
    el.style.background = cores[tipo||'info'];
    el.style.opacity = '1'; el.style.transform = 'translateY(0)';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity='0'; el.style.transform='translateY(8px)'; }, 3200);
}

// ── MODAIS ──
function abrirModal(id) { document.getElementById(id).classList.add('active'); }
function fecharModal(id) { document.getElementById(id).classList.remove('active'); }
document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => { if(e.target===m) m.classList.remove('active'); });
});

// ── TABS ──
function showTab(tab, btn) {
    ['treino','dieta','meds','evolucao'].forEach(t => {
        const el = document.getElementById('tab'+t.charAt(0).toUpperCase()+t.slice(1)) ||
                   document.getElementById('tabMeds');
        if(el) el.style.display = 'none';
    });
    document.getElementById('tabTreino').style.display = tab==='treino' ? '' : 'none';
    document.getElementById('tabDieta').style.display  = tab==='dieta'  ? '' : 'none';
    document.getElementById('tabMeds').style.display   = tab==='meds'   ? '' : 'none';
    document.getElementById('tabEvolucao').style.display = tab==='evolucao' ? '' : 'none';
    document.querySelectorAll('.gym-tab').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
    if(tab==='dieta') { _refeicoesAbertas.clear(); _trocasAbertas.clear(); renderDieta(); }
    renderEvolucao();
}

// ── ÍCONES DE REFEIÇÃO SVG ──
function getRefIcon(tipo) {
    const icons = {
        cafe:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>',
        almoco:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
        jantar:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>',
        lanche:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
        pretreino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        postrei:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
        ceia:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    };
    return icons[tipo] || icons.jantar;
}

// ══════════════════════════════════════════
//  TREINOS
// ══════════════════════════════════════════
let _treinoEditandoId = null;
let _exTreinoId = null;
let _exEditandoId = null;


function onGrupoChange(val) {
    const isObs   = val === 'obs';
    const diaWrap = document.getElementById('grupoDia');
    const obsWrap = document.getElementById('grupoObsWrap');
    const obsOpt  = document.getElementById('grupoObsOpt');
    const obsTA   = document.getElementById('treinoObs');
    const nomeInput = document.getElementById('treinoNome');

    if (diaWrap) diaWrap.style.display = isObs ? 'none' : '';

    if (isObs) {
        if (obsOpt) obsOpt.style.display = 'none';
        if (obsTA) {
            obsTA.rows = 5;
            obsTA.placeholder = 'Escreva livremente suas observações...';
        }
        if (nomeInput) nomeInput.placeholder = 'Ex: Técnica de agachamento, Dicas gerais...';
    } else {
        if (obsOpt) obsOpt.style.display = '';
        if (obsTA) {
            obsTA.rows = 2;
            obsTA.placeholder = 'Ex: Foco em hipertrofia';
        }
        if (nomeInput) nomeInput.placeholder = 'Ex: Treino A — Peito e Tríceps';
    }
}
function abrirModalTreino(treinoId) {
    _treinoEditandoId = treinoId || null;
    if(treinoId) {
        const t = gym.treinos.find(x=>x.id===treinoId);
        if(!t) return;
        document.getElementById('treinoNome').value  = t.nome;
        document.getElementById('treinoGrupo').value = t.grupo;
        document.getElementById('treinoDia').value   = t.dia||'';
        document.getElementById('treinoObs').value   = t.obs||'';
    } else {
        document.getElementById('treinoNome').value  = '';
        document.getElementById('treinoGrupo').value = 'costas';
        document.getElementById('treinoDia').value   = '';
        document.getElementById('treinoObs').value   = '';
    }
    onGrupoChange(document.getElementById('treinoGrupo').value);
    abrirModal('modalTreino');
    setTimeout(()=>document.getElementById('treinoNome').focus(),100);
}

function salvarTreino() {
    const nome  = document.getElementById('treinoNome').value.trim();
    const grupo = document.getElementById('treinoGrupo').value;

    // Se grupo = obs → salvar como OBS card e não como treino
    if (grupo === 'obs') {
        const taEl  = document.getElementById('treinoObs');
        const obsTexto = taEl ? taEl.value.trim() : '';

        if (!nome) { toast('Informe um título.','error'); return; }
        if (!obsTexto) { toast('Escreva a observação.','error'); return; }
        if (!Array.isArray(gym.observacoes)) gym.observacoes = [];
        const novaObs = { id: gerarId(), titulo: nome, conteudo: obsTexto, aberto: true, createdAt: new Date().toISOString() };
        gym.observacoes.push(novaObs);
        salvarDados();
        fecharModal('modalTreino');
        renderTreinos();
        toast('Observação criada!','success');
        return;
    }
    const dia   = document.getElementById('treinoDia').value;
    const obs   = document.getElementById('treinoObs').value.trim();
    if(!nome) { toast('Informe o nome do treino.','error'); return; }

    if(_treinoEditandoId) {
        const t = gym.treinos.find(x=>x.id===_treinoEditandoId);
        if(t) { t.nome=nome; t.grupo=grupo; t.dia=dia; t.obs=obs; }
        toast('Treino atualizado.','success');
    } else {
        gym.treinos.push({ id:gerarId(), nome, grupo, dia, obs, exercicios:[], collapsed:false });
        toast('Treino criado!','success');
    }
    salvarDados(); fecharModal('modalTreino'); renderTreinos();
}

function excluirTreino(id) {
    if(!confirm('Excluir este treino e todos os exercícios?')) return;
    gym.treinos = gym.treinos.filter(t=>t.id!==id);
    salvarDados(); renderTreinos(); toast('Treino excluído.','info');
}

function toggleTreino(id) {
    const t = gym.treinos.find(x=>x.id===id);
    if(t) { t.collapsed=!t.collapsed; salvarDados(); renderTreinos(); }
}

// Exercícios
function abrirModalExercicio(treinoId, exId) {
    _exTreinoId = treinoId; _exEditandoId = exId||null;
    document.getElementById('modalExTitulo').textContent = exId ? 'Editar Exercício' : 'Adicionar Exercício';
    if(exId) {
        const t = gym.treinos.find(x=>x.id===treinoId);
        const ex = t?.exercicios.find(x=>x.id===exId);
        if(ex) {
            document.getElementById('exNome').value     = ex.nome;
            document.getElementById('exSeries').value   = ex.series;
            document.getElementById('exReps').value     = ex.reps;
            document.getElementById('exMetodo').value   = ex.metodo||'';
            document.getElementById('exDescanso').value = ex.descanso;
            document.getElementById('exObs').value      = ex.obs||'';
            document.getElementById('exTecnica').value  = ex.tecnica||'';
        }
    } else {
        ['exNome','exObs','exTecnica'].forEach(id=>document.getElementById(id).value='');
        document.getElementById('exSeries').value=4;
        document.getElementById('exReps').value='10-12';
        document.getElementById('exMetodo').value='';
        document.getElementById('exDescanso').value=1;
    }
    abrirModal('modalExercicio');
    setTimeout(()=>document.getElementById('exNome').focus(),100);
}

function salvarExercicio() {
    const nome     = document.getElementById('exNome').value.trim();
    const series   = document.getElementById('exSeries').value;
    const reps     = document.getElementById('exReps').value;
    const metodo   = document.getElementById('exMetodo').value;
    const descanso = document.getElementById('exDescanso').value;
    const obs      = document.getElementById('exObs').value.trim();
    const tecnica  = document.getElementById('exTecnica').value.trim();
    if(!nome) { toast('Informe o nome do exercício.','error'); return; }

    const t = gym.treinos.find(x=>x.id===_exTreinoId);
    if(!t) return;
    if(_exEditandoId) {
        const ex = t.exercicios.find(x=>x.id===_exEditandoId);
        if(ex) Object.assign(ex, {nome,series,reps,metodo,descanso,obs,tecnica});
        toast('Exercício atualizado.','success');
    } else {
        t.exercicios.push({ id:gerarId(), nome, series, reps, metodo, descanso, obs, tecnica, feito:false });
        toast('Exercício adicionado!','success');
    }
    salvarDados(); fecharModal('modalExercicio'); renderTreinos();
}

function excluirExercicio(treinoId, exId) {
    const t = gym.treinos.find(x=>x.id===treinoId);
    if(!t) return;
    t.exercicios = t.exercicios.filter(x=>x.id!==exId);
    salvarDados(); renderTreinos(); toast('Exercício removido.','info');
}

function toggleExercicio(treinoId, exId) {
    const t = gym.treinos.find(x=>x.id===treinoId);
    const ex = t?.exercicios.find(x=>x.id===exId);
    if(ex) { ex.feito=!ex.feito; registrarNoDia('ex', exId, ex.feito); salvarDados(); renderTreinos(); }
}

// Não redesenha por cima de uma observação ou carga sendo escrita
function redesenharTreinos() {
    if (!document.querySelector('[id^="obs-edit-"], .ex-carga input:focus')) renderTreinos();
}

// Render
function renderTreinos() {
    const el  = document.getElementById('treinosList');
    const sub = document.getElementById('treinoSubtitle');
    if (!el) return;
    sub.textContent = `${gym.treinos.length} treino${gym.treinos.length!==1?'s':''} cadastrado${gym.treinos.length!==1?'s':''}`;

    const obsHtml = renderObsCards();
    if (!gym.treinos.length) {
        el.innerHTML = obsHtml + `<div class="vazio">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4v16M18 4v16M2 8h4M18 8h4M2 16h4M18 16h4M6 12h12"/></svg>
            Nenhum treino cadastrado.<br>Clique em <strong>Novo Treino</strong> para começar.
        </div>`; return;
    }

    el.innerHTML = obsHtml + gym.treinos.map((t, i) => {
        const total  = t.exercicios.length;
        const feitos = t.exercicios.filter(e => e.feito).length;
        const pct    = total > 0 ? Math.round((feitos / total) * 100) : 0;
        const series = t.exercicios.reduce((s,e) => s + (parseInt(e.series)||0), 0);
        const vol    = t.exercicios.reduce((s,e) => s + (parseInt(e.series)||0)*(parseInt(e.reps)||0), 0);

        const exCards = t.exercicios.map(ex => `
            <div class="ex-card ${ex.feito?'ex-card-feito':''}">
                <div class="ex-card-left">
                    <input type="checkbox" class="ex-check" ${ex.feito?'checked':''}
                        onchange="toggleExercicio('${t.id}','${ex.id}')">
                </div>
                <div class="ex-card-info">
                    <div class="ex-nome-txt${ex.feito?' ex-nome-feito':''}">${esc(ex.nome)}</div>
                    ${ex.obs ? `<div class="ex-obs">${esc(ex.obs)}</div>` : ''}
                    <div class="ex-stats">
                        <span class="ex-stat">
                            <span class="ex-stat-label">Séries</span>
                            <span class="ex-stat-val">${esc(ex.series)}</span>
                        </span>
                        <span class="ex-stat">
                            <span class="ex-stat-label">Reps</span>
                            <span class="ex-stat-val">${esc(ex.reps)}</span>
                        </span>
                        ${ex.metodo && ex.metodo !== '-' ? `<span class="ex-stat">
                            <span class="ex-stat-label">Método</span>
                            <span class="ex-stat-val">${esc(ex.metodo)}</span>
                        </span>` : ''}
                        <span class="ex-stat">
                            <span class="ex-stat-label">Desc</span>
                            <span class="ex-stat-val">${esc(ex.descanso)}min</span>
                        </span>
                    </div>
                    <div class="ex-carga">
                        <label>Carga (kg) <input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="Carga em ${esc(ex.nome)}, em kg" aria-describedby="carga-${ex.id}"
                            value="${comVirgula(gym.cargas?.[ex.id]?.kg[dataLocal()] ?? '')}" onchange="salvarCarga(this,'${t.id}','${ex.id}')"></label>
                        <span id="carga-${ex.id}" aria-live="polite">${textoCarga(ex.id)}</span>
                    </div>
                    ${ex.tecnica ? `<div class="ex-tecnica"><strong>Técnica</strong>${esc(ex.tecnica)}</div>` : ''}
                </div>
                <div class="ex-acoes">
                    <button class="btn-icone" title="Editar" onclick="abrirModalExercicio('${t.id}','${ex.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn-icone del" title="Excluir" onclick="excluirExercicio('${t.id}','${ex.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                    </button>
                </div>
            </div>`).join('');

        return `
        <div class="treino-card" data-cor="${i % 8}" data-id="${t.id}">
            <div class="treino-card-header" onclick="toggleTreino('${t.id}')">
                <div class="treino-card-info">
                    <div class="treino-card-nome">${esc(t.nome)}</div>
                    <div class="treino-card-meta">
                        <span class="tc-grupo-badge">${esc(t.grupo)}</span>
                        <span>${total} exercício${total!==1?'s':''}</span>
                        <span>· ${feitos}/${total} feitos</span>
                    </div>
                </div>
                <div class="treino-card-acoes" onclick="event.stopPropagation()">
                    <button class="btn-icone" onclick="abrirModalTreino('${t.id}')" title="Editar">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn-icone del" onclick="excluirTreino('${t.id}')" title="Excluir">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                    </button>
                    <button class="btn-icone" title="Expandir">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="seta${!t.collapsed?' aberta':''}">
                            <polyline points="6 9 12 15 18 9"/>
                        </svg>
                    </button>
                </div>
            </div>
            ${pct > 0 ? `<div class="treino-prog-wrap"><div class="treino-prog-fill" style="width:${pct}%"></div></div>` : ''}
            ${!t.collapsed ? `
            <div class="treino-card-body">
                ${t.obs ? `<div class="treino-obs">${esc(t.obs)}</div>` : ''}
                <div class="exercicios-list">
                    ${total > 0 ? exCards : '<div class="vazio">Nenhum exercício ainda.</div>'}
                </div>
                <button class="btn-add-ex" onclick="abrirModalExercicio('${t.id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Adicionar Exercício
                </button>
                ${series > 0 ? `<div class="treino-volume">
                    <span>Séries totais: <strong>${series}</strong></span>
                    <span>Volume: <strong>${vol} reps</strong></span>
                    <span>Progresso: <strong>${pct}%</strong></span>
                </div>` : ''}
            </div>` : ''}
        </div>`;
    }).join('');
}

function abrirModalRefeicao(refId) {
    _refEditandoId = refId || null;
    if(refId) {
        const r = gym.refeicoes.find(x=>x.id===refId);
        if(r) {
            document.getElementById('refNome').value  = r.nome;
            document.getElementById('refHora').value  = r.hora||'';
            document.getElementById('refIcone').value = r.icone||'jantar';
        }
    } else {
        document.getElementById('refNome').value  = '';
        document.getElementById('refHora').value  = '';
        document.getElementById('refIcone').value = 'cafe';
    }
    abrirModal('modalRefeicao');
    setTimeout(()=>document.getElementById('refNome').focus(),100);
}

function salvarRefeicao() {
    const nome  = document.getElementById('refNome').value.trim();
    const hora  = document.getElementById('refHora').value;
    const icone = document.getElementById('refIcone').value;
    if(!nome) { toast('Informe o nome da refeição.','error'); return; }
    if(_refEditandoId) {
        const r = gym.refeicoes.find(x=>x.id===_refEditandoId);
        if(r) { r.nome=nome; r.hora=hora; r.icone=icone; }
        toast('Refeição atualizada.','success');
    } else {
        gym.refeicoes.push({ id:gerarId(), nome, hora, icone, alimentos:[] });
        toast('Refeição criada!','success');
    }
    salvarDados(); fecharModal('modalRefeicao'); renderDieta();
}

function excluirRefeicao(id) {
    if(!confirm('Excluir esta refeição e todos os alimentos?')) return;
    gym.refeicoes = gym.refeicoes.filter(r=>r.id!==id);
    salvarDados(); renderDieta(); toast('Refeição excluída.','info');
}

// ── CÁLCULO DOS ALIMENTOS ──
// Referência: [nome, kcal, prot, carb, gord, medidas] por 100 g. No alimento salvo, os valores são da quantidade inteira.
const MACROS = ['kcal','prot','carb','gord'];
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const comVirgula = v => String(v).replace('.',',');
const umaCasa = v => comVirgula(Math.round((v||0)*10)/10);

// Substituições: "uso" guarda o id da opção em uso e nenhum dado muda de lugar. Assim, juntar dois aparelhos não duplica nem perde opção.
const opcoesDe = a => [a, ...(a.trocas||[])];
const emUso = a => opcoesDe(a).find(o => o.id===a.uso) || a;
const trocasDe = a => opcoesDe(a).filter(o => o!==emUso(a) && !(o===a && a.semOriginal));

function usarOpcao(a, id) {
    if(emUso(a)===a) delete a.semOriginal; // o original em uso volta para a lista
    a.uso = id;
}

// O original guarda a lista: excluído, só deixa de aparecer
function tirarOpcao(a, id) {
    if(id===a.id) a.semOriginal = true;
    else a.trocas = a.trocas.filter(o => o.id!==id);
}

// Vazio vale 0; texto inválido ou negativo vira NaN
function lerNumero(texto) {
    const n = Number(texto.trim().replace(',','.'));
    return n >= 0 && isFinite(n) ? n : NaN;
}

function calcularMacros(ref, gramas) {
    return MACROS.map((_,i) => Math.round(ref[i+1]*gramas/10)/10);
}

// Valores iguais aos da tabela: usa a própria tabela, sem o erro do arredondamento
function referenciaDe(a, tabela) {
    const nome = semAcento(a.nome);
    const t = tabela.find(x => semAcento(x[0])===nome);
    if(t && calcularMacros(t, a.qtd).every((v,i) => v===(a[MACROS[i]]||0))) return t;
    return [a.nome, ...MACROS.map(k => (a[k]||0)*100/a.qtd), t?.[5]];
}

// Os já cadastrados que não vêm da tabela aparecem primeiro; com nome repetido vale o último
function opcoesAlimentos(refeicoes, tabela) {
    const meus = new Map();
    refeicoes.forEach(r => r.alimentos.flatMap(opcoesDe).forEach(a => {
        if(!(a.qtd>0) || !MACROS.some(k => a[k]>0)) return;
        const ref = referenciaDe(a, tabela);
        if(!tabela.includes(ref)) meus.set(semAcento(a.nome), ref);
    }));
    return [...meus.values(), ...tabela];
}

function buscarAlimentos(texto, opcoes) {
    const palavras = semAcento(texto).split(' ').filter(Boolean).map(p => p.replace(/(..)s$/,'$1')); // "ovos" acha "ovo"
    if(!palavras.length) return [];
    const comeca = x => semAcento(x[0]).startsWith(palavras[0]);
    return opcoes.filter(x => palavras.every(p => (' '+semAcento(x[0])).includes(' '+p)))
        .sort((a,b) => comeca(b)-comeca(a)).slice(0,30);
}

const TABELA_ALIMENTOS = typeof ALIMENTOS==='undefined' ? [] : ALIMENTOS; // sem o arquivo, a digitação continua funcionando
const CAMPOS_MACRO = ['alKcal','alProt','alCarb','alGord'];
let _alRefId, _alPaiId, _alId;        // refeição, alimento e opção dele em edição (null = novo)
const _refeicoesAbertas = new Set();  // não é salvo: ao entrar na Dieta, tudo começa encolhido
const _trocasAbertas = new Set();     // alimentos com a lista de substituições aberta
let _alRef, _alGramas, _alManter;     // referência do cálculo, última quantidade válida, valores que não podem sumir
let _alOpcoes = [], _alLista = [], _alAtivo = 0;

// Só refId: alimento novo. Sem opId: substituição nova para o alimento
function abrirModalAlimento(refId, alId, opId) {
    const pai = alId && gym.refeicoes.find(x=>x.id===refId)?.alimentos.find(x=>x.id===alId);
    const a = pai && opcoesDe(pai).find(x=>x.id===opId);
    _alRefId = refId;
    _alPaiId = alId || null;
    _alId = a ? opId : null;
    _alRef = a && a.qtd>0 ? referenciaDe(a, TABELA_ALIMENTOS) : null;
    _alGramas = a ? a.qtd : 100;
    _alManter = !!a;
    _alOpcoes = opcoesAlimentos(gym.refeicoes, TABELA_ALIMENTOS);
    document.getElementById('modalAlTitulo').textContent = a ? 'Editar Alimento' : alId ? 'Adicionar Substituição' : 'Adicionar Alimento';
    document.getElementById('alSalvar').textContent = a ? 'Salvar' : 'Adicionar';
    document.getElementById('alNome').value = a ? a.nome : '';
    CAMPOS_MACRO.forEach((id,i) => document.getElementById(id).value = a ? comVirgula(a[MACROS[i]]||0) : '');
    preencherMedidas();
    fecharSugestoes();
    dicaAlimento();
    abrirModal('modalAlimento');
    setTimeout(()=>{ const c = document.getElementById(a ? 'alQtd' : 'alNome'); c.focus(); c.select(); },100);
}

// A quantidade volta para gramas: a medida caseira é de cada alimento
function preencherMedidas() {
    document.getElementById('alMedida').innerHTML = '<option value="1">g ou ml</option>' +
        Object.entries(_alRef?.[5]||{}).map(([nome,g]) => `<option value="${g}">${esc(nome)} (${comVirgula(g)} g)</option>`).join('');
    document.getElementById('alQtd').value = comVirgula(_alGramas);
}

function dicaAlimento() {
    const nome = document.getElementById('alNome').value.trim();
    document.getElementById('alDica').textContent = _alRef
        ? `${_alRef[0]}, em 100 g: ${umaCasa(_alRef[1])} kcal, P ${umaCasa(_alRef[2])}, C ${umaCasa(_alRef[3])}, G ${umaCasa(_alRef[4])}. Os valores acompanham a quantidade.`
        : nome && !_alLista.length ? 'Não está na lista. Digite os valores da quantidade informada.'
        : 'Escolha na lista para calcular, ou digite os valores da quantidade informada.';
}

function gramasAlimento() {
    return Math.round(lerNumero(document.getElementById('alQtd').value) * document.getElementById('alMedida').value * 100)/100;
}

function recalcularAlimento() {
    const g = gramasAlimento();
    if(!(g>0)) return;
    _alGramas = g;
    if(_alRef) calcularMacros(_alRef, g).forEach((v,i) => document.getElementById(CAMPOS_MACRO[i]).value = comVirgula(v));
}

function trocarMedida() {
    document.getElementById('alQtd').value = document.getElementById('alMedida').value==='1' ? comVirgula(_alGramas) : 1;
    recalcularAlimento();
}

// O valor digitado vira a nova referência: mudar a quantidade depois o mantém na proporção
function ajustarMacro(i) {
    const v = lerNumero(document.getElementById(CAMPOS_MACRO[i]).value);
    if(!_alRef || isNaN(v)) return;
    _alRef = [..._alRef];
    _alRef[i+1] = v*100/_alGramas;
    _alManter = true;
    dicaAlimento();
}

function digitarNomeAlimento() {
    // Mudou o nome: os valores calculados eram do outro alimento
    if(_alRef && !_alManter) {
        _alRef = null;
        CAMPOS_MACRO.forEach(id => document.getElementById(id).value = '');
        preencherMedidas();
    }
    mostrarSugestoes();
    dicaAlimento();
}

function mostrarSugestoes() {
    _alLista = buscarAlimentos(document.getElementById('alNome').value, _alOpcoes);
    if(!_alLista.length) { fecharSugestoes(); return; }
    const ul = document.getElementById('alSugestoes');
    ul.innerHTML = _alLista.map((x,i) => `<li role="option" id="alOp${i}" onclick="escolherAlimento(${i})">
        ${esc(x[0])}<span>${umaCasa(x[1])} kcal, P ${umaCasa(x[2])}, G ${umaCasa(x[4])} em 100 g${TABELA_ALIMENTOS.includes(x) ? '' : ' · já cadastrado'}</span></li>`).join('');
    ul.hidden = false;
    document.getElementById('alNome').setAttribute('aria-expanded','true');
    marcarSugestao(0);
}

function marcarSugestao(i) {
    _alAtivo = (i+_alLista.length) % _alLista.length;
    document.querySelectorAll('#alSugestoes li').forEach((li,n) => li.setAttribute('aria-selected', n===_alAtivo));
    document.getElementById('alNome').setAttribute('aria-activedescendant','alOp'+_alAtivo);
    document.getElementById('alOp'+_alAtivo).scrollIntoView({ block:'nearest' });
}

function fecharSugestoes() {
    document.getElementById('alSugestoes').hidden = true;
    document.getElementById('alNome').setAttribute('aria-expanded','false');
    document.getElementById('alNome').removeAttribute('aria-activedescendant');
}

function teclaSugestoes(e) {
    const aberta = !document.getElementById('alSugestoes').hidden;
    if(e.key==='ArrowDown' || e.key==='ArrowUp') {
        e.preventDefault();
        if(aberta) marcarSugestao(_alAtivo + (e.key==='ArrowDown' ? 1 : -1)); else mostrarSugestoes();
    }
    else if(aberta && e.key==='Enter') { e.preventDefault(); escolherAlimento(_alAtivo); }
    else if(aberta && e.key==='Escape') { e.preventDefault(); fecharSugestoes(); }
}

function escolherAlimento(i) {
    _alRef = _alLista[i];
    _alManter = false;
    document.getElementById('alNome').value = _alRef[0];
    preencherMedidas();
    recalcularAlimento();
    fecharSugestoes();
    dicaAlimento();
    const q = document.getElementById('alQtd');
    q.focus(); q.select();
}

function salvarAlimento() {
    const nome = document.getElementById('alNome').value.trim();
    if(!nome) { toast('Informe o nome do alimento.','error'); return; }
    const qtd = gramasAlimento();
    if(!(qtd>0)) { toast('Informe uma quantidade maior que zero.','error'); return; }
    const valores = CAMPOS_MACRO.map(id => lerNumero(document.getElementById(id).value));
    if(valores.some(isNaN)) { toast('Confira os valores: use só números, como 12,5.','error'); return; }
    const r = gym.refeicoes.find(x=>x.id===_alRefId);
    if(!r) { toast('Esta refeição foi excluída.','error'); return; }
    const pai = r.alimentos.find(x=>x.id===_alPaiId);
    if(_alPaiId && !_alId && !pai) { toast('Este alimento foi excluído.','error'); return; }
    const dados = { nome, qtd };
    MACROS.forEach((k,i) => dados[k] = valores[i]);
    const a = pai && opcoesDe(pai).find(x=>x.id===_alId);
    if(a) Object.assign(a, dados);
    else if(pai) { (pai.trocas ||= []).push({ id:gerarId(), ...dados }); _trocasAbertas.add(pai.id); }
    else r.alimentos.push({ id:gerarId(), ...dados });
    salvarDados(); fecharModal('modalAlimento'); renderDieta();
    if(valores.some(v=>v>0)) toast(a ? 'Alimento atualizado.' : pai ? 'Substituição adicionada!' : 'Alimento adicionado!','success');
    else toast('Alimento salvo sem calorias.','info');
}

function excluirAlimento(refId, alId) {
    const r = gym.refeicoes.find(x=>x.id===refId);
    const a = r?.alimentos.find(x=>x.id===alId);
    if(!a) return;
    if(trocasDe(a).length && !confirm('Excluir este alimento e as substituições dele?')) return;
    r.alimentos = r.alimentos.filter(x=>x!==a);
    salvarDados(); renderDieta();
}

function mudarTroca(acao, refId, alId, opId) {
    const a = gym.refeicoes.find(x=>x.id===refId)?.alimentos.find(x=>x.id===alId);
    if(!a) return;
    acao(a, opId);
    salvarDados(); renderDieta();
    // Redesenhar tira o foco de quem usa o teclado
    document.querySelector(`#trocas-${CSS.escape(alId)} :is(summary, .btn-add-alimento)`)?.focus({ preventScroll:true });
}

function abrirModalMetas() {
    document.getElementById('metaKcal').value = gym.metas.kcal;
    document.getElementById('metaProt').value = gym.metas.prot;
    document.getElementById('metaCarb').value = gym.metas.carb;
    document.getElementById('metaGord').value = gym.metas.gord;
    document.getElementById('metaAgua').value = gym.metas.agua>0 ? comVirgula(gym.metas.agua) : '';
    abrirModal('modalMetas');
}
function salvarMetas() {
    const agua = lerNumero(document.getElementById('metaAgua').value);
    if(isNaN(agua)) { toast('Confira a água: use só números, como 2,5.','error'); return; }
    gym.metas = {
        kcal: parseFloat(document.getElementById('metaKcal').value)||2000,
        prot: parseFloat(document.getElementById('metaProt').value)||150,
        carb: parseFloat(document.getElementById('metaCarb').value)||250,
        gord: parseFloat(document.getElementById('metaGord').value)||70,
    };
    if(agua>0) gym.metas.agua = agua;
    salvarDados(); fecharModal('modalMetas'); renderDieta(); toast('Metas salvas!','success');
}

function toggleRefeicao(id) {
    if(!_refeicoesAbertas.delete(id)) _refeicoesAbertas.add(id);
    renderDieta();
}

// Guarda o dia em que foi feita: no dia seguinte aparece desmarcada sozinha
function marcarRefeicao(id, feita) {
    const r = gym.refeicoes.find(x=>x.id===id);
    if(r) { r.feitaEm = feita ? hojeKey() : ''; registrarRefeicoes(); salvarDados(); renderDieta(); }
}

function renderDieta() {
    // Totais
    let totKcal=0, totProt=0, totCarb=0, totGord=0;
    gym.refeicoes.forEach(r => r.alimentos.map(emUso).forEach(a => {
        totKcal+=a.kcal||0; totProt+=a.prot||0; totCarb+=a.carb||0; totGord+=a.gord||0;
    }));

    const pct = (val,meta) => Math.min(100, meta>0 ? Math.round((val/meta)*100) : 0);
    const m = gym.metas;

    document.getElementById('macroKcalVal').textContent = Math.round(totKcal);
    document.getElementById('macroProtVal').textContent = totProt.toFixed(0);
    document.getElementById('macroCarbVal').textContent = totCarb.toFixed(0);
    document.getElementById('macroGordVal').textContent = totGord.toFixed(0);
    document.getElementById('macroKcalMeta').textContent = m.kcal;
    document.getElementById('macroProtMeta').textContent = m.prot;
    document.getElementById('macroCarbMeta').textContent = m.carb;
    document.getElementById('macroGordMeta').textContent = m.gord;
    document.getElementById('macroKcalBar').style.width = pct(totKcal,m.kcal)+'%';
    document.getElementById('macroProtBar').style.width = pct(totProt,m.prot)+'%';
    document.getElementById('macroCarbBar').style.width = pct(totCarb,m.carb)+'%';
    document.getElementById('macroGordBar').style.width = pct(totGord,m.gord)+'%';
    document.getElementById('metaAguaLinha').hidden = !(m.agua>0);
    document.getElementById('metaAguaVal').textContent = comVirgula(m.agua||'');

    // Refeições
    const el = document.getElementById('refeicoesListEl');
    document.getElementById('refeicoesSubtitle').textContent =
        `${gym.refeicoes.length} ${gym.refeicoes.length!==1?'refeições':'refeição'}`;

    if(!gym.refeicoes.length) {
        el.innerHTML = `<div class="vazio">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>
            Nenhuma refeição. Clique em <strong>Nova Refeição</strong>.
        </div>`; return;
    }

    const dadosAlimento = a => `<div>
                    <div class="alimento-nome">${esc(a.nome)} <span>${comVirgula(a.qtd)}g</span></div>
                    <div class="alimento-macros">
                        <span>${Math.round(a.kcal)} kcal</span>
                        <span class="macro-prot">P:<span>${umaCasa(a.prot)}g</span></span>
                        <span class="macro-carb">C:<span>${umaCasa(a.carb)}g</span></span>
                        <span class="macro-gord">G:<span>${umaCasa(a.gord)}g</span></span>
                    </div>
                </div>`;

    el.innerHTML = gym.refeicoes.map(r => {
        const rKcal = r.alimentos.reduce((s,a)=>s+(emUso(a).kcal||0),0);
        const alRows = r.alimentos.map(a => {
            const trocas = trocasDe(a);
            const btnAdd = `<button class="btn-add-alimento" onclick="abrirModalAlimento('${r.id}','${a.id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Adicionar substituição
                </button>`;
            return `
            <div class="alimento-item">
                ${dadosAlimento(emUso(a))}
                <button class="btn-icone" title="Editar" onclick="abrirModalAlimento('${r.id}','${a.id}','${emUso(a).id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icone del" title="Excluir" onclick="excluirAlimento('${r.id}','${a.id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                </button>
            </div>
            <div class="alimento-trocas" id="trocas-${a.id}">
                ${trocas.length ? `<details ${_trocasAbertas.has(a.id)?'open':''} ontoggle="_trocasAbertas[this.open?'add':'delete']('${a.id}')">
                    <summary>Substituições (${trocas.length})</summary>
                    ${trocas.map(o => `<div class="alimento-item">
                        ${dadosAlimento(o)}
                        <button class="btn-sec" aria-label="Usar ${esc(o.nome)}" onclick="mudarTroca(usarOpcao,'${r.id}','${a.id}','${o.id}')">Usar</button>
                        <button class="btn-icone" title="Editar substituição" onclick="abrirModalAlimento('${r.id}','${a.id}','${o.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icone del" title="Excluir substituição" onclick="mudarTroca(tirarOpcao,'${r.id}','${a.id}','${o.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                        </button>
                    </div>`).join('')}
                    ${btnAdd}
                </details>` : btnAdd}
            </div>`;
        }).join('');

        const aberta = _refeicoesAbertas.has(r.id), feita = r.feitaEm===hojeKey();
        return `<div class="refeicao-card">
            <div class="refeicao-header" onclick="toggleRefeicao('${r.id}')">
                <div class="refeicao-header-left">
                    <input type="checkbox" class="ex-check" aria-label="${esc(r.nome)}: feita hoje" ${feita?'checked':''}
                        onclick="event.stopPropagation()" onchange="marcarRefeicao('${r.id}',this.checked)">
                    <div class="refeicao-icon">${getRefIcon(r.icone||'jantar')}</div>
                    <div>
                        <div class="refeicao-nome${feita?' ex-nome-feito':''}">${esc(r.nome)}</div>
                        <div class="refeicao-hora">${r.hora||'--:--'} · ${r.alimentos.length} alimento${r.alimentos.length!==1?'s':''}</div>
                    </div>
                </div>
                <div class="refeicao-header-right">
                    <div class="refeicao-kcal">${Math.round(rKcal)} kcal</div>
                    <button class="btn-icone" title="Editar" onclick="event.stopPropagation();abrirModalRefeicao('${r.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn-icone del" title="Excluir" onclick="event.stopPropagation();excluirRefeicao('${r.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                    </button>
                    <button class="btn-icone" title="${aberta?'Encolher':'Expandir'}" aria-expanded="${aberta}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="seta${aberta?' aberta':''}"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                </div>
            </div>
            <div class="alimentos-list" ${aberta?'':'hidden'}>
                ${alRows}
                <button class="btn-add-alimento" onclick="abrirModalAlimento('${r.id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Adicionar alimento
                </button>
            </div>
        </div>`;
    }).join('');
}

// ══════════════════════════════════════════
//  MEDICAMENTOS
// ══════════════════════════════════════════
let _medEditandoId = null;
let _appMedId = null;
const hojeKey = () => dataLocal();


function abrirModalMed(medId) {
    _medEditandoId = medId || null;
    document.getElementById('modalMedTitulo').textContent = medId ? 'Editar Medicamento' : 'Novo Medicamento';
    if(medId) {
        const m = gym.meds.find(x=>x.id===medId);
        if(m) {
            document.getElementById('medNome').value = m.nome;
            document.getElementById('medDose').value = m.dose;
            document.getElementById('medFreq').value = m.freq;
            document.getElementById('medHora').value = m.hora??'08:00';
            document.getElementById('medVia').value  = m.via||'oral';
            document.getElementById('medObs').value  = m.obs||'';
        }
    } else {
        ['medNome','medDose','medObs'].forEach(id=>document.getElementById(id).value='');
        document.getElementById('medFreq').value='diario';
        document.getElementById('medHora').value='08:00';
        document.getElementById('medVia').value='oral';
    }
    const dias = gym.meds.find(x=>x.id===medId)?.dias || [];
    document.querySelectorAll('#medDias input').forEach(c => c.checked = dias.includes(Number(c.value)));
    mostrarDiasMed();
    abrirModal('modalMed');
    // Ao editar, não abre o teclado do celular por cima do formulário
    if(!medId) setTimeout(()=>document.getElementById('medNome').focus(),100);
}

function mostrarDiasMed() {
    document.getElementById('medDias').hidden = document.getElementById('medFreq').value!=='dias';
}

function salvarMed() {
    const nome = document.getElementById('medNome').value.trim();
    const dose = document.getElementById('medDose').value.trim();
    if(!nome) { toast('Informe o nome do medicamento.','error'); return; }
    const obj = {
        nome, dose,
        freq: document.getElementById('medFreq').value,
        hora: document.getElementById('medHora').value,
        via:  document.getElementById('medVia').value,
        obs:  document.getElementById('medObs').value.trim(),
        dias: [...document.querySelectorAll('#medDias input:checked')].map(c=>Number(c.value)),
    };
    if(obj.freq!=='dias') obj.dias = [];
    else if(!obj.dias.length) { toast('Escolha pelo menos um dia da semana.','error'); return; }
    if(_medEditandoId) {
        const m = gym.meds.find(x=>x.id===_medEditandoId);
        if(m) Object.assign(m, obj);
        toast('Medicamento atualizado.','success');
    } else {
        gym.meds.push({ id:gerarId(), ...obj, apps:[] });
        toast('Medicamento adicionado!','success');
    }
    salvarDados(); fecharModal('modalMed'); renderMeds();
}

function excluirMed(id) {
    if(!confirm('Excluir este medicamento?')) return;
    gym.meds = gym.meds.filter(m=>m.id!==id);
    salvarDados(); renderMeds(); toast('Medicamento removido.','info');
}

function abrirRegistrarApp(medId) {
    _appMedId = medId;
    const m = gym.meds.find(x=>x.id===medId);
    if(!m) return;
    document.getElementById('modalAppMedNome').textContent = m.nome + (m.dose ? ' — ' + m.dose : '');
    const agora = new Date(), campoData = document.getElementById('appData');
    campoData.value = campoData.max = hojeKey();
    document.getElementById('appHora').value = agora.getHours().toString().padStart(2,'0') + ':' + agora.getMinutes().toString().padStart(2,'0');
    document.getElementById('appDose').value  = m.dose||'';
    document.getElementById('appObs').value   = '';
    abrirModal('modalApp');
}

function salvarApp() {
    const m = gym.meds.find(x=>x.id===_appMedId);
    if(!m) return;
    const data = document.getElementById('appData').value;
    if(!data || data>hojeKey()) { toast('Confira a data: use hoje ou um dia anterior.','error'); return; }
    if(!m.apps) m.apps = [];
    m.apps.push({
        id:   gerarId(),
        data,
        hora: document.getElementById('appHora').value,
        dose: document.getElementById('appDose').value.trim(),
        obs:  document.getElementById('appObs').value.trim(),
    });
    salvarDados(); fecharModal('modalApp'); renderMeds();
    toast('Aplicação registrada!','success');
}

function excluirApp(medId, appId) {
    if(!confirm('Excluir esta aplicação?')) return;
    const m = gym.meds.find(x=>x.id===medId);
    if(m) { m.apps = (m.apps||[]).filter(a=>a.id!==appId); salvarDados(); renderMeds(); }
}

function limparAplicacoes() {
    if(!confirm('Limpar todas as aplicações de hoje?')) return;
    const hoje = hojeKey();
    gym.meds.forEach(m => { m.apps = (m.apps||[]).filter(a=>a.data!==hoje); });
    salvarDados(); renderMeds(); toast('Aplicações limpas.','info');
}

// Todas as aplicações, da mais nova para a mais antiga
const appsEmOrdem = m => [...(m.apps||[])].sort((a,b) => ((b.data||'')+(b.hora||'')).localeCompare((a.data||'')+(a.hora||'')));
const _historicosAbertos = new Set(); // medicamentos com o histórico aberto

const DIAS_SEMANA = ['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
const diaSemana = data => new Date(data+'T00:00Z').getUTCDay() || 7; // 1 = segunda, 7 = domingo
const somarDias = (data, n) => new Date(Date.parse(data+'T00:00Z') + n*86400000).toISOString().slice(0,10);
function frequenciaMed(m) {
    if(m.freq!=='dias' || !m.dias?.length) return FREQ_LABEL[m.freq] || m.freq;
    const dias = m.dias.map(d => DIAS_SEMANA[d-1]).join(', ').replace(/, ([^,]*)$/, ' e $1');
    return dias[0].toUpperCase() + dias.slice(1);
}

const VEZES_DIA = { diario:1, '2x':2, '3x':3 };
function situacaoMed(m, hoje) {
    const apps = m.apps||[];
    const vezes = VEZES_DIA[m.freq];
    if(vezes) {
        const feitas = apps.filter(a=>a.data===hoje).length;
        return { texto: `${feitas} de ${vezes} hoje`, completo: feitas>=vezes };
    }
    if(m.freq==='dias' && m.dias?.length) {
        const feitas = apps.filter(a => a.data>=somarDias(hoje, 1-diaSemana(hoje)) && a.data<=hoje).length; // desde segunda
        let falta = apps.some(a=>a.data===hoje) ? 1 : 0;
        while(!m.dias.includes(diaSemana(somarDias(hoje, falta)))) falta++;
        return { texto: `${feitas} de ${m.dias.length} na semana · Próxima: ${falta ? DIAS_SEMANA[diaSemana(somarDias(hoje, falta))-1] : 'hoje'}`, completo: feitas>=m.dias.length };
    }
    const chave = a => (a.data||'') + (a.hora||'');
    const ultima = apps.reduce((u,a) => !u || chave(a)>=chave(u) ? a : u, null);
    if(!ultima) return { texto:'Nenhuma aplicação ainda', completo:false };
    const [ano,mes,dia] = ultima.data.split('-');
    const quando = ultima.data===hoje ? 'hoje' : `${dia}/${mes}/${ano}`;
    return { texto: `Última: ${quando}${ultima.hora ? ' às '+ultima.hora : ''}`, completo: ultima.data===hoje };
}

const FREQ_LABEL = { diario:'Diário', '2x':'2x/dia', '3x':'3x/dia', semanal:'Semanal', conforme:'Conforme necessário' };
const VIA_LABEL  = { oral:'Oral', sublingual:'Sublingual', injetavel:'Injetável', topico:'Tópico', gotas:'Gotas' };
const VIA_SVG = {
    oral:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="7" y="2" width="10" height="18" rx="5"/></svg>',
    sublingual: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20V4m-5 8h10"/></svg>',
    injetavel:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m18 2 4 4-14 14H4v-4L18 2zM10.5 6.5l7 7"/></svg>',
    topico:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/></svg>',
    gotas:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
};

function renderMeds() {
    const hoje = hojeKey();
    const appsHoje = [];
    gym.meds.forEach(m => {
        (m.apps||[]).filter(a=>a.data===hoje).forEach(a => appsHoje.push({...a, medId:m.id, medNome:m.nome}));
    });
    appsHoje.sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));

    document.getElementById('medsSubtitle').textContent =
        `${gym.meds.length} medicamento${gym.meds.length!==1?'s':''}`;
    document.getElementById('appsSubtitle').textContent =
        `${appsHoje.length} ${appsHoje.length!==1?'aplicações':'aplicação'} hoje`;

    // Lista de medicamentos
    const el = document.getElementById('medsList');
    if(!gym.meds.length) {
        el.innerHTML = `<div class="vazio">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            Nenhum medicamento. Clique em <strong>Adicionar</strong>.
        </div>`;
    } else {
        el.innerHTML = gym.meds.map(m => {
            const sit = situacaoMed(m, hoje);
            const appsHojeM = (m.apps||[]).filter(a=>a.data===hoje);
            const chips = appsHojeM.map(a =>
                `<span class="etiqueta verde">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:10px;height:10px;"><polyline points="20 6 9 17 4 12"/></svg>
                    ${a.hora||'--:--'}
                </span>`
            ).join('');
            return `<div class="med-card">
                <div class="med-card-body">
                    <div class="med-icon">${VIA_SVG[m.via]||VIA_SVG.oral}</div>
                    <div class="med-info">
                        <div class="med-nome">${esc(m.nome)}</div>
                        <div class="med-meta">
                            ${m.dose ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:11px;height:11px;"><rect x="7" y="2" width="10" height="18" rx="5"/></svg>${esc(m.dose)}</span>` : ''}
                            ${m.hora ? `<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:11px;height:11px;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${esc(m.hora)}</span>` : ''}
                            <span>${esc(frequenciaMed(m))}</span>
                            ${m.obs ? `<span>${esc(m.obs)}</span>` : ''}
                        </div>
                    </div>
                    <div class="med-acoes">
                        <button class="btn-primary" onclick="abrirRegistrarApp('${m.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            Aplicar
                        </button>
                        <button class="btn-icone" title="Editar" onclick="abrirModalMed('${m.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icone del" title="Excluir" onclick="excluirMed('${m.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                        </button>
                    </div>
                </div>
                <div class="med-apps-hoje"><span class="med-situacao${sit.completo?' completo':''}">${sit.texto}</span>${chips}</div>
                ${m.apps?.length ? `<details class="med-historico" ${_historicosAbertos.has(m.id)?'open':''} ontoggle="_historicosAbertos[this.open?'add':'delete']('${m.id}')">
                    <summary>Histórico (${m.apps.length})</summary>
                    <div class="med-historico-lista">${appsEmOrdem(m).map(a => `<div class="app-item">
                        <div class="app-info">
                            <div class="app-nome">${esc((a.data||'').split('-').reverse().join('/'))}${a.hora ? ' às '+esc(a.hora) : ''}</div>
                            ${a.dose||a.obs ? `<div class="app-dose">${esc([a.dose,a.obs].filter(Boolean).join(' · '))}</div>` : ''}
                        </div>
                        <button class="btn-icone del" title="Excluir aplicação" onclick="excluirApp('${m.id}','${a.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                        </button>
                    </div>`).join('')}</div>
                </details>` : ''}
            </div>`;
        }).join('');
    }

    // Histórico de aplicações hoje
    const apEl = document.getElementById('appsList');
    if(!appsHoje.length) {
        apEl.innerHTML = `<div class="vazio">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:28px;height:28px;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Nenhuma aplicação registrada hoje.
        </div>`;
    } else {
        apEl.innerHTML = appsHoje.map(a => `
            <div class="app-item">
                <div class="app-hora">${a.hora||'--:--'}</div>
                <div class="app-info">
                    <div class="app-nome">${esc(a.medNome)}</div>
                    ${a.dose||a.obs ? `<div class="app-dose">${esc([a.dose,a.obs].filter(Boolean).join(' · '))}</div>` : ''}
                </div>
                <button class="btn-icone del" title="Excluir" onclick="excluirApp('${a.medId}','${a.id}')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                </button>
            </div>`).join('');
    }
}

// ══════════════════════════════════════════
//  EVOLUÇÃO
// ══════════════════════════════════════════
// Tudo fica em objetos com chave fixa (dia, id do exercício), que a sincronização junta campo a campo, sem duplicar:
// gym.dias   { 'AAAA-MM-DD': { ex:{ idExercicio:1 }, ref:{ idRefeicao:1 }, total: refeições daquele dia } }
// gym.pesos  { 'AAAA-MM-DD': kg }
// gym.cargas { idExercicio: { nome, kg:{ 'AAAA-MM-DD': kg } } }  — o nome continua aqui se o exercício for excluído
function registrarNoDia(campo, id, feito) {
    const dia = (gym.dias ||= {})[dataLocal()] ||= {};
    if(feito) (dia[campo] ||= {})[id] = 1;
    else delete dia[campo]?.[id];
    return dia;
}
// Refaz o dia inteiro: inclui o que foi marcado hoje antes de este registro existir
function registrarRefeicoes() {
    let dia;
    gym.refeicoes.forEach(r => dia = registrarNoDia('ref', r.id, r.feitaEm===dataLocal()));
    // O total fica no dia: criar ou excluir refeição depois não muda o passado
    dia.total = new Set([...gym.refeicoes.map(r=>r.id), ...Object.keys(dia.ref||{})]).size;
}

const dataBR = data => data.split('-').reverse().join('/');
const kgTxt = v => comVirgula(Math.round(v*100)/100) + ' kg';
const mudancaTxt = v => Math.abs(v)<0.005 ? 'sem mudança' : (v>0 ? '+' : '−') + kgTxt(Math.abs(v));
const datasAte = (obj, hoje) => Object.keys(obj||{}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d<=hoje).sort();

// Valores por data, do mais antigo ao mais novo; a mudança é do último para o anterior
function lerSerie(porData, hoje) {
    const pontos = datasAte(porData, hoje).map(data => ({ data, v:porData[data] }));
    const ultimo = pontos.at(-1), anterior = pontos.at(-2);
    const recorde = pontos.reduce((r,p) => !r || p.v>r.v ? p : r, null);
    return { pontos, ultimo, anterior, recorde, mudanca: anterior ? ultimo.v-anterior.v : null };
}

const TREINOS_SEMANA = 3;
const plural = (n, um, varios) => n + ' ' + (n===1 ? um : varios);
const METAS_EVO = {
    treinos:   { marcos:[1,10,25,50,100,200,300,500,1000], un:['treino','treinos'],  titulo:n => n===1 ? 'Primeiro treino registrado' : n+' treinos' },
    semanas:   { marcos:[1,4,12,26,52,104], un:['semana','semanas'], titulo:n => (n===1 ? 'Primeira semana' : n+' semanas') + ' com ' + TREINOS_SEMANA + ' treinos' },
    sequencia: { marcos:[3,7,14,30,60,100,200,365], un:['dia','dias'], titulo:n => n+' dias seguidos com registro' },
    completos: { marcos:[1,7,30,100,200,365], un:['dia','dias'], titulo:n => n===1 ? 'Primeiro dia com todas as refeições' : n+' dias com todas as refeições' },
    cardio:    { marcos:[1,60,300,600,1500,3000,6000], un:['min','min'], titulo:n => n===1 ? 'Primeiro cardio' : n===60 ? '1 hora somada de cardio' : n/60+' horas somadas de cardio' },
};

// As conquistas são sempre recalculadas dos registros, nunca salvas
function calcularEvolucao(g, hoje) {
    const quantos = o => Object.keys(o||{}).length;
    const segCardio = {};
    (g.cardios||[]).forEach(c => { if(c.seg>=60) segCardio[c.data] = (segCardio[c.data]||0) + c.seg; }); // menos de 1 min é toque sem querer
    const conquistas = [], atual = {}, maior = {}, semanas = {};
    Object.keys(METAS_EVO).forEach(k => atual[k] = maior[k] = 0);
    const chegar = (k, valor, data) => {
        atual[k] = valor;
        METAS_EVO[k].marcos.filter(m => m>maior[k] && m<=valor).forEach(m => conquistas.push({ data, titulo:METAS_EVO[k].titulo(m) }));
        maior[k] = Math.max(maior[k], valor);
    };
    const semanaDe = data => somarDias(data, 1-diaSemana(data));
    const semana = inicio => semanas[inicio] ||= { treinos:0, refeicoes:0, seg:0 };
    let ultimo = '', seg = 0;
    datasAte({ ...g.dias, ...segCardio }, hoje).forEach(data => {
        const dia = g.dias?.[data] || {}, refeicoes = quantos(dia.ref), s = semana(semanaDe(data));
        if(!quantos(dia.ex) && !refeicoes && !segCardio[data]) return;
        if(quantos(dia.ex)) {
            s.treinos++;
            chegar('treinos', atual.treinos+1, data);
            if(s.treinos===TREINOS_SEMANA) chegar('semanas', atual.semanas+1, data);
        }
        s.refeicoes += refeicoes;
        if(refeicoes && refeicoes>=dia.total) chegar('completos', atual.completos+1, data);
        if(segCardio[data]) { s.seg += segCardio[data]; seg += segCardio[data]; chegar('cardio', Math.floor(seg/60), data); }
        chegar('sequencia', ultimo===somarDias(data,-1) ? atual.sequencia+1 : 1, data);
        ultimo = data;
    });
    // Hoje ainda sem registro não encerra a sequência
    if(ultimo<somarDias(hoje,-1)) atual.sequencia = 0;

    const cargas = Object.entries(g.cargas||{}).map(([id,c]) => {
        const treino = g.treinos.find(t => t.exercicios.some(e => e.id===id));
        return { id, treino:treino?.nome, nome:treino?.exercicios.find(e => e.id===id).nome || c.nome, ...lerSerie(c.kg, hoje) };
    }).filter(c => c.ultimo).sort((a,b) => b.ultimo.data.localeCompare(a.ultimo.data));
    cargas.forEach(c => {
        let recorde = c.pontos[0].v;
        c.pontos.forEach(p => {
            if(p.v>recorde) { conquistas.push({ data:p.data, titulo:'Recorde em '+c.nome+': '+kgTxt(p.v), detalhe:mudancaTxt(p.v-recorde) }); recorde = p.v; }
        });
    });
    const primeira = cargas.map(c => c.pontos[0].data).sort()[0];
    if(primeira) conquistas.push({ data:primeira, titulo:'Primeira carga registrada' });
    conquistas.sort((a,b) => b.data.localeCompare(a.data));

    const estaSemana = semana(semanaDe(hoje)), semanaPassada = semana(somarDias(semanaDe(hoje),-7));
    const metas = Object.entries(METAS_EVO).map(([k,m]) => ({ k, valor:atual[k], alvo:m.marcos.find(x => x>maior[k]), un:m.un, titulo:m.titulo }))
        .filter(m => m.alvo).map(m => ({ ...m, titulo:m.titulo(m.alvo) }));
    // A primeira semana é contada em treinos, e só vale como próxima meta se ainda couber nesta semana
    const s = metas.find(m => m.k==='semanas' && m.alvo===1);
    if(s) {
        const diasLivres = 7-diaSemana(hoje) + (quantos(g.dias?.[hoje]?.ex) ? 0 : 1);
        Object.assign(s, { valor:TREINOS_SEMANA-estaSemana.treinos<=diasLivres ? estaSemana.treinos : 0, alvo:TREINOS_SEMANA, un:METAS_EVO.treinos.un });
    }
    const proxima = metas.sort((a,b) => b.valor/b.alvo - a.valor/a.alvo)[0];
    return { vazio:!ultimo, inicioSemana:semanaDe(hoje), estaSemana, semanaPassada, sequencia:atual.sequencia, maiorSequencia:maior.sequencia,
        conquistas, proxima, cargas, peso:lerSerie(g.pesos, hoje) };
}

function textoCarga(exId) {
    const { ultimo, anterior, recorde, mudanca } = lerSerie(gym.cargas?.[exId]?.kg, dataLocal());
    if(!ultimo) return '';
    const texto = ultimo.data!==dataLocal() ? 'Última: '+kgTxt(ultimo.v)+' em '+dataBR(ultimo.data)
        : anterior ? mudancaTxt(mudanca)+' desde '+dataBR(anterior.data) : 'Primeiro registro';
    return texto + ' · Recorde: ' + kgTxt(recorde.v);
}
// Não redesenha a lista: o toque que tirou o foco do campo se perderia
function salvarCarga(campo, treinoId, exId) {
    const ex = gym.treinos.find(x=>x.id===treinoId)?.exercicios.find(x=>x.id===exId);
    const kg = Math.round(lerNumero(campo.value)*100)/100, hoje = dataLocal();
    if(!ex) return;
    if(campo.value.trim() && !(kg>0 && kg<=1000)) { toast('Confira a carga: use só números, como 22,5.','error'); return; }
    const antes = lerSerie(gym.cargas?.[exId]?.kg, somarDias(hoje,-1)).recorde;
    const c = (gym.cargas ||= {})[exId] ||= { kg:{} };
    c.nome = ex.nome;
    if(kg) c.kg[hoje] = kg; else delete c.kg[hoje];
    salvarDados();
    // Depois do toque em curso: a linha nova empurra a lista e ele cairia fora do lugar
    setTimeout(() => { const el = document.getElementById('carga-'+exId); if(el) el.textContent = textoCarga(exId); }, 300);
    if(antes && kg>antes.v) toast('Novo recorde: '+kgTxt(kg),'success');
}

function registrarPeso(e) {
    e.preventDefault();
    const campo = document.getElementById('evoPeso');
    if(!campo.value.trim()) { toast('Informe o peso.','error'); return; }
    if(salvarPeso(campo)) { campo.value = ''; toast('Peso registrado.','success'); }
}
// Sem exId: peso corporal
function excluirRegistro(data, exId) {
    if(!confirm('Excluir o registro de '+dataBR(data)+'?')) return;
    if(exId) delete gym.cargas[exId].kg[data];
    else {
        const era = gym.pesos[data];
        delete gym.pesos[data];
        if(gym.peso===era) gym.peso = lerSerie(gym.pesos, dataLocal()).ultimo?.v || null;
        renderCardio();
    }
    salvarDados(); redesenharTreinos(); renderEvolucao();
}

// O texto ao lado e a lista de registros trazem os mesmos valores
function graficoSerie({ pontos }, nome) {
    if(pontos.length<2) return '';
    const dia = p => Date.parse(p.data)/86400000, valores = pontos.map(p=>p.v);
    const min = Math.min(...valores), max = Math.max(...valores), ini = dia(pontos[0]), fim = dia(pontos.at(-1));
    const xy = pontos.map(p => ((dia(p)-ini)/(fim-ini)*100).toFixed(2)+' '+(max>min ? 34-(p.v-min)/(max-min)*28 : 20).toFixed(2));
    return '<figure class="evo-grafico"><svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="'+esc(nome)+': de '+kgTxt(pontos[0].v)+' em '+dataBR(pontos[0].data)+' a '+kgTxt(pontos.at(-1).v)+' em '+dataBR(pontos.at(-1).data)+'">'
        + '<path d="M'+xy.join('L')+'"/><path class="evo-ponto" d="M'+xy.at(-1)+'h0"/></svg>'
        + '<figcaption><span>'+dataBR(pontos[0].data)+'</span><span>'+(max>min ? 'de '+kgTxt(min)+' a '+kgTxt(max) : kgTxt(min))+'</span><span>'+dataBR(pontos.at(-1).data)+'</span></figcaption></figure>';
}
const listaSerie = ({ pontos }, exId) => '<div class="evo-registros">' + [...pontos].reverse().map(p => `<div class="app-item">
        <div class="app-info"><div class="app-nome">${kgTxt(p.v)}</div><div class="app-dose">${dataBR(p.data)}</div></div>
        <button class="btn-icone del" title="Excluir" aria-label="Excluir registro de ${dataBR(p.data)}" onclick="excluirRegistro('${p.data}'${exId ? `,'${esc(exId)}'` : ''})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
        </button></div>`).join('') + '</div>';

const _evoAbertos = new Set(); // listas abertas na aba
const abertoEvo = chave => `${_evoAbertos.has(chave)?'open':''} ontoggle="_evoAbertos[this.open?'add':'delete']('${esc(chave)}')"`;

function renderEvolucao() {
    if(document.getElementById('tabEvolucao').style.display==='none') return;
    const e = calcularEvolucao(gym, dataLocal());
    const html = (id, texto) => document.getElementById(id).innerHTML = texto;
    const numero = (nome, valor, nota) => `<div class="numero"><div class="numero-nome">${nome}</div><div class="numero-valor">${valor}</div><div class="evo-nota">${nota}</div></div>`;
    const min = seg => Math.round(seg/60)+'&nbsp;min', passada = v => 'Semana passada: '+v;

    document.getElementById('evoPeriodo').textContent = dataBR(e.inicioSemana)+' a '+dataBR(somarDias(e.inicioSemana,6));
    html('evoSemana', e.vazio ? '<div class="section-content vazio">Os registros começam agora. Marque um exercício, uma refeição ou faça um cardio, como já faz hoje, e o dia entra aqui sozinho.</div>'
        : '<div class="numeros">'
        + numero('Treinos', e.estaSemana.treinos, passada(e.semanaPassada.treinos))
        + numero('Refeições', e.estaSemana.refeicoes, passada(e.semanaPassada.refeicoes))
        + numero('Cardio', min(e.estaSemana.seg), passada(min(e.semanaPassada.seg)))
        + numero('Dias seguidos', e.sequencia, 'Maior sequência: '+e.maiorSequencia) + '</div>');

    const p = e.proxima;
    html('evoMeta', !p ? '' : `<div class="evo-meta">
        <div class="evo-nota">Próxima meta</div>
        <div class="evo-meta-titulo">${p.titulo}</div>
        <div class="barra"><div style="width:${p.valor/p.alvo*100}%"></div></div>
        <div class="evo-nota">${p.valor} de ${plural(p.alvo, ...p.un)} · ${p.alvo-p.valor===1 ? 'falta' : 'faltam'} ${p.alvo-p.valor}</div>
    </div>`);

    const linha = c => `<li class="app-item"><div class="app-info"><div class="app-nome">${esc(c.titulo).replace(/ kg$/,'&nbsp;kg')}</div><div class="app-dose">${dataBR(c.data)}</div></div>${c.detalhe ? `<span class="etiqueta">${c.detalhe}</span>` : ''}</li>`;
    const total = e.conquistas.length, recentes = 8;
    document.getElementById('evoConquistasSub').textContent = total ? plural(total,'conquista','conquistas') : 'As pequenas também contam';
    html('evoConquistas', (total ? '<ul class="evo-lista">'+e.conquistas.slice(0,recentes).map(linha).join('')+'</ul>' : '<div class="vazio">Nenhuma ainda. A primeira vem com o primeiro registro.</div>')
        + (total>recentes ? `<details class="cardio-historico" ${abertoEvo('conquistas')}><summary>Anteriores (${total-recentes})</summary><ul class="evo-lista">${e.conquistas.slice(recentes).map(linha).join('')}</ul></details>` : ''));

    const { ultimo, anterior, mudanca, pontos } = e.peso;
    html('evoPesoLista', !ultimo ? '<div class="vazio">Nenhum peso registrado com data.</div>'
        : `<div class="evo-peso"><div class="evo-valor">${kgTxt(ultimo.v)}</div><div class="evo-nota">${dataBR(ultimo.data)}${anterior ? ' · '+mudancaTxt(mudanca)+' desde '+dataBR(anterior.data) : ''}</div>${graficoSerie(e.peso,'Peso')}</div>
        <details class="cardio-historico" ${abertoEvo('peso')}><summary>Registros (${pontos.length})</summary>${listaSerie(e.peso)}</details>`);

    html('evoCargas', e.cargas.map(c => `<details class="evo-carga" ${abertoEvo(c.id)}>
        <summary class="app-item">
            <span class="app-info"><span class="app-nome">${esc(c.nome)}</span>
                <span class="app-dose">${c.treino ? esc(c.treino)+'<br>' : ''}Recorde: ${kgTxt(c.recorde.v)} em ${dataBR(c.recorde.data)}</span></span>
            <span class="evo-carga-valor">${kgTxt(c.ultimo.v)}<span class="evo-nota">${c.anterior ? mudancaTxt(c.mudanca) : '1º registro'}</span></span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="seta" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </summary>
        ${graficoSerie(c,c.nome)}${listaSerie(c,c.id)}
    </details>`).join('') || '<div class="vazio">Nenhuma carga ainda. Na aba Treinos, preencha <strong>Carga (kg)</strong> no exercício.</div>');
}

// Render inicial
if(!gym.meds) gym.meds = [];
renderTreinos();
renderDieta();
renderMeds();

// A página pode ficar aberta de um dia para o outro: refaz o "hoje"
document.addEventListener('visibilitychange', () => { if(!document.hidden) { renderMeds(); renderDieta(); virarDia(); } });
let _diaNaTela = hojeKey();
function virarDia() {
    if(_diaNaTela !== hojeKey()) { _diaNaTela = hojeKey(); redesenharTreinos(); renderMeds(); renderDieta(); renderEvolucao(); }
}
setInterval(virarDia, 60000);

// ══════════════════════════════════════════════
//  OBSERVAÇÕES — Cards no topo dos treinos
// ══════════════════════════════════════════════
function excluirObs(id) {
    if (!confirm('Excluir esta observação?')) return;
    gym.observacoes = (gym.observacoes || []).filter(o => o.id !== id);
    salvarDados();
    renderTreinos();
}

function toggleObs(id) {
    const obs = (gym.observacoes || []).find(o => o.id === id);
    if (obs) { obs.aberto = !obs.aberto; salvarDados(); renderTreinos(); }
}

function editarObsInline(id) {
    const obs = (gym.observacoes || []).find(o => o.id === id);
    if (!obs) return;
    const el = document.getElementById('obs-body-' + id);
    if (!el) return;
    const atual = obs.conteudo || '';
    el.innerHTML = `
        <textarea id="obs-edit-${id}" class="campo obs-campo">${esc(atual)}</textarea>
        <div class="obs-botoes">
            <button class="btn-cancel" onclick="cancelarEditObs('${id}')">
                Cancelar
            </button>
            <button class="btn-save" onclick="confirmarEditObs('${id}')">
                Salvar
            </button>
        </div>`;
    const ta = document.getElementById('obs-edit-' + id);
    if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

function confirmarEditObs(id) {
    const obs = (gym.observacoes || []).find(o => o.id === id);
    const ta  = document.getElementById('obs-edit-' + id);
    if (obs && ta) { obs.conteudo = ta.value; obs.updatedAt = new Date().toISOString(); }
    salvarDados(); renderTreinos();
}

function cancelarEditObs(id) { renderTreinos(); }

function renderObsCards() {
    const obs = gym.observacoes || [];
    if (!obs.length) return '';
    return obs.map(o => `
        <div class="treino-card obs-card-wrap">
            <div class="treino-card-header obs-header" onclick="toggleObs('${o.id}')">
                <div class="treino-card-info">
                    <div class="treino-card-nome">${esc(o.titulo)}</div>
                    <div class="treino-card-meta">
                        <span>Observação</span>
                    </div>
                </div>
                <div class="treino-card-acoes" onclick="event.stopPropagation()">
                    <button class="btn-icone" onclick="editarObsInline('${o.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn-icone del" onclick="excluirObs('${o.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                    </button>
                    <button class="btn-icone">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="seta${o.aberto?' aberta':''}">
                            <polyline points="6 9 12 15 18 9"/>
                        </svg>
                    </button>
                </div>
            </div>
            ${o.aberto ? `<div class="treino-card-body" id="obs-body-${o.id}">
                <div class="obs-conteudo" onclick="editarObsInline('${o.id}')">${o.conteudo ? esc(o.conteudo) : '<em>Clique para escrever...</em>'}</div>
            </div>` : ''}
        </div>`).join('');
}
// ══════════════════════════════════════════
//  CARDIO LIVRE
// ══════════════════════════════════════════
// Níveis: [nome, MET]. Fonte: Compendium of Physical Activities 2024 (caminhada, corrida, bicicleta e escada).
const CARDIOS = {
    bike:     { nome:'Bike',     rotulo:'Intensidade', niveis:[['Leve',4],['Moderada',6],['Forte',8],['Muito forte',10.8]], icone:'<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17l4-8h6l3 8M9.5 9l3.5 8h-7.5M8 6h3M15.5 9l-1-4h3"/>' },
    esteira:  { nome:'Esteira',  rotulo:'Velocidade',  niveis:[['4 km/h',3.5],['5 km/h',3.8],['6 km/h',4.8],['8 km/h',8.5],['10 km/h',9.3],['11 km/h',11],['13 km/h',12]], icone:'<path d="M2 19h17l2-14h-4M2 16h14.5"/>' },
    escada:   { nome:'Escada',   rotulo:'Ritmo',       niveis:[['Devagar',4.5],['Médio',6.8],['Rápido',9.3]], icone:'<path d="M3 20h5v-5h5v-5h5V5h3"/>' },
    caminhada: { nome:'Caminhada', rotulo:'Velocidade', niveis:[['4 km/h',3],['5 km/h',3.8],['6 km/h',4.8],['7 km/h',5.5]], icone:'<circle cx="12.5" cy="4" r="2"/><path d="M12 8.5l-1 6 3.5 2.5 1 4M11 14.5L8.5 21M12 8.5l-3.5 2-.5 3M12.5 9l2 2.5 2.5 1"/>' },
};

// ms = tempo já contado; esforco = soma de MET × ms; desde = início do trecho atual (null = pausado).
// Conta pela hora do aparelho: tela apagada ou página recarregada não perdem tempo.
function somarCardio(c, agora) {
    const trecho = c.desde ? Math.max(0, agora - c.desde) : 0;
    return { ...c, ms:c.ms+trecho, esforco:c.esforco + trecho*CARDIOS[c.tipo].niveis[c.nivel][1], desde:c.desde ? agora : null };
}
const kcalCardio = (c, peso) => c.esforco/3600000*(peso||0); // 1 MET = 1 kcal por kg por hora
function tempoCardio(ms) {
    const s = Math.floor(ms/1000), d = n => String(n).padStart(2,'0');
    return (s>=3600 ? Math.floor(s/3600)+':' : '') + d(Math.floor(s/60)%60) + ':' + d(s%60);
}

const CARDIO_KEY = 'zara_cardio_v1'; // o cronômetro é deste aparelho; só o cardio finalizado vai para a nuvem
let _cardioRelogio = 0;
function lerCardio() {
    try { const c = JSON.parse(localStorage.getItem(CARDIO_KEY)); return CARDIOS[c?.tipo]?.niveis[c.nivel] ? c : null; } catch { return null; }
}
function guardarCardio(c) {
    if(c) localStorage.setItem(CARDIO_KEY, JSON.stringify(c)); else localStorage.removeItem(CARDIO_KEY);
    renderCardio();
}
function iniciarCardio(tipo) {
    guardarCardio(lerCardio() || { tipo, nivel:0, ms:0, esforco:0, desde:Date.now() });
    document.getElementById('cardioPausar').focus();
}
function nivelCardio(nivel) {
    const c = lerCardio();
    if(c) guardarCardio({ ...somarCardio(c, Date.now()), nivel });
    document.getElementById('cardioNivel'+nivel)?.focus(); // redesenhar tira o foco
}
function pausarCardio() {
    const c = lerCardio();
    if(c) guardarCardio({ ...somarCardio(c, Date.now()), desde:c.desde ? null : Date.now() });
    document.getElementById('cardioPausar')?.focus();
}
function finalizarCardio() {
    const lido = lerCardio();
    if(!lido) { renderCardio(); return; }
    const c = somarCardio(lido, Date.now());
    (gym.cardios ||= []).push({ id:gerarId(), tipo:c.tipo, data:dataLocal(), seg:Math.round(c.ms/1000), kcal:Math.round(kcalCardio(c, gym.peso)) });
    salvarDados(); guardarCardio(null); toast('Cardio salvo!','success');
}
function descartarCardio() {
    if(confirm('Descartar este cardio sem salvar?')) guardarCardio(null);
}
function excluirCardio(id) {
    if(!confirm('Excluir este cardio?')) return;
    gym.cardios = gym.cardios.filter(c=>c.id!==id);
    salvarDados(); renderCardio(); toast('Cardio excluído.','info');
}
function salvarPeso(campo) {
    const peso = lerNumero(campo.value);
    if(campo.value.trim() && !(peso>=20 && peso<=400)) { toast('Confira o peso: use só números, como 82,5.','error'); return; }
    gym.peso = peso || null;
    if(peso) (gym.pesos ||= {})[dataLocal()] = peso; else delete gym.pesos?.[dataLocal()];
    salvarDados(); renderCardio(); renderEvolucao();
    return true;
}

function contarCardio() {
    const lido = lerCardio();
    if(!lido) { renderCardio(); return; } // finalizado em outra aba
    const c = somarCardio(lido, Date.now());
    document.getElementById('cardioTempo').textContent = tempoCardio(c.ms);
    document.getElementById('cardioKcal').textContent = gym.peso ? Math.round(kcalCardio(c, gym.peso)) : '--';
}
function renderCardio() {
    const c = lerCardio(), feitos = gym.cardios||[], hoje = feitos.filter(x=>x.data===dataLocal());
    const min = seg => Math.round(seg/60)+' min', kcal = v => v ? ` · ${v} kcal` : '';
    const soma = k => hoje.reduce((s,x)=>s+(x[k]||0),0);
    document.getElementById('cardioSubtitle').textContent = hoje.length ? `Hoje: ${min(soma('seg'))}${kcal(soma('kcal'))}` : 'Nenhum cardio hoje';
    const campo = document.getElementById('cardioPeso');
    if(document.activeElement!==campo) campo.value = gym.peso ? comVirgula(gym.peso) : '';

    clearInterval(_cardioRelogio);
    const tela = document.getElementById('cardioTela');
    if(c) {
        const m = CARDIOS[c.tipo];
        tela.innerHTML = `<div class="cardio-ativo">
            <div class="cardio-modo">${m.nome}${c.desde ? '' : ' · pausado'}</div>
            <div class="cardio-numeros">
                <div><span class="cardio-valor" id="cardioTempo" role="timer"></span><span class="cardio-rotulo">Tempo</span></div>
                <div><span class="cardio-valor" id="cardioKcal"></span><span class="cardio-rotulo">kcal (${gym.peso ? umaCasa(m.niveis[c.nivel][1]*gym.peso/60)+' por min' : 'informe o peso'})</span></div>
            </div>
            <div class="cardio-niveis" role="group" aria-label="${m.rotulo}"><span class="cardio-rotulo">${m.rotulo}</span>
                ${m.niveis.map((n,i) => `<button class="btn-sec" id="cardioNivel${i}" aria-pressed="${i===c.nivel}" onclick="nivelCardio(${i})">${n[0]}</button>`).join('')}
            </div>
            <div class="cardio-acoes">
                <button class="btn-save" id="cardioPausar" onclick="pausarCardio()">${c.desde ? 'Pausar' : 'Continuar'}</button>
                <button class="btn-primary" onclick="finalizarCardio()">Finalizar</button>
                <button class="btn-cancel" onclick="descartarCardio()">Descartar</button>
            </div>
        </div>`;
        contarCardio();
        if(c.desde) _cardioRelogio = setInterval(contarCardio, 1000);
    } else {
        tela.innerHTML = `<div class="cardio-opcoes">${Object.entries(CARDIOS).map(([id,m]) => `<button onclick="iniciarCardio('${id}')" aria-label="Iniciar ${m.nome}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m.icone}</svg>${m.nome}</button>`).join('')}</div>`;
    }
    document.getElementById('cardioHistorico').hidden = !feitos.length;
    document.getElementById('cardioTotal').textContent = feitos.length;
    document.getElementById('cardioLista').innerHTML = [...feitos].reverse().map(x => `<div class="app-item">
        <div class="app-info"><div class="app-nome">${esc(CARDIOS[x.tipo]?.nome || x.tipo)}</div>
        <div class="app-dose">${esc(String(x.data).split('-').reverse().join('/'))} · ${tempoCardio(x.seg*1000)}${kcal(Number(x.kcal))}</div></div>
        <button class="btn-icone del" title="Excluir" onclick="excluirCardio('${esc(x.id)}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
        </button></div>`).join('');
}
renderCardio();

nuvem.iniciar();
