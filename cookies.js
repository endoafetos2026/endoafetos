/* =============================================================
   EndoAfetos: aviso de cookies da página inicial (10/12/2026)
   Os cookies de análise não são essenciais: sem escolha, nada do Google
   Analytics entra na página. Este script mostra o aviso (peça COOKIES,
   gravada pelo gerador da página) e só insere o gtag.js depois do
   "Aceitar". A escolha fica no localStorage deste navegador, com a chave
   abaixo e o valor "aceito" ou "recusado", e mais nada. O botão
   "Preferências de cookies" do rodapé abre o aviso de novo.
   Sem script, o aviso e o botão ficam escondidos e nada é carregado.
   Sem aceite, os cookies _ga de visitas antigas são apagados ao abrir a
   página. Enquanto o aviso está aberto, o fim da página ganha um espaço
   da altura dele, para o rodapé com os canais de emergência ficar à
   vista. A escolha feita em outra aba vale também nesta.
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
  // A escolha feita nesta visita, para quando o navegador não guarda nada (navegação privada, bloqueio).
  var escolhaNestaVisita = null;
  var raiz = document.documentElement;

  function lerEscolha() {
    try {
      var valor = window.localStorage.getItem(CHAVE);
      return valor === 'aceito' || valor === 'recusado' ? valor : null;
    } catch (e) {
      return null; // navegador sem armazenamento: o aviso aparece a cada visita
    }
  }

  function gravarEscolha(valor) {
    escolhaNestaVisita = valor;
    try { window.localStorage.setItem(CHAVE, valor); } catch (e) { /* vale só nesta visita */ }
  }

  function carregarAnalise() {
    window['ga-disable-' + ID] = false;
    if (carregado) {
      // Recusou e aceitou de novo sem recarregar: o gtag já está na página e volta a poder contar.
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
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
    apagarCookiesDoAnalytics();
  }

  // Apaga os cookies do Google Analytics (_ga e _ga_*), e só eles, neste domínio e nos de cima. Também roda ao abrir a
  // página sem aceite: quem visitou antes do aviso, quando o Analytics carregava sem pedir, não fica com eles.
  function apagarCookiesDoAnalytics() {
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

  // Enquanto o aviso está aberto, o fim da página ganha um espaço da altura dele: rolando até o fim, o rodapé (com os
  // canais de emergência) fica todo à vista, e não escondido atrás do aviso.
  function reservarEspaco() {
    if (!raiz || !raiz.style || !raiz.classList) { return; }
    var altura = aviso.hidden ? 0 : Math.ceil(aviso.offsetHeight || 0);
    if (altura > 0) {
      raiz.style.setProperty('--altura-aviso-cookies', altura + 'px');
      raiz.classList.add('com-aviso-cookies');
    } else {
      raiz.style.removeProperty('--altura-aviso-cookies');
      raiz.classList.remove('com-aviso-cookies');
    }
  }

  function mostrar() {
    aviso.hidden = false;
    reservarEspaco();
  }

  function esconder() {
    aviso.hidden = true;
    if (situacao) { situacao.hidden = true; situacao.textContent = ''; }
    reservarEspaco();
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
    var atual = lerEscolha() || escolhaNestaVisita;
    if (situacao && atual) {
      situacao.textContent = atual === 'aceito' ? 'Escolha atual: cookies de análise aceitos.' : 'Escolha atual: cookies de análise recusados.';
      situacao.hidden = false;
    }
    mostrar();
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

  // A escolha feita em outra aba vale também nesta, sem esperar recarregar.
  if (window.addEventListener) {
    window.addEventListener('storage', function (evento) {
      if (evento.key !== CHAVE || (evento.newValue !== 'aceito' && evento.newValue !== 'recusado')) { return; }
      escolhaNestaVisita = evento.newValue;
      if (evento.newValue === 'aceito') { carregarAnalise(); } else { desligarAnalise(); }
      abridor = null;
      esconder();
    });
  }
  // A altura do aviso muda com a largura da tela e com o tamanho da letra.
  if (typeof window.ResizeObserver === 'function') {
    new window.ResizeObserver(reservarEspaco).observe(aviso);
  } else if (window.addEventListener) {
    window.addEventListener('resize', reservarEspaco);
  }

  var escolha = lerEscolha();
  if (escolha === 'aceito') {
    carregarAnalise();
  } else {
    apagarCookiesDoAnalytics();
    if (escolha === null) { mostrar(); }
  }
}());
