/* =============================================================
   EndoAfetos: aviso de cookies da página inicial (10/12/2026)
   Os cookies de análise não são essenciais: sem escolha, nada do Google
   Analytics entra na página. Este script mostra o aviso (peça COOKIES,
   gravada pelo gerador da página) e só insere o gtag.js depois do
   "Aceitar". A escolha fica no localStorage deste navegador, com a chave
   abaixo e o valor "aceito" ou "recusado", e mais nada. O botão
   "Preferências de cookies" do rodapé abre o aviso de novo.
   Sem script, o aviso e o botão ficam escondidos e nada é carregado.
   ============================================================= */
(function () {
  'use strict';

  var CHAVE = 'endoafetos-cookies-analise';
  var aviso = document.getElementById('aviso-cookies');
  if (!aviso) { return; }
  var ID = aviso.getAttribute('data-ga') || '';
  if (!/^G-[A-Z0-9]+$/.test(ID)) { return; }

  var botoes = aviso.querySelectorAll('button[data-cookies]');
  var situacao = document.getElementById('cookies-situacao');
  var abridores = document.querySelectorAll('[data-cookies-abrir]');
  var carregado = false;
  var abridor = null;

  function lerEscolha() {
    try {
      var valor = window.localStorage.getItem(CHAVE);
      return valor === 'aceito' || valor === 'recusado' ? valor : null;
    } catch (e) {
      return null; // navegador sem armazenamento: o aviso aparece a cada visita
    }
  }

  function gravarEscolha(valor) {
    try { window.localStorage.setItem(CHAVE, valor); } catch (e) { /* vale só nesta visita */ }
  }

  function carregarAnalise() {
    window['ga-disable-' + ID] = false;
    if (carregado) { return; }
    carregado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Só a análise foi aceita: os sinais de anúncio ficam negados.
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', ID);
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(script);
  }

  // Quem aceitou e depois recusou: o Google Analytics para nesta página e os cookies dele (_ga e _ga_*) saem.
  function desligarAnalise() {
    window['ga-disable-' + ID] = true;
    if (window.gtag) { window.gtag('consent', 'update', { analytics_storage: 'denied' }); }
    var partes = window.location.hostname.split('.');
    var dominios = [''];
    for (var i = 0; i < partes.length - 1; i += 1) { dominios.push('.' + partes.slice(i).join('.')); }
    var lista = document.cookie ? document.cookie.split(';') : [];
    for (var j = 0; j < lista.length; j += 1) {
      var nome = lista[j].split('=')[0].replace(/^\s+|\s+$/g, '');
      if (nome !== '_ga' && nome.indexOf('_ga_') !== 0) { continue; }
      for (var k = 0; k < dominios.length; k += 1) {
        document.cookie = nome + '=; Max-Age=0; path=/' + (dominios[k] ? '; domain=' + dominios[k] : '');
      }
    }
  }

  function esconder() {
    aviso.hidden = true;
    if (situacao) { situacao.hidden = true; situacao.textContent = ''; }
  }

  function escolher(valor) {
    var focoNoAviso = aviso.contains(document.activeElement);
    gravarEscolha(valor);
    if (valor === 'aceito') { carregarAnalise(); } else { desligarAnalise(); }
    esconder();
    if (abridor) {
      abridor.focus();
      abridor = null;
    } else if (focoNoAviso) {
      // O aviso some: o foco vai para o primeiro link do topo, em vez de cair no começo do documento.
      var topo = document.querySelector('#topo a');
      if (topo) { topo.focus(); }
    }
  }

  function abrir(origem) {
    abridor = origem;
    var atual = lerEscolha() || (carregado ? 'aceito' : null);
    if (situacao && atual) {
      situacao.textContent = atual === 'aceito' ? 'Escolha atual: cookies de análise aceitos.' : 'Escolha atual: cookies de análise recusados.';
      situacao.hidden = false;
    }
    aviso.hidden = false;
    if (botoes.length > 0) { botoes[0].focus(); }
  }

  for (var b = 0; b < botoes.length; b += 1) {
    botoes[b].addEventListener('click', function () { escolher(this.getAttribute('data-cookies')); });
  }
  for (var a = 0; a < abridores.length; a += 1) {
    abridores[a].hidden = false;
    abridores[a].addEventListener('click', function () { abrir(this); });
  }
  // Aberto pelo rodapé, o Esc fecha sem mudar nada. Na primeira visita, o aviso espera uma escolha.
  aviso.addEventListener('keydown', function (evento) {
    if (evento.key !== 'Escape' || !abridor) { return; }
    var volta = abridor;
    abridor = null;
    esconder();
    volta.focus();
  });

  var escolha = lerEscolha();
  if (escolha === 'aceito') {
    carregarAnalise();
  } else if (escolha === null) {
    aviso.hidden = false;
  }
}());
