/* =============================================================
   EndoAfetos — Fund page: "Express interest" form (in English)
   Adapted from ../parcerias/formulario.js (which stays as it is). The form sends nothing through the website and
   stores nothing. It only composes the message and opens the email program or WhatsApp of the person writing,
   who checks it and sends it from there. The address and the number come from the form attributes (data-email
   and data-whatsapp), written by the page generator.
   Fields go into the message in page order, with the label in data-rotulo; empty fields are left out.
   Without script, the form opens email through the browser itself (action mailto) and the WhatsApp button stays
   hidden: this script shows it.
   ============================================================= */
(function () {
  'use strict';

  var form = document.getElementById('interesse-form');
  if (!form) { return; }

  var EMAIL = form.getAttribute('data-email') || '';
  var WHATSAPP = form.getAttribute('data-whatsapp') || '';
  // Above this, Chrome and Edge on Windows do not pass the mailto address to the email program (2048), and some
  // programs cut the body: the message is copied instead, to be pasted.
  var LIMITE_DO_MAILTO = 1800;
  var EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var erro = document.getElementById('interesse-erro');
  var situacao = document.getElementById('interesse-situacao');
  var canal = 'email';
  var marcado = null;

  // The script checks the fields; without it, the browser checks "required".
  form.noValidate = true;

  // The field with this name (namedItem, so that names like "name" never clash with a property of the collection).
  function campo(nome) {
    return form.elements.namedItem(nome);
  }

  function texto(campo) {
    return campo && typeof campo.value === 'string' ? campo.value.trim() : '';
  }

  // Each line of the message: [label, value], in page order, without the empty fields.
  function linhasDoFormulario() {
    var linhas = [];
    var itens = form.querySelectorAll('input[data-rotulo], select[data-rotulo]');
    for (var i = 0; i < itens.length; i++) {
      var valor = texto(itens[i]);
      if (valor) { linhas.push([itens[i].getAttribute('data-rotulo'), valor]); }
    }
    return linhas;
  }

  function montarMensagem() {
    var partes = ['Hello, EndoAfetos. I am interested in funding a program of care in Brazil.', ''];
    var linhas = linhasDoFormulario();
    for (var i = 0; i < linhas.length; i++) { partes.push(linhas[i][0] + ': ' + linhas[i][1]); }
    var mensagem = texto(campo('message'));
    if (mensagem) { partes.push('', mensagem); }
    partes.push('', '(Message composed on the Fund page of the EndoAfetos website.)');
    return partes.join('\n');
  }

  // The notices always stay on the page (empty when there is nothing to say), so screen readers announce changes.
  function mostrar(elemento, frase) {
    if (elemento) { elemento.textContent = frase; }
  }

  // Links the error notice to the field with the problem, and unlinks it from the previous one.
  function marcar(campo) {
    if (marcado) {
      marcado.removeAttribute('aria-invalid');
      marcado.removeAttribute('aria-describedby');
    }
    marcado = campo || null;
    if (marcado) {
      marcado.setAttribute('aria-invalid', 'true');
      marcado.setAttribute('aria-describedby', 'interesse-erro');
    }
  }

  // What is missing: the field and the sentence that explains it. Nothing missing: null.
  function oQueFalta() {
    var nome = campo('name');
    var pais = campo('country');
    var email = campo('email');
    var plano = campo('plan');
    if (!texto(nome)) { return { campo: nome, frase: 'Please write your name.' }; }
    if (!texto(pais)) { return { campo: pais, frase: 'Please write your country.' }; }
    if (!texto(email)) { return { campo: email, frase: 'Please write your email address.' }; }
    if (!EMAIL_VALIDO.test(texto(email))) { return { campo: email, frase: 'Please check your email address.' }; }
    if (!texto(plano)) { return { campo: plano, frase: 'Please choose a program or plan, or "Not sure yet".' }; }
    return null;
  }

  function abrir(endereco, novaAba) {
    if (!novaAba) { window.location.href = endereco; return; }
    var janela = window.open(endereco, '_blank');
    if (janela) { janela.opener = null; } else { window.location.href = endereco; }
  }

  function copiar(mensagem, seFalhar) {
    var area = window.navigator && window.navigator.clipboard;
    if (!area || typeof area.writeText !== 'function') { seFalhar(); return; }
    var promessa = area.writeText(mensagem);
    if (promessa && typeof promessa.then === 'function') { promessa.then(null, seFalhar); }
  }

  function enviarPorEmail(mensagem) {
    var quem = texto(campo('organization')) || texto(campo('name'));
    var assunto = 'Fund care in Brazil: interest' + (quem ? ' from ' + quem : '');
    var inicio = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(assunto) + '&body=';
    var endereco = inicio + encodeURIComponent(mensagem.replace(/\n/g, '\r\n'));
    if (endereco.length <= LIMITE_DO_MAILTO) {
      abrir(endereco, false);
      mostrar(situacao, 'The message opened in your email program. Check it and send it from there. If nothing opened, write to ' + EMAIL + '.');
      return;
    }
    var semCopia = function () {
      mostrar(situacao, 'The message is too long to go by email and could not be copied. Shorten it, send it by WhatsApp or write directly to ' + EMAIL + '.');
    };
    mostrar(situacao, 'The message is too long to go by email in full, so it was copied. Paste it into the email that opened, check it and send it.');
    copiar(mensagem, semCopia);
    abrir(inicio + encodeURIComponent('Paste here the message that the Fund page copied for you.'), false);
  }

  // The WhatsApp button only works with this script.
  var botaoDoWhatsapp = form.querySelector('button[data-canal="whatsapp"]');
  if (botaoDoWhatsapp) { botaoDoWhatsapp.hidden = false; }

  var botoes = form.querySelectorAll('button[data-canal]');
  for (var b = 0; b < botoes.length; b++) {
    botoes[b].addEventListener('click', function () { canal = this.getAttribute('data-canal'); });
  }

  form.addEventListener('submit', function (evento) {
    evento.preventDefault();
    // Browser without "submitter": the last button clicked counts; Enter in a field, without a click, means email.
    if (evento.submitter && evento.submitter.getAttribute('data-canal')) { canal = evento.submitter.getAttribute('data-canal'); }
    var escolhido = canal;
    canal = 'email';
    var falta = oQueFalta();
    if (falta) {
      mostrar(situacao, '');
      mostrar(erro, falta.frase);
      marcar(falta.campo);
      if (falta.campo && typeof falta.campo.focus === 'function') { falta.campo.focus(); }
      return;
    }
    mostrar(erro, '');
    marcar(null);
    var mensagem = montarMensagem();
    if (escolhido === 'whatsapp') {
      abrir('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(mensagem), true);
      mostrar(situacao, 'The message opened in WhatsApp, in a new tab. Check it and send it from there. If nothing opened, write to ' + EMAIL + '.');
    } else {
      enviarPorEmail(mensagem);
    }
  });

  // Plan buttons ("Express interest in Circle", "Express interest in Mothers", etc.) choose the option in the form.
  var atalhos = document.querySelectorAll('a[data-plano]');
  for (var a = 0; a < atalhos.length; a++) {
    atalhos[a].addEventListener('click', function () {
      var lista = campo('plan');
      if (lista) { lista.value = this.getAttribute('data-plano'); }
    });
  }
})();
