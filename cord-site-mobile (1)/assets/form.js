/* Seja Cord - formulário de candidatura */
(function () {
  var ROLES = {
    'publicitario': { nome: 'Publicitário', desc: 'Cuida de redes sociais, etc.' },
    'discord-builder': { nome: 'Discord Builder', desc: 'Cuida do servidor no Discord.' },
    'designer': { nome: 'Designer', desc: 'Faz artes e divulgação.' },
    'outros': { nome: 'Outros Cargos', desc: 'Não achou o seu? Conte qual.' }
  };

  var QUESTIONS = {
    'publicitario': [
      { id: 'redes', label: 'Quais redes sociais você já sabe usar e gerenciar?', type: 'text' },
      { id: 'exp', label: 'Já cuidou das redes de algum projeto? Conte como foi.', type: 'textarea' },
      { id: 'divulgar', label: 'Como você divulgaria a Cord para conseguir clientes?', type: 'textarea' },
      { id: 'link', label: 'Link de algum perfil ou trabalho seu (opcional)', type: 'text', optional: true }
    ],
    'discord-builder': [
      { id: 'tempo', label: 'Há quanto tempo você mexe com Discord e que cargos já teve em servidores?', type: 'textarea' },
      { id: 'config', label: 'Você sabe configurar canais, permissões, cargos e bots? Quais bots você usa?', type: 'textarea' },
      { id: 'servidor', label: 'Já montou um servidor do zero? Conte (ou mande o link).', type: 'textarea' },
      { id: 'prog', label: 'Seu nível de programação para bots', type: 'select', options: ['Não programo', 'Básico', 'Intermediário', 'Avançado'] }
    ],
    'designer': [
      { id: 'prog', label: 'Quais programas você usa? (Photoshop, Figma, Canva...)', type: 'text' },
      { id: 'tipo', label: 'Que tipo de arte você faz? (banners, logos, posts...)', type: 'text' },
      { id: 'port', label: 'Link do seu portfólio ou de trabalhos seus', type: 'text' },
      { id: 'orgulho', label: 'Conte sobre um design seu de que você se orgulha.', type: 'textarea' }
    ],
    'outros': [
      { id: 'porque', label: 'Como esse cargo ajudaria a Cord?', type: 'textarea' },
      { id: 'exp', label: 'Qual a sua experiência nessa área?', type: 'textarea' },
      { id: 'link', label: 'Link de algum trabalho seu (opcional)', type: 'text', optional: true }
    ]
  };
  var COMUM = { id: 'motivo', label: 'Por que você quer fazer parte da Cord?', type: 'textarea' };

  var $ = function (id) { return document.getElementById(id); };
  var cargo = '';
  var respostas = {}; // id do cargo + id da pergunta -> texto

  /* ---------- termos ---------- */
  var aceito = $('aceito'), btnTermos = $('btnTermos');
  aceito.addEventListener('change', function () { btnTermos.disabled = !aceito.checked; });
  btnTermos.addEventListener('click', function () {
    if (!aceito.checked) return;
    $('termos').hidden = true;
    $('form').hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('nome').focus({ preventScroll: true });
  });

  /* ---------- cargos ---------- */
  var rolesBox = $('roles');
  Object.keys(ROLES).forEach(function (k) {
    var l = document.createElement('label');
    l.className = 'f-opt';
    l.innerHTML = '<input type="radio" name="cargo" value="' + k + '"><span>' + ROLES[k].nome + '<small>' + ROLES[k].desc + '</small></span>';
    rolesBox.appendChild(l);
  });
  rolesBox.addEventListener('change', function (e) {
    if (e.target.name === 'cargo') definirCargo(e.target.value);
  });

  function definirCargo(k) {
    cargo = k;
    rolesBox.classList.remove('err');
    $('outroBox').hidden = k !== 'outros';
    montarPerguntas();
  }

  function montarPerguntas() {
    var box = $('perguntas');
    box.innerHTML = '';
    if (!cargo) { $('secPerguntas').hidden = true; return; }
    $('secPerguntas').hidden = false;
    $('perguntasTitulo').textContent = 'Perguntas para ' + ROLES[cargo].nome;
    QUESTIONS[cargo].concat([COMUM]).forEach(function (q) {
      var key = cargo + '.' + q.id;
      var f = document.createElement('div');
      f.className = 'f-field';
      f.dataset.key = key;
      var lab = document.createElement('label');
      lab.textContent = q.label;
      lab.htmlFor = 'q_' + q.id;
      var el;
      if (q.type === 'textarea') { el = document.createElement('textarea'); el.maxLength = 2000; }
      else if (q.type === 'select') {
        el = document.createElement('select');
        el.innerHTML = '<option value="">Escolha...</option>' + q.options.map(function (o) { return '<option>' + o + '</option>'; }).join('');
      } else { el = document.createElement('input'); el.type = 'text'; el.maxLength = 300; }
      el.id = 'q_' + q.id;
      el.value = respostas[key] || '';
      el.addEventListener('input', function () { respostas[key] = el.value; f.classList.remove('err'); });
      el.addEventListener('change', function () { respostas[key] = el.value; });
      f.appendChild(lab); f.appendChild(el);
      box.appendChild(f);
    });
  }

  function escolherCargo(k, outroNome) {
    var r = rolesBox.querySelector('input[value="' + k + '"]');
    if (!r) return;
    r.checked = true;
    definirCargo(k);
    if (k === 'outros' && outroNome) $('outro').value = outroNome;
    $('secPerguntas').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Cord IA ---------- */
  var aiToggle = $('aiToggle'), aiPanel = $('aiPanel'), chat = $('chat'), aiIn = $('aiIn'), aiSend = $('aiSend'), confirmBox = $('confirmBox');
  var hist = [];
  var pendente = null;
  var ocupado = false;

  function bolha(tipo, texto) {
    var d = document.createElement('div');
    d.className = 'f-bub ' + tipo;
    d.textContent = texto;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
  }

  aiToggle.addEventListener('click', function () {
    var abrir = aiPanel.hidden;
    aiPanel.hidden = !abrir;
    aiToggle.setAttribute('aria-expanded', String(abrir));
    if (abrir && !hist.length) {
      var oi = 'Oi! Eu sou a Cord IA e vou te ajudar a escolher seu cargo. Me conta: o que você gosta de fazer?';
      hist.push({ role: 'assistant', content: oi });
      bolha('ia', oi);
    }
    if (abrir) setTimeout(function () { aiIn.focus({ preventScroll: true }); }, 50);
  });

  function enviarIA() {
    var texto = aiIn.value.trim();
    if (!texto || ocupado) return;
    aiIn.value = '';
    confirmBox.innerHTML = '';
    pendente = null;
    bolha('eu', texto);
    hist.push({ role: 'user', content: texto });
    ocupado = true; aiSend.disabled = true;
    var dig = bolha('ia dig', 'Cord IA está pensando...');

    fetch('/api/ia-cargo/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: hist })
    }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.erro || 'erro'); return d; });
    }).then(function (d) {
      dig.remove();
      hist.push({ role: 'assistant', content: d.reply });
      bolha('ia', d.reply);
      if (d.sugestao && d.confirmado) {
        escolherCargo(d.sugestao, d.outro_nome);
        bolha('ia', 'Pronto! Marquei "' + ROLES[d.sugestao].nome + '" para você. Agora é só responder as perguntas logo abaixo.');
      } else if (d.sugestao) {
        pendente = d;
        var nome = ROLES[d.sugestao].nome + (d.sugestao === 'outros' && d.outro_nome ? ' (' + d.outro_nome + ')' : '');
        confirmBox.innerHTML = '<button type="button" class="sim"></button><button type="button" class="nao">Não, continuar conversando</button>';
        confirmBox.querySelector('.sim').textContent = 'Sim, escolher ' + nome;
        confirmBox.querySelector('.sim').onclick = function () {
          var p = pendente; confirmBox.innerHTML = '';
          hist.push({ role: 'user', content: 'Sim, pode escolher esse cargo.' });
          escolherCargo(p.sugestao, p.outro_nome);
          var msg = 'Pronto! Marquei "' + ROLES[p.sugestao].nome + '" para você. Agora é só responder as perguntas logo abaixo.';
          hist.push({ role: 'assistant', content: msg });
          bolha('ia', msg);
        };
        confirmBox.querySelector('.nao').onclick = function () {
          confirmBox.innerHTML = ''; pendente = null; aiIn.focus();
        };
      }
    }).catch(function () {
      dig.remove();
      hist.pop();
      bolha('ia', 'Não consegui responder agora. Você pode escolher o cargo manualmente aqui embaixo.');
    }).then(function () {
      ocupado = false; aiSend.disabled = false;
      chat.scrollTop = chat.scrollHeight;
    });
  }
  aiSend.addEventListener('click', enviarIA);
  aiIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); enviarIA(); } });

  /* ---------- envio ---------- */
  function marcar(el, msg) {
    var f = el.closest ? el.closest('.f-field') : null;
    if (f) f.classList.add('err');
    return { el: el, msg: msg };
  }

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var erroBox = $('erro');
    erroBox.hidden = true;
    document.querySelectorAll('.err').forEach(function (n) { n.classList.remove('err'); });
    var problemas = [];

    var nome = $('nome').value.trim(), nasc = $('nasc').value, disc = $('discord').value.trim(),
        email = $('email').value.trim(), tel = $('tel').value.trim();
    var dispEl = document.querySelector('input[name="disp"]:checked');

    if (nome.length < 3) problemas.push(marcar($('nome'), 'Informe seu nome completo.'));
    if (!nasc || nasc > new Date().toISOString().slice(0, 10)) problemas.push(marcar($('nasc'), 'Informe uma data de nascimento válida.'));
    if (disc.length < 2) problemas.push(marcar($('discord'), 'Informe seu Discord.'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problemas.push(marcar($('email'), 'Informe um e-mail válido.'));
    if (tel.replace(/\D/g, '').length < 10) problemas.push(marcar($('tel'), 'Informe um telefone com DDD.'));
    if (!dispEl) { $('disps').classList.add('err'); problemas.push({ el: $('disps'), msg: 'Escolha sua disponibilidade.' }); }
    if (!cargo) { rolesBox.classList.add('err'); problemas.push({ el: rolesBox, msg: 'Escolha um cargo.' }); }
    var outro = $('outro').value.trim();
    if (cargo === 'outros' && outro.length < 2) problemas.push(marcar($('outro'), 'Diga qual cargo você quer.'));

    var lista = [];
    if (cargo) {
      QUESTIONS[cargo].concat([COMUM]).forEach(function (q) {
        var key = cargo + '.' + q.id;
        var v = (respostas[key] || '').trim();
        if (!v && !q.optional) {
          var el = $('q_' + q.id);
          problemas.push(marcar(el, 'Responda: ' + q.label));
        }
        lista.push({ pergunta: q.label, resposta: v });
      });
    }

    if (problemas.length) {
      erroBox.textContent = problemas[0].msg + (problemas.length > 1 ? ' (e mais ' + (problemas.length - 1) + ' campo(s) pendente(s))' : '');
      erroBox.hidden = false;
      problemas[0].el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    var btn = $('enviar');
    btn.disabled = true; btn.textContent = 'Enviando...';
    fetch('/api/candidatura/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: nome, nascimento: nasc, discord: disc, email: email, telefone: tel,
        disponibilidade: dispEl.value, cargo: cargo, cargo_outro: outro,
        respostas: lista.filter(function (r) { return r.resposta; }),
        termos: true, site: $('site').value
      })
    }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.erro || 'Erro ao enviar.'); return d; });
    }).then(function () {
      $('form').hidden = true;
      $('obrigado').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function (err) {
      erroBox.textContent = err.message || 'Erro ao enviar. Tente novamente.';
      erroBox.hidden = false;
      erroBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      btn.disabled = false; btn.textContent = 'Enviar candidatura';
    });
  });
})();
