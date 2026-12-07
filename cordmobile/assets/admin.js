/* Painel /seja-cord/candidaturas/ */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CARGOS = { 'publicitario': 'Publicitário', 'discord-builder': 'Discord Builder', 'designer': 'Designer', 'outros': 'Outros' };
  var token = '', dados = [];

  try { token = sessionStorage.getItem('cord-admin') || ''; } catch (e) {}

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function cargoNome(c) { return c.cargo === 'outros' && c.cargo_outro ? 'Outros: ' + c.cargo_outro : (CARGOS[c.cargo] || c.cargo); }
  function dataBR(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); }
  function nascBR(s) { var p = String(s).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function idade(s) { var n = new Date(s), h = new Date(); var a = h.getFullYear() - n.getFullYear(); if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--; return isNaN(a) ? '' : a; }

  function sair(msg) {
    token = ''; try { sessionStorage.removeItem('cord-admin'); } catch (e) {}
    $('painel').hidden = true; $('login').hidden = false;
    if (msg) { $('loginErro').textContent = msg; $('loginErro').hidden = false; }
  }

  function api(metodo, url) {
    return fetch(url, { method: metodo, headers: { Authorization: 'Bearer ' + token } }).then(function (r) {
      if (r.status === 401) { sair('Sessão expirada. Entre de novo.'); throw new Error('401'); }
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.erro || 'Erro'); return d; });
    });
  }

  function carregar() {
    $('lista').innerHTML = ''; $('lista').appendChild(el('div', 'a-empty', 'Carregando...'));
    api('GET', '/api/admin-candidaturas/').then(function (d) {
      dados = d.candidaturas || []; render();
    }).catch(function (e) {
      if (e.message !== '401') { $('lista').innerHTML = ''; $('lista').appendChild(el('div', 'a-empty', 'Erro ao carregar: ' + e.message)); }
    });
  }

  function render() {
    var q = $('busca').value.trim().toLowerCase(), f = $('filtro').value;
    var lista = dados.filter(function (c) {
      if (f && c.cargo !== f) return false;
      if (!q) return true;
      return [c.nome, c.discord, c.email, c.telefone, c.cargo_outro].join(' ').toLowerCase().indexOf(q) > -1;
    });
    $('contagem').textContent = lista.length + ' de ' + dados.length + ' candidatura(s)';
    var box = $('lista'); box.innerHTML = '';
    if (!lista.length) { box.appendChild(el('div', 'a-empty', dados.length ? 'Nenhum resultado.' : 'Ainda não há candidaturas.')); return; }

    lista.forEach(function (c) {
      var item = el('div', 'a-item');
      var head = el('button', 'a-head'); head.type = 'button';
      var n = el('div', 'n', c.nome); n.appendChild(el('small', '', 'Enviada em ' + dataBR(c.criado_em)));
      head.appendChild(n);
      head.appendChild(el('span', 'a-tag l', cargoNome(c)));
      head.appendChild(el('span', 'a-tag', c.disponibilidade));
      var body = el('div', 'a-body'); body.hidden = true;

      var dl = el('div', 'a-dl');
      [['Nome completo', c.nome], ['Nascimento', nascBR(c.nascimento) + ' (' + idade(c.nascimento) + ' anos)'], ['Discord', c.discord],
       ['E-mail', c.email], ['Telefone', c.telefone], ['Disponibilidade', c.disponibilidade]].forEach(function (p) {
        var d = el('div'); d.appendChild(el('small', '', p[0])); d.appendChild(document.createTextNode(p[1])); dl.appendChild(d);
      });
      body.appendChild(dl);
      (c.respostas || []).forEach(function (r) {
        var qa = el('div', 'a-qa'); qa.appendChild(el('small', '', r.pergunta)); qa.appendChild(el('div', '', r.resposta)); body.appendChild(qa);
      });
      var del = el('button', 'a-mini danger', 'Excluir candidatura'); del.type = 'button';
      del.onclick = function () {
        if (!confirm('Excluir a candidatura de ' + c.nome + '? Isso não pode ser desfeito.')) return;
        api('DELETE', '/api/admin-candidaturas/?id=' + c.id).then(function () {
          dados = dados.filter(function (x) { return x.id !== c.id; }); render();
        }).catch(function (e) { if (e.message !== '401') alert('Erro ao excluir: ' + e.message); });
      };
      body.appendChild(del);

      head.onclick = function () { body.hidden = !body.hidden; };
      item.appendChild(head); item.appendChild(body); box.appendChild(item);
    });
  }

  function csv() {
    var linhas = [['ID', 'Enviada em', 'Nome', 'Nascimento', 'Discord', 'E-mail', 'Telefone', 'Disponibilidade', 'Cargo', 'Respostas']];
    dados.forEach(function (c) {
      linhas.push([c.id, dataBR(c.criado_em), c.nome, nascBR(c.nascimento), c.discord, c.email, c.telefone, c.disponibilidade, cargoNome(c),
        (c.respostas || []).map(function (r) { return r.pergunta + ': ' + r.resposta; }).join(' | ')]);
    });
    var txt = '\ufeff' + linhas.map(function (l) { return l.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    a.download = 'candidaturas-cord.csv'; a.click();
  }

  function mostrarPainel() { $('login').hidden = true; $('painel').hidden = false; carregar(); }

  $('formLogin').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = $('entrar'); b.disabled = true; $('loginErro').hidden = true;
    fetch('/api/admin-login/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha: $('senha').value }) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.erro || 'Erro'); return d; }); })
      .then(function (d) { token = d.token; try { sessionStorage.setItem('cord-admin', token); } catch (e) {} $('senha').value = ''; mostrarPainel(); })
      .catch(function (err) { $('loginErro').textContent = err.message; $('loginErro').hidden = false; })
      .then(function () { b.disabled = false; });
  });
  $('busca').addEventListener('input', render);
  $('filtro').addEventListener('change', render);
  $('atualizar').onclick = carregar;
  $('exportar').onclick = csv;
  $('sair').onclick = function () { sair(); };

  if (token) mostrarPainel();
})();
