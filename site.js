(function () {
  'use strict';
  const { processos, apensos } = window.TRIBUNAL;
  const todos = [...processos, ...apensos];
  const $ = (s) => document.querySelector(s);
  const TOTAL_FOLHAS = 32;
  const FOLHA_LARGA = 27; // desta em diante as capturas são da janela larga do Discord
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const dois = (n) => String(n).padStart(2, '0');
  const ligar = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
  const fls = (l) => {
    const seq = l.length > 2 && l.every((n, i) => !i || n === l[i - 1] + 1);
    return (l.length > 1 ? 'fls. ' : 'fl. ') + (seq ? dois(l[0]) + ' a ' + dois(l[l.length - 1]) : ligar(l.map(dois)));
  };
  const rota = (p) => (p.num[0] === 'A' ? '#apenso-' : '#processo-') + p.num;
  const chave = (d) => d.split('/').reverse().join('');
  const sobrio = (p) => p.num === '046';
  const aberto = (p) => /^Aguardando/.test(p.situacao || '');

  // ---------- texto das falas: escapa primeiro, formata depois ----------
  const nomes = [...new Set([...todos.flatMap((p) => p.falas.map((f) => f.autor)), ...processos.flatMap((p) => [...p.autores, ...p.reus]), 'L I N U X'])]
    .sort((a, b) => b.length - a.length).map((n) => reEsc(esc(n)));
  const marcas = new RegExp('\\*\\*([\\s\\S]+?)\\*\\*|\\*([^*\\n]+)\\*|(\\[[^\\]\\n]+\\])|(#(?:🚨|⚖️┇)denúncia)|(@(?:' + nomes.join('|') + '|[\\p{L}\\p{N}_]+))', 'giu');
  const formatar = (t) => esc(t).replace(marcas, (m, negrito, italico, anexo, canal, mencao) => {
    if (negrito) return '<strong>' + negrito + '</strong>';
    if (italico) return '<em>' + italico + '</em>';
    if (anexo) return '<span class="anexo">' + anexo + '</span>';
    if (canal) return '<span class="canal-chip">' + canal + '</span>';
    return '<span class="mencao">' + mencao + '</span>';
  });

  // ---------- capa e destaque ----------
  const porData = [...processos].sort((a, b) => chave(a.data).localeCompare(chave(b.data)));
  const diasFala = todos.flatMap((p) => p.falas.map((f) => f.dia)).sort((a, b) => chave(a).localeCompare(chave(b)));
  $('#periodo').textContent = 'Denúncias registradas de ' + porData[0].data + ' a ' + diasFala[diasFala.length - 1] + '.';

  const contar = (listas) => {
    const m = new Map();
    listas.flat().forEach((x) => m.set(x, (m.get(x) || 0) + 1));
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  const [maisAutor] = contar(processos.map((p) => p.autores));
  const [maisReu] = contar(processos.map((p) => p.reus));
  $('#contagem').innerHTML = [
    [processos.length, 'processos'],
    [apensos.length, 'apensos'],
    [TOTAL_FOLHAS, 'folhas de prova'],
    [maisAutor[0], 'quem mais denunciou (' + maisAutor[1] + ')', 'nome'],
    [maisReu[0], 'quem mais foi denunciado (' + maisReu[1] + ')', 'nome'],
  ].map(([v, r, c]) => `<div><dt>${esc(r)}</dt><dd class="${c || ''}">${esc(v)}</dd></div>`).join('');

  // em destaque: o processo aberto mais novo (ou o último) e o último julgamento
  const d = porData.filter(aberto).pop() || porData[porData.length - 1];
  const julgado = processos.find((p) => p.num === '047');
  $('#destaque').innerHTML = `
    <p><span class="carimbo urgente">${esc(d.situacao)}</span></p>
    <h2 id="titulo-destaque">${esc(d.titulo)}</h2>
    <p class="partes">Processo ${d.num}. ${esc(ligar(d.autores))} contra ${esc(ligar(d.reus))}, ${d.data}.</p>
    <p class="cartorio">${esc(d.ementa)}</p>
    <a class="botao cheio" href="${rota(d)}">Ler o processo ${d.num}</a>
    ${julgado === d ? '' : `<p class="julgado"><b>Último julgamento:</b> <a href="${rota(julgado)}">${esc(julgado.titulo)}</a>. ${esc(julgado.desfecho.split('. ')[0])}.</p>`}`;

  // ---------- lista de processos ----------
  const linha = (p) => `<li class="linha" data-num="${p.num}"><a href="${rota(p)}">
    <span class="n">${p.num}</span>
    <span class="t">${esc(p.titulo)}</span>
    ${p.autores.length ? `<span class="p">${esc(ligar(p.autores))} contra ${esc(ligar(p.reus))}</span>` : `<span class="p">${p.falas.length} ${p.falas.length > 1 ? 'mensagens' : 'mensagem'}</span>`}
    <span class="m"><span>${p.data}</span>${p.situacao ? `<span class="carimbo${aberto(p) ? ' urgente' : ''}${sobrio(p) ? ' sobrio' : ''}">${esc(p.situacao)}</span>` : ''}</span>
    <span class="trecho" hidden></span></a></li>`;

  const anos = [...new Set(porData.map((p) => p.ano))];
  $('#lista').innerHTML = anos.map((ano) => {
    const doAno = porData.filter((p) => p.ano === ano);
    const meses = [...new Set(doAno.map((p) => p.data.slice(3, 5)))];
    const nomeMes = (m) => MESES[m - 1];
    const periodo = meses.length > 1 ? nomeMes(meses[0]) + ' a ' + nomeMes(meses[meses.length - 1]) : nomeMes(meses[0]);
    return `<section class="grupo-ano"><h3 class="ano">${ano}<small>${periodo}, <span class="qtd">${doAno.length}</span> processos no ano</small></h3>` +
      meses.map((m) => `<div class="grupo-mes"><h4 class="mes">${nomeMes(m)}</h4><ol class="linhas">${doAno.filter((p) => p.data.slice(3, 5) === m).map(linha).join('')}</ol></div>`).join('') +
      '</section>';
  }).join('');
  $('#lista-apensos').innerHTML = apensos.map(linha).join('');

  const botaoFolha = (n) => `<li><button type="button" class="folha-btn" data-folha="${n}"${n >= FOLHA_LARGA ? ' data-larga' : ''} aria-label="Abrir a folha ${dois(n)}"><img src="folhas/fls-${dois(n)}.png" alt="" loading="lazy" width="435" height="1590"><span>fl. ${dois(n)}</span></button></li>`;
  $('#lista-folhas').innerHTML = Array.from({ length: TOTAL_FOLHAS }, (_, i) => botaoFolha(i + 1)).join('');

  // ---------- busca e filtros ----------
  const opcoes = (rotulo, itens) => `<option value="">${rotulo}</option>` + itens.map(([v, n]) => `<option value="${esc(v)}">${esc(v)} (${n})</option>`).join('');
  $('#parte').innerHTML = opcoes('Todas', contar(processos.map((p) => [...new Set([...p.autores, ...p.reus])])).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')));
  $('#situacao').innerHTML = opcoes('Todas', contar(processos.map((p) => p.situacao)));

  // normaliza caractere a caractere para os índices do trecho baterem com o original
  const plano = (s) => Array.from(s, (c) => (c.normalize('NFD')[0] || c).toLowerCase().slice(0, 1) || c).join('');
  const linhas = new Map([...document.querySelectorAll('#lista .linha')].map((el) => [el.dataset.num, el]));

  function filtrar() {
    const q = plano($('#busca').value.trim());
    const parte = $('#parte').value;
    const sit = $('#situacao').value;
    let n = 0;
    for (const p of processos) {
      const el = linhas.get(p.num);
      const trecho = el.querySelector('.trecho');
      trecho.hidden = true;
      let ok = (!parte || p.autores.includes(parte) || p.reus.includes(parte)) && (!sit || p.situacao === sit);
      if (ok && q) {
        const fala = p.falas.find((f) => plano(f.texto).includes(q));
        ok = !!fala || plano(p.titulo).includes(q);
        if (fala) {
          const letras = Array.from(fala.texto);
          const i = Array.from(plano(fala.texto).split(q)[0]).length;
          const tam = Array.from(q).length;
          const corta = (a, b) => esc(letras.slice(a, b).join('').replace(/\s+/g, ' '));
          trecho.innerHTML = `${esc(fala.autor)}: ${i > 30 ? '…' : ''}${corta(Math.max(0, i - 30), i)}<mark>${corta(i, i + tam)}</mark>${corta(i + tam, i + tam + 50)}${i + tam + 50 < letras.length ? '…' : ''}`;
          trecho.hidden = false;
        }
      }
      el.hidden = !ok;
      if (ok) n++;
    }
    document.querySelectorAll('.grupo-mes, .grupo-ano').forEach((g) => { g.hidden = !g.querySelector('.linha:not([hidden])'); });
    const ativo = q || parte || sit;
    $('#resultado').textContent = ativo ? `${n} de ${processos.length} processos` : `${processos.length} processos, do mais antigo ao mais novo`;
    $('#vazio').hidden = n > 0;
    $('#limpar').disabled = !ativo;
  }
  const limpar = () => { $('#filtros').reset(); filtrar(); $('#busca').focus(); };
  $('#filtros').addEventListener('input', filtrar);
  $('#filtros').addEventListener('change', filtrar);
  $('#filtros').addEventListener('submit', (e) => e.preventDefault());
  $('#limpar').addEventListener('click', limpar);
  $('#limpar-vazio').addEventListener('click', limpar);
  filtrar();

  // ---------- peça ----------
  const PECAS = {
    '047': ['Denúncia', 'Defesa', 'Réplica', 'Convocação de testemunha', 'Depoimento', 'Segunda defesa', 'Aparte da testemunha', 'Pedido da defesa', 'Resposta da acusação', 'Aviso de comparecimento', 'Depoimento da vítima', 'Chamamento das partes', 'Pedido de prazo', 'Sentença'],
    '048': ['Denúncia', 'Resposta do denunciado', 'Despacho', 'Agradecimento da denunciante', 'Elogio ao despacho', 'Complemento do elogio'],
    '049': ['Denúncia', 'Aparte', 'Destaque do pedido', 'Reação do denunciado', 'Manifestação do denunciado', 'Comentário', 'Alegações finais'],
    '050': ['Denúncia', 'Defesa'],
  };
  const TERCEIROS = { LINUX: 'administrador', 'o rapsódia': 'testemunha', A4m: 'vítima' };
  const papelDe = (p, nome) => (p.autores.includes(nome) ? 'denunciante' : p.reus.includes(nome) ? 'parte denunciada' : TERCEIROS[nome] || '');
  function transcricao(p) {
    const pecas = PECAS[p.num];
    const variosDias = new Set(p.falas.map((f) => f.dia)).size > 1;
    let dia = variosDias ? '' : p.data;
    let ultimo = null;
    const itens = p.falas.map((f, i) => {
      let h = '';
      if (f.dia !== dia) { h += `<li class="dia">${f.dia}</li>`; dia = f.dia; ultimo = null; }
      if (f.mesa) {
        ultimo = null;
        return h + `<li class="mesa"><span class="rotulo">Ato da mesa: ${esc(f.autor)}, ${esc(f.hora)}</span><div class="texto">${formatar(f.texto)}</div></li>`;
      }
      const segue = !pecas && ultimo && ultimo.autor === f.autor && ultimo.hora === f.hora;
      ultimo = f;
      let classe = segue ? 'fala segue' : 'fala';
      let topo = segue ? `<span class="pular">${esc(f.autor)}:</span>` : `<div class="quem"><b>${esc(f.autor)}</b><time>${esc(f.hora)}</time></div>`;
      if (pecas) {
        const acusa = p.autores.includes(f.autor);
        classe += acusa ? ' lado-a' : p.reus.includes(f.autor) ? ' lado-b' : ' lado-n';
        topo = `<div class="quem"><h3 class="papel">${pecas[i] || 'Manifestação'}</h3></div><div class="quem"><b>${esc(f.autor)}</b><span>${papelDe(p, f.autor)}</span><time>${esc(f.hora)}</time></div>`;
      }
      return h + `<li class="${classe}">${topo}<div class="texto">${formatar(f.texto)}</div></li>`;
    });
    return `<div class="conversa${pecas ? ' pecas' : ''}"><ol>${itens.join('')}</ol></div>`;
  }

  function montar(p) {
    const apenso = p.num[0] === 'A';
    const lista = apenso ? apensos : porData;
    const i = lista.indexOf(p);
    const vizinho = (q, t) => (q ? `<a class="botao" href="${rota(q)}" aria-label="${t}: ${apenso ? 'apenso' : 'processo'} ${q.num}">${t}</a>` : '');
    const trilho = `<div class="trilho"><a class="botao" href="#${apenso ? 'apensos' : 'processos'}" data-voltar>Voltar à lista</a><span class="vizinhos">${vizinho(lista[i - 1], 'Anterior')}${vizinho(lista[i + 1], 'Próximo')}</span></div>`;
    const dado = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    const q = apenso
      ? dado('Data', p.data)
      : dado('Classe', esc(p.classe)) + dado(p.autores.length > 1 ? 'Denunciantes' : 'Denunciante', esc(ligar(p.autores))) +
        dado(p.reus.length > 1 ? 'Denunciados' : 'Denunciado', esc(ligar(p.reus))) + dado('Data', p.data) +
        dado('Situação', `<span class="carimbo${aberto(p) ? ' urgente' : ''}${sobrio(p) ? ' sobrio' : ''}">${esc(p.situacao)}</span>`);
    const cartorio = (titulo, texto) => (texto ? `<section class="bloco"><h2>${titulo}</h2><p class="origem">Redação do arquivo, não é fala de ninguém.</p><div class="cartorio-bloco cartorio">${esc(texto)}</div></section>` : '');
    $('#peca').innerHTML = `${trilho}<div class="auto"><div class="auto-folha">
      <p class="numero">${apenso ? 'Apenso' : 'Processo'} ${p.num}</p>
      <h1>${esc(p.titulo)}</h1>
      <dl class="qualifica">${q}</dl>
      ${cartorio('Ementa', p.ementa)}
      <section class="bloco"><h2>Transcrição literal</h2><p class="origem">Falas reais do canal, com a grafia original.</p>${transcricao(p)}</section>
      ${cartorio('Desfecho', p.desfecho)}
      <section class="bloco"><h2>Provas</h2><p class="fls-texto">${fls(p.folhas)}</p><ol class="folhas">${p.folhas.map(botaoFolha).join('')}</ol></section>
      </div></div>${trilho}`;
    document.title = `${apenso ? 'Apenso' : 'Processo'} ${p.num}: ${p.titulo} · Tribunal`;
  }

  // ---------- visor de folhas ----------
  const visor = $('#visor');
  const palco = $('#palco');
  let folha = 1;
  let abriuAqui = false;
  let origem = null;

  function mostrarFolha(n) {
    folha = n;
    $('#visor-titulo').textContent = `Folha ${dois(n)} de ${TOTAL_FOLHAS}`;
    $('#visor-img').src = `folhas/fls-${dois(n)}.png`;
    palco.classList.toggle('larga', n >= FOLHA_LARGA);
    $('#visor-img').alt = `Captura de tela do canal, folha ${dois(n)}`;
    $('#anterior').disabled = n === 1;
    $('#proxima').disabled = n === TOTAL_FOLHAS;
    ampliar(false);
    palco.scrollTo(0, 0);
    if (!visor.open) { visor.showModal(); $('#fechar').focus(); }
  }
  function ampliar(sim) {
    palco.classList.toggle('ampliado', sim);
    $('#ampliar').setAttribute('aria-pressed', sim);
    $('#ampliar').textContent = sim ? 'Reduzir' : 'Ampliar';
  }
  function trocarFolha(passo) {
    const n = folha + passo;
    if (n < 1 || n > TOTAL_FOLHAS) return;
    history.replaceState(history.state, '', '#folha-' + dois(n));
    ultimaRota = location.hash;
    mostrarFolha(n);
    // botão que acabou de desabilitar perde o foco: devolve a um controle válido
    if (!visor.contains(document.activeElement) || document.activeElement.disabled) $('#fechar').focus();
  }
  function fecharVisor() {
    if (abriuAqui) { history.back(); return; }
    history.replaceState(null, '', location.pathname + location.search + '#provas');
    rotear();
  }
  $('#fechar').addEventListener('click', fecharVisor);
  $('#anterior').addEventListener('click', () => trocarFolha(-1));
  $('#proxima').addEventListener('click', () => trocarFolha(1));
  $('#ampliar').addEventListener('click', () => ampliar(!palco.classList.contains('ampliado')));
  $('#visor-img').addEventListener('click', () => ampliar(!palco.classList.contains('ampliado')));
  visor.addEventListener('cancel', (e) => { e.preventDefault(); fecharVisor(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); fecharVisor(); return; }
    if (palco.classList.contains('ampliado') && document.activeElement === palco) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); trocarFolha(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); trocarFolha(1); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-folha]');
    if (!b) return;
    origem = b;
    history.pushState({ visor: true }, '', '#folha-' + dois(b.dataset.folha));
    abriuAqui = true;
    ultimaRota = location.hash;
    mostrarFolha(Number(b.dataset.folha));
  });

  // ---------- rotas ----------
  history.scrollRestoration = 'manual';
  let atual = null; // peça aberta (null = início)
  let rolagemInicio = 0;
  let vistaPronta = false;
  let pelaBarra = false; // link do topo vai à seção; voltar restaura o lugar da lista
  let ultimaRota = null; // popstate e hashchange disparam juntos: trata cada endereço uma vez

  function rotear() {
    if (location.hash === ultimaRota) return;
    ultimaRota = location.hash;
    const h = location.hash.slice(1);
    const mf = h.match(/^folha-(\d+)$/);
    if (mf && +mf[1] >= 1 && +mf[1] <= TOTAL_FOLHAS) {
      abriuAqui = !!(history.state && history.state.visor);
      mostrarFolha(+mf[1]);
      vistaPronta = true;
      return;
    }
    const voltandoDoVisor = visor.open;
    if (voltandoDoVisor) {
      visor.close();
      if (origem && origem.isConnected) origem.focus({ preventScroll: true });
    }
    const m = h.match(/^(processo|apenso)-(\w+)$/);
    const p = m && todos.find((x) => x.num === m[2]);
    if (p) {
      if (p !== atual) {
        if (!atual) rolagemInicio = scrollY;
        atual = p;
        montar(p);
        $('#inicio').hidden = true;
        $('#peca').hidden = false;
        scrollTo(0, 0);
        if (vistaPronta) $('#peca').focus({ preventScroll: true });
      }
    } else {
      const vinhaDe = atual;
      atual = null;
      $('#peca').hidden = true;
      $('#inicio').hidden = false;
      document.title = 'Autos do Tribunal · #🚨denúncia';
      const secao = ['processos', 'apensos', 'provas'].includes(h) && document.getElementById(h);
      if (vinhaDe && !pelaBarra) {
        // volta para o mesmo lugar da lista, com o foco no processo que estava aberto
        const link = document.querySelector(`#inicio .linha a[href="${rota(vinhaDe)}"]`);
        if (rolagemInicio) scrollTo(0, rolagemInicio);
        else if (link) link.scrollIntoView({ block: 'center' });
        if (link) link.focus({ preventScroll: true });
      } else if (!voltandoDoVisor) {
        if (secao) { secao.scrollIntoView(); if (vistaPronta) secao.focus({ preventScroll: true }); }
        else scrollTo(0, 0);
      }
    }
    vistaPronta = true;
  }
  // "Voltar à lista" sempre volta à lista, mesmo depois de navegar entre processos
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (a.id === 'pular') { e.preventDefault(); (atual ? $('#peca') : $('#conteudo')).focus(); return; }
    e.preventDefault();
    pelaBarra = !!a.closest('.barra');
    const destino = a.getAttribute('href');
    if (destino !== location.hash) history.pushState(null, '', destino);
    else if (!atual) document.getElementById(destino.slice(1))?.scrollIntoView();
    rotear();
    pelaBarra = false;
  });
  addEventListener('popstate', rotear);
  addEventListener('hashchange', rotear);

  // ---------- tema ----------
  const escuroSistema = matchMedia('(prefers-color-scheme: dark)');
  const escuro = () => (document.documentElement.dataset.tema || (escuroSistema.matches ? 'escuro' : 'claro')) === 'escuro';
  const rotuloTema = () => { $('#tema').textContent = escuro() ? 'Tema claro' : 'Tema escuro'; };
  $('#tema').addEventListener('click', () => {
    const t = escuro() ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = t;
    try { localStorage.setItem('tema', t); } catch (e) { /* file:// pode bloquear */ }
    rotuloTema();
  });
  escuroSistema.addEventListener('change', rotuloTema);
  rotuloTema();
  rotear();
})();
