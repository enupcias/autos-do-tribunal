// Transforma os autos em texto (autos-*.js) em objetos: window.TRIBUNAL = { processos, apensos }
(function () {
  const todos = window.AUTOS.join('\n').split(/^# /m).slice(1).map((bloco) => {
    const [cab, corpo] = bloco.split(/^--$/m);
    const linhas = cab.trim().split('\n');
    const [num, titulo] = linhas[0].split(' | ');
    const p = { num: num.trim(), titulo: titulo.trim(), falas: [] };
    for (const l of linhas.slice(1)) {
      const i = l.indexOf(':');
      p[l.slice(0, i)] = l.slice(i + 1).trim();
    }
    const lista = (s) => (s ? s.split(',').map((x) => x.trim()) : []);
    // "Shadow, o ouriço" é uma parte só
    p.reus = p.num === '009' ? [p.reu] : lista(p.reu);
    p.autores = lista(p.autor);
    p.folhas = lista(p.folhas).map(Number);
    p.ano = p.data.slice(-4);
    let dia = p.data;
    for (let l of corpo.trim().split('\n')) {
      if (l.startsWith('@@')) { dia = l.slice(2).trim(); continue; }
      const mesa = l.startsWith('>>');
      if (mesa) l = l.slice(2);
      const [autor, hora, ...resto] = l.split('|');
      p.falas.push({ autor, hora, dia, mesa, texto: resto.join('|').replace(/¶/g, '\n') });
    }
    return p;
  });
  window.TRIBUNAL = {
    processos: todos.filter((p) => !p.num.startsWith('A')),
    apensos: todos.filter((p) => p.num.startsWith('A')),
  };
})();
