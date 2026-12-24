/* ==== CARA:INICIO ==== */
// Chave da cara da pagina: "atual" (a de hoje) ou "v1" (a cara nova, para conferencia). O padrao vem gravado no
// proprio <html> pelo gerador (ferramentas/gerar-paginas.mjs): sem atributo e a de hoje; data-cara="v1" e a nova. O
// endereco com ?cara=v1 ou ?cara=atual
// troca so nesta visita, e os links da propria pagina levam a escolha adiante. Nada e guardado no navegador.
(function () {
  "use strict";
  if (typeof document === "undefined" || !document.documentElement || typeof window === "undefined") return;
  var raiz = document.documentElement;
  var busca = "";
  try {
    busca = String((window.location && window.location.search) || "");
  } catch (erro) {
    busca = "";
  }
  var pedido = /(?:^\?|&)cara=(v1|atual)(?:&|$)/.exec(busca);
  if (!pedido || pedido[1] === (raiz.getAttribute("data-cara") || "atual")) return;
  var escolha = pedido[1];
  raiz.setAttribute("data-cara", escolha);
  // Leva a escolha para os links do proprio site (caminho relativo), na hora do toque: vale tambem para os links
  // que o script cria depois. Link de fora, de telefone, de e-mail ou da mesma pagina (#) fica como esta.
  document.addEventListener("click", function (evento) {
    var alvo = evento.target;
    while (alvo && alvo.nodeType === 1 && String(alvo.nodeName).toLowerCase() !== "a") alvo = alvo.parentNode;
    if (!alvo || alvo.nodeType !== 1 || !alvo.getAttribute) return;
    var destino = alvo.getAttribute("href");
    if (typeof destino !== "string" || destino === "" || destino.charAt(0) === "#") return;
    if (/^[a-z][a-z0-9+.-]*:/i.test(destino) || destino.indexOf("//") === 0 || /[?&]cara=/.test(destino)) return;
    var marca = destino.indexOf("#");
    var antes = marca === -1 ? destino : destino.slice(0, marca);
    var depois = marca === -1 ? "" : destino.slice(marca);
    alvo.setAttribute("href", antes + (antes.indexOf("?") === -1 ? "?" : "&") + "cara=" + escolha + depois);
  }, true);
})();
/* ==== CARA:FIM ==== */
/* ==== CENA:INICIO ==== */
// Cara nova da pagina (v1): ceu de cabine pela fase da conversa e pela hora do aparelho, borboleta com posturas,
// petalas e vento nas trocas de cena, e os controles "Luz baixa" e "Movimento". So liga com data-cara="v1" no <html>
// (ver CARA). Regra de base: a luz e a postura seguem a FASE da conversa e a HORA do aparelho, nunca um palpite sobre
// o humor da pessoa. Nada e guardado: as escolhas valem ate recarregar a pagina. A pagina avisa por avisarV1().
// As regras puras sao as de identidade-visual/fonte/cenas.mjs (prototipo de 24/11), testadas em _prova/v1.test.mjs.
var EndoAfetosV1 = (function () {
  "use strict";

  /* -- Regras puras: hora, saudacao, luz e cena -- */

  function horaValida(hora) {
    var h = Math.floor(Number(hora));
    if (!isFinite(h)) return 12;
    return ((h % 24) + 24) % 24;
  }
  // Periodo do dia pela hora local do aparelho (0 a 23): o tom de base do "meio do voo".
  function periodoDoDia(hora) {
    var h = horaValida(hora);
    if (h < 5) return "madrugada";
    if (h < 12) return "manha";
    if (h < 17) return "tarde";
    if (h < 19) return "entardecer";
    return "noite";
  }
  // Bom dia ate 11h59, boa tarde ate 17h59, boa noite depois.
  function saudacao(hora) {
    var h = horaValida(hora);
    if (h >= 5 && h < 12) return "Bom dia";
    if (h >= 12 && h < 18) return "Boa tarde";
    return "Boa noite";
  }
  // A escolha da pessoa vence; sem escolha, a luz baixa, a qualquer hora e com qualquer modo do aparelho (decisao do
  // Carlos de 26/11: "a estetica deve ser por defeito em escuro"). A pessoa troca no icone de luz.
  function luzEfetiva(escolha) {
    if (escolha === "clara" || escolha === "baixa") return escolha;
    return "baixa";
  }

  var CENAS = {
    embarque: { trecho: "inicio", fundo: "embarque", movimento: true },
    cruzeiro: { trecho: "meio", fundo: "cruzeiro", movimento: false },
    leitura: { trecho: "meio", fundo: "leitura", movimento: false },
    amanhecer: { trecho: "meio", fundo: "amanhecer", movimento: false },
    seguranca: { trecho: "meio", fundo: "seguranca", movimento: false },
    apoio: { trecho: "meio", fundo: "cruzeiro", movimento: false },
    cinto: { trecho: "meio", fundo: null, movimento: false },
    desembarque: { trecho: "fim", fundo: "desembarque", movimento: false },
    manutencao: { trecho: "meio", fundo: "manutencao", movimento: false }
  };
  var POR_ESTADO = {
    acolhimento: { cena: "embarque", postura: "acolhimento" },
    escuta: { cena: "cruzeiro", postura: "escuta" },
    informacao: { cena: "leitura", postura: "informacao" },
    orientacao: { cena: "amanhecer", postura: "orientacao" }
  };
  var POR_FASE = {
    carregando: { cena: "embarque", postura: "repouso" },
    aceite: { cena: "embarque", postura: "acolhimento" },
    encerrada: { cena: "desembarque", postura: "despedida" }
  };

  // Cena e postura a partir do que o servidor ja devolve (tipo, estado, linha_apoio) e do momento da pagina (fase).
  // Precedencia: seguranca, apoio, falha, limite, recusa e, por fim, o estado. memoria.houveSeguranca vale para a
  // visita inteira: depois dela, o fundo nao volta ao clima de chegada nem de despedida ate "Encerrar conversa".
  function cenaDe(chat, memoria) {
    var c = chat || {};
    var m = memoria || {};
    var escolha;
    if (c.tipo === "seguranca") escolha = { cena: "seguranca", postura: "seguranca" };
    else if (c.linha_apoio) escolha = { cena: "apoio", postura: "seguranca" };
    else if (c.tipo === "falha") escolha = { cena: "manutencao", postura: "repouso" };
    else if (c.tipo === "limite") escolha = { cena: "desembarque", postura: "acolhimento" };
    else if (c.tipo === "recusa") escolha = { cena: "cinto", postura: "seguranca" };
    else if (c.tipo && POR_ESTADO[c.estado]) escolha = POR_ESTADO[c.estado];
    else if (POR_FASE[c.fase]) escolha = POR_FASE[c.fase];
    else escolha = POR_FASE.carregando;
    var cena = escolha.cena;
    var dados = CENAS[cena];
    var houve = Boolean(m.houveSeguranca);
    var quieta = cena === "seguranca" || cena === "apoio" || houve;
    return {
      cena: cena,
      postura: escolha.postura,
      trecho: dados.trecho,
      fundo: houve && (cena === "embarque" || cena === "desembarque") ? "cruzeiro" : dados.fundo,
      fundoRespira: dados.movimento && !quieta,
      borboletaParada: cena === "seguranca" || cena === "apoio",
      petalas: !quieta && (cena === "amanhecer" || cena === "desembarque"),
      houveSeguranca: houve || cena === "seguranca"
    };
  }

  var puras = {
    periodoDoDia: periodoDoDia, saudacao: saudacao,
    luzEfetiva: luzEfetiva, cenaDe: cenaDe, CENAS: CENAS
  };
  var inerte = { ligada: false, avisar: function () {}, nome: function () {}, puras: puras };

  if (typeof document === "undefined" || typeof window === "undefined" || !document.documentElement ||
      document.documentElement.getAttribute("data-cara") !== "v1" || !document.body) {
    return inerte;
  }

  // Sem o controle "Movimento" na pagina (as paginas publicas da jornada, sem o cantinho), a cena nao liga: movimento
  // sem um botao para parar nao entra (WCAG 2.2.2; revisao de 28/11).
  if (typeof document.querySelector !== "function" || !document.querySelector(".v1-icone--movimento")) return inerte;

  /* -- Daqui para baixo, so com a cara nova ligada -- */

  var raiz = document.documentElement;
  // Rotulos que aparecem ao passar o ponteiro sobre os icones do cantinho (o leitor de tela le o aria-label e o
  // aria-pressed, que ja estao no HTML).
  var TEXTOS_V1 = {
    luz_ligada: "Luz baixa: ligada",
    luz_desligada: "Luz baixa: desligada",
    movimento_ligado: "Movimento: ligado",
    movimento_desligado: "Movimento: desligado",
    movimento_do_aparelho: "Movimento: desligado pelo aparelho. Toque para ligar"
  };
  var COR_DA_BARRA_BAIXA = "#17152a";
  var LIMITE_DE_PETALAS = 14;

  function consulta(texto) {
    try {
      return window.matchMedia ? window.matchMedia(texto) : null;
    } catch (erro) {
      return null;
    }
  }
  function confere(lista) {
    return Boolean(lista && lista.matches);
  }
  function aoMudar(lista, funcao) {
    if (!lista) return;
    if (lista.addEventListener) lista.addEventListener("change", funcao);
    else if (lista.addListener) lista.addListener(funcao);
  }
  function elemento(nome, classe, texto) {
    var el = document.createElement(nome);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }
  function horaAgora() {
    return new Date().getHours();
  }

  var sistemaReduz = consulta("(prefers-reduced-motion: reduce)");
  // houveSeguranca: a visita teve mensagem de seguranca. quieta: teve seguranca, linha de apoio ou risco marcado pela
  // pagina; o fundo nao respira e nao caem petalas. As duas so se apagam em "Encerrar conversa".
  var memoria = { houveSeguranca: false, quieta: false };
  var escolhaDaLuz = null;
  var movimentoEscolhido = !confere(sistemaReduz);
  var cenaAtual = null;

  // O ceu: a hora (tom de base), o brilho que respira so no embarque e dois veus de cena que se alternam.
  var ceu = elemento("div", "v1-ceu");
  ceu.setAttribute("aria-hidden", "true");
  var camadaHora = elemento("div", "v1-ceu__hora");
  var brilho = elemento("div", "v1-ceu__brilho");
  var veus = [elemento("div", "v1-ceu__veu"), elemento("div", "v1-ceu__veu")];
  var veuAtivo = 0;
  ceu.appendChild(camadaHora);
  ceu.appendChild(brilho);
  ceu.appendChild(veus[0]);
  ceu.appendChild(veus[1]);

  // Chuva de petalas no fundo da chegada (decisao do Carlos de 26/11: "petalas caindo levemente no fundo do landing,
  // deixando um rastro de leveza"). Fica no ceu, atras de tudo; o CSS so a mostra na tela de chegada (data-tela, que
  // a pagina avisa), com o fundo respirando e o movimento ligado: some quando a conversa abre, na seguranca, depois
  // de apoio ou risco na visita e com o movimento desligado ou reduzido.
  // Seis caminhos, cada um com uma petala e o seu rastro (outra, menor e mais clara, logo atras): 12 elementos,
  // criados uma vez, so com transform e opacity.
  var chuva = elemento("div", "v1-chuva");
  var CAMINHOS_DA_CHUVA = 6;
  function caminhoDaChuva(indice) {
    var esquerda = (6 + indice * (88 / (CAMINHOS_DA_CHUVA - 1)) + (Math.random() * 8 - 4)).toFixed(1) + "%";
    var duracao = (11 + Math.random() * 6).toFixed(1) + "s";
    var atraso = indice * 1.9 + Math.random() * 1.5;
    var balanco = Math.round(18 + Math.random() * 30) + "px";
    var giro = Math.round(140 + Math.random() * 200) + "deg";
    ["v1-chuva__petala", "v1-chuva__petala v1-chuva__petala--rastro"].forEach(function (classe, rastro) {
      var petala = elemento("span", classe);
      petala.style.left = esquerda;
      petala.style.animationDuration = duracao;
      petala.style.animationDelay = (atraso + rastro * 0.45).toFixed(2) + "s";
      petala.style.setProperty("--v1-balanco", balanco);
      petala.style.setProperty("--v1-giro", giro);
      chuva.appendChild(petala);
    });
  }
  for (var caminho = 0; caminho < CAMINHOS_DA_CHUVA; caminho += 1) caminhoDaChuva(caminho);
  ceu.appendChild(chuva);
  document.body.insertBefore(ceu, document.body.firstChild);

  var petalasCaixa = elemento("div", "v1-petalas");
  petalasCaixa.setAttribute("aria-hidden", "true");
  document.body.appendChild(petalasCaixa);

  // O cantinho do topo (HTML gravado pelo gerador): a saudacao pela hora, sol ou lua (Luz baixa) e o movimento. Fica
  // escondido ate aqui: sem script, nao aparece botao que nao faz nada. O acesso da equipe saiu daqui em 27/11
  // (pedido do Carlos): ele aparece so em Minha conta, para as contas de admin.
  function achar(seletor, nome) {
    return document.querySelector(seletor) || elemento(nome);
  }
  var saudacaoNaTela = achar(".v1-cantinho__saudacao", "span");
  var botaoLuz = achar(".v1-icone--luz", "button");
  var botaoMovimento = achar(".v1-icone--movimento", "button");
  raiz.setAttribute("data-v1", "ligada");

  var bf = document.querySelector(".v1-bf");
  var poleiro = document.querySelector(".v1-poleiro");
  var meta = document.querySelector('meta[name="theme-color"]');
  var corDaBarra = meta ? meta.getAttribute("content") : null;

  // A borboleta e de tocar (28/11, pedido do Carlos: "a borboleta interativa"): com o script, o poleiro vira botao; sem
  // ele, continua enfeite. O rotulo vem da pagina (data-rotulo, gravado pelo gerador com o nome falado da assistente).
  // O toque, o Enter ou o espaco fazem um salto curto com as asas batendo; com o movimento desligado, nada se mexe.
  function tocarNaBorboleta() {
    gesto("v1-bf--salta", 720);
    gesto("v1-bf--bate", 720);
  }
  if (poleiro && typeof poleiro.getAttribute === "function" && poleiro.getAttribute("data-rotulo") && typeof poleiro.addEventListener === "function") {
    poleiro.setAttribute("role", "button");
    poleiro.setAttribute("tabindex", "0");
    poleiro.setAttribute("aria-label", poleiro.getAttribute("data-rotulo"));
    poleiro.removeAttribute("aria-hidden");
    poleiro.addEventListener("click", tocarNaBorboleta);
    poleiro.addEventListener("keydown", function (evento) {
      if (evento.key === "Enter" || evento.key === " " || evento.key === "Spacebar") {
        evento.preventDefault();
        tocarNaBorboleta();
      }
    });
  }

  // O nome da pessoa na saudacao (28/11, "o nome da usuaria deve aparecer na saudacao"): a pagina da conta o passa por
  // EndoAfetosV1.nome(), com o que o servidor devolveu. Vai so como texto, nunca como HTML, e nada e guardado.
  var nomeDaPessoa = "";
  function definirNome(texto) {
    nomeDaPessoa = typeof texto === "string" ? texto.replace(/\s+/g, " ").trim().slice(0, 40) : "";
    aplicarHora();
  }

  /* -- Luz e hora -- */

  function aplicarHora() {
    var hora = horaAgora();
    camadaHora.setAttribute("data-tom", periodoDoDia(hora));
    var cumprimento = nomeDaPessoa ? saudacao(hora) + ", " + nomeDaPessoa : saudacao(hora);
    saudacaoNaTela.textContent = cumprimento;
    // O cartao da chegada (painel): a saudacao grande, com exclamacao.
    var cartoes = typeof document.querySelectorAll === "function" ? document.querySelectorAll(".v1-saudacao") : [];
    for (var i = 0; i < cartoes.length; i += 1) cartoes[i].textContent = cumprimento + "!";
    var luz = luzEfetiva(escolhaDaLuz);
    raiz.setAttribute("data-luz", luz);
    botaoLuz.setAttribute("aria-pressed", luz === "baixa" ? "true" : "false");
    botaoLuz.setAttribute("title", luz === "baixa" ? TEXTOS_V1.luz_ligada : TEXTOS_V1.luz_desligada);
    if (meta && corDaBarra) meta.setAttribute("content", luz === "baixa" ? COR_DA_BARRA_BAIXA : corDaBarra);
  }
  botaoLuz.addEventListener("click", function () {
    escolhaDaLuz = raiz.getAttribute("data-luz") === "baixa" ? "clara" : "baixa";
    aplicarHora();
  });
  // A hora muda devagar: confere a cada 5 minutos (sem guardar nada).
  setInterval(aplicarHora, 300000);

  /* -- Movimento -- */

  // 09/12 (Carlos: "libere o botão"): o movimento reduzido do aparelho decide só o começo (parado). O botão continua
  // valendo: quem pede o movimento vê a borboleta voar mesmo com o aparelho pedindo menos movimento, porque foi escolha
  // dela. O estilo acompanha: a regra do aparelho só para o que não tem data-movimento="ligado".
  function podeMexer() {
    return movimentoEscolhido && !document.hidden &&
      cenaAtual !== "seguranca" && cenaAtual !== "apoio";
  }
  function aplicarMovimento() {
    var ligado = movimentoEscolhido;
    raiz.setAttribute("data-movimento", ligado ? "ligado" : "desligado");
    botaoMovimento.setAttribute("aria-pressed", ligado ? "true" : "false");
    botaoMovimento.removeAttribute("aria-disabled");
    // Desligado pelo aparelho, o título diz por que está parado e que dá para ligar.
    botaoMovimento.setAttribute("title", ligado ? TEXTOS_V1.movimento_ligado
      : confere(sistemaReduz) ? TEXTOS_V1.movimento_do_aparelho : TEXTOS_V1.movimento_desligado);
    if (!ligado) pararGestos();
  }
  botaoMovimento.addEventListener("click", function () {
    movimentoEscolhido = !(raiz.getAttribute("data-movimento") === "ligado");
    aplicarMovimento();
  });
  aoMudar(sistemaReduz, function () {
    movimentoEscolhido = !confere(sistemaReduz);
    aplicarMovimento();
  });

  /* -- Borboleta: postura e gestos curtos -- */

  var GESTOS = ["v1-bf--respira", "v1-bf--pisca", "v1-bf--inclina", "v1-bf--chega", "v1-bf--parte", "v1-bf--bate", "v1-bf--salta"];
  var relogios = {};
  var relogioOcioso = null;
  function gesto(classe, duracao) {
    if (!bf || !podeMexer()) return;
    clearTimeout(relogios[classe]);
    bf.classList.add(classe);
    relogios[classe] = setTimeout(function () { bf.classList.remove(classe); }, duracao);
  }
  function pararGestos() {
    if (bf) GESTOS.forEach(function (classe) { clearTimeout(relogios[classe]); bf.classList.remove(classe); });
    if (poleiro) poleiro.classList.remove("v1-poleiro--voo");
    esvaziarPetalas();
  }
  function postura(nome) {
    if (bf) bf.setAttribute("data-postura", nome);
  }
  // Em repouso, de 4 a 8 segundos, um piscar ou uma respiracao: um gesto por vez, nunca na seguranca.
  function cicloOcioso() {
    clearTimeout(relogioOcioso);
    relogioOcioso = setTimeout(function () {
      if (podeMexer()) {
        if (Math.random() < 0.55) gesto("v1-bf--pisca", 200);
        else gesto("v1-bf--respira", 3700);
      }
      cicloOcioso();
    }, 4000 + Math.floor(Math.random() * 4000));
  }
  function chegar() {
    if (!podeMexer() || !poleiro) return;
    poleiro.classList.add("v1-poleiro--voo");
    gesto("v1-bf--chega", 3000);
    gesto("v1-bf--bate", 2600);
    setTimeout(function () { poleiro.classList.remove("v1-poleiro--voo"); }, 3000);
  }
  function partir() {
    if (!podeMexer() || !poleiro) return;
    poleiro.classList.add("v1-poleiro--voo");
    gesto("v1-bf--parte", 2400);
    gesto("v1-bf--bate", 2400);
    setTimeout(function () { poleiro.classList.remove("v1-poleiro--voo"); }, 2400);
  }
  // Inclina enquanto a pessoa digita: reage ao ato de digitar, nunca ao que foi escrito.
  document.addEventListener("input", function (evento) {
    var alvo = evento.target;
    if (alvo && (alvo.nodeName === "TEXTAREA" || alvo.nodeName === "INPUT")) gesto("v1-bf--inclina", 1500);
  }, true);

  /* -- Petalas e vento: no maximo 14 elementos, menos de 5 segundos, nunca na seguranca nem sem movimento -- */

  var relogioPetalas = null;
  function esvaziarPetalas() {
    clearTimeout(relogioPetalas);
    while (petalasCaixa.firstChild) petalasCaixa.removeChild(petalasCaixa.firstChild);
    raiz.removeAttribute("data-vento");
  }
  function petalas(quantas) {
    esvaziarPetalas();
    if (!podeMexer()) return;
    // A caixa das petalas acompanha a rolagem: cai na parte da pagina que esta na tela.
    petalasCaixa.style.top = Math.max(0, Math.round(window.pageYOffset || 0)) + "px";
    var total = Math.min(LIMITE_DE_PETALAS, quantas);
    for (var i = 0; i < total; i += 1) {
      var folha = i >= total - 2;
      var peca = elemento("span", folha ? "v1-folha" : "v1-petala");
      peca.style.left = (4 + Math.random() * 90).toFixed(1) + "%";
      peca.style.animationDelay = (Math.random() * 0.9).toFixed(2) + "s";
      peca.style.animationDuration = (2.8 + Math.random() * 1.2).toFixed(2) + "s";
      peca.style.setProperty("--v1-giro", Math.round(120 + Math.random() * 300) + "deg");
      peca.style.setProperty("--v1-desvio", Math.round(-60 + Math.random() * 120) + "px");
      petalasCaixa.appendChild(peca);
    }
    raiz.setAttribute("data-vento", "sim");
    relogioPetalas = setTimeout(esvaziarPetalas, 4900);
  }

  /* -- Cena -- */

  function trocarVeu(tom) {
    if (veus[veuAtivo].getAttribute("data-tom") === tom) return;
    var proximo = 1 - veuAtivo;
    veus[proximo].setAttribute("data-tom", tom);
    veus[proximo].classList.add("v1-ativa");
    veus[veuAtivo].classList.remove("v1-ativa");
    veuAtivo = proximo;
  }
  var relogioDaVolta = null;
  function aplicarCena(resultado) {
    clearTimeout(relogioDaVolta);
    var mudou = resultado.cena !== cenaAtual;
    cenaAtual = resultado.cena;
    memoria.houveSeguranca = resultado.houveSeguranca;
    // Uma linha de apoio deixa a visita quieta, como a pagina faz com o risco: o fundo nao volta a respirar e nao
    // caem mais petalas ate "Encerrar conversa" (a regra pura cenaDe fica igual a do prototipo).
    if (resultado.cena === "apoio") memoria.quieta = true;
    // A visita teve seguranca, linha de apoio ou risco marcado pela pagina: o quadro de canais da conversa fica a
    // vista ate "Encerrar conversa" (o CSS le data-risco; 26/11, rodape institucional).
    raiz.setAttribute("data-risco", memoria.quieta || memoria.houveSeguranca ? "sim" : "nao");
    raiz.setAttribute("data-cena", resultado.cena);
    raiz.setAttribute("data-respira", resultado.fundoRespira && !memoria.quieta ? "sim" : "nao");
    raiz.setAttribute("data-trecho", resultado.trecho);
    if (resultado.fundo) trocarVeu(resultado.fundo);
    postura(resultado.postura);
    if (resultado.borboletaParada) pararGestos();
    else if (mudou && resultado.petalas && !memoria.quieta) petalas(10);
  }

  // A pagina pode avisar varias vezes no mesmo instante (o estado e depois a resposta): vale uma troca por vez, a do
  // aviso mais forte (encerrar, depois resposta, depois estado), aplicada so depois que a resposta esta na tela.
  var FORCA = { estado: 1, chat: 2, apoio: 2, encerrar: 3 };
  var pendente = null;
  function avisar(evento, dados) {
    // Qual tela esta na frente: a chuva de petalas do fundo so vale na chegada (o CSS le data-tela). Vale na hora.
    if (evento === "tela") {
      raiz.setAttribute("data-tela", dados === "conversa" ? "conversa" : "chegada");
      return;
    }
    // A pagina marcou a visita como de risco: o fundo se aquieta na hora, sem trocar a postura nem a cena.
    if (evento === "risco") {
      memoria.quieta = true;
      raiz.setAttribute("data-risco", "sim");
      raiz.setAttribute("data-respira", "nao");
      esvaziarPetalas();
      return;
    }
    if (!FORCA[evento]) return;
    if (pendente && FORCA[pendente.evento] > FORCA[evento]) return;
    var vazio = pendente === null;
    pendente = { evento: evento, dados: dados };
    if (vazio) setTimeout(aplicarPendente, 0);
  }
  function aplicarPendente() {
    var aviso = pendente;
    pendente = null;
    if (!aviso) return;
    if (aviso.evento === "encerrar") {
      memoria.houveSeguranca = false;
      memoria.quieta = false;
      aplicarCena(cenaDe({ fase: "encerrada" }, memoria));
      petalas(12);
      partir();
      relogioDaVolta = setTimeout(function () {
        aplicarCena(cenaDe({ fase: "aceite" }, memoria));
        chegar();
      }, 3200);
      return;
    }
    if (aviso.evento === "estado") {
      aplicarCena(cenaDe({ tipo: "estado", estado: aviso.dados }, memoria));
      return;
    }
    if (aviso.evento === "apoio") {
      aplicarCena(cenaDe({ tipo: "resposta", linha_apoio: aviso.dados || true }, memoria));
      return;
    }
    var chat = aviso.dados || {};
    aplicarCena(cenaDe({ tipo: chat.tipo, estado: chat.estado, linha_apoio: chat.linha_apoio }, memoria));
  }

  aplicarHora();
  aplicarMovimento();
  raiz.setAttribute("data-tela", "chegada");
  aplicarCena(cenaDe({ fase: "aceite" }, memoria));
  // Na chegada, a chuva leve do fundo faz o papel das petalas: sem a rajada por cima do conteudo.
  chegar();
  cicloOcioso();

  return { ligada: true, avisar: avisar, nome: definirNome, puras: puras };
})();
/* ==== CENA:FIM ==== */
/* Peças comuns das páginas de planos, inscrição, pagamento e conta (24/11/2026).
   Nada aqui é segredo: CONFIG.api é o endereço público do Worker e CONFIG.turnstile_sitekey é a chave pública do
   Turnstile. Os dois ficam preenchidos no repositório, com os valores publicados. Com CONFIG.api vazio, as páginas
   mostram o estado "em breve" e não fazem pedido nenhum.
   Todo texto vindo do servidor entra por textContent, nunca como marcação. */
(function (raiz) {
  "use strict";

  var CONFIG = {
    api: "https://endoafetos-api.endoafetos.workers.dev",
    turnstile_sitekey: "0x4AAAAAAGI2ABZoxe7E4K2n",
    espera_ms: 15000,
    // Prazo para o Turnstile entregar a ficha; sem ela, a página avisa e o botão volta, nunca fica parada.
    espera_turnstile_ms: 30000,
    // Passado este tempo sem a ficha, a página diz que a verificação está demorando, para não parecer parada.
    aviso_turnstile_ms: 8000,
    // Planos e preços para mostrar (os que valem são os do servidor, src/planos.mjs). O anual vale 10 mensalidades.
    // 01/12 (Carlos): nos pagos, as perguntas da semana ficam todas liberadas desde a sexta às 00h01, quando renovam
    // (70 no Essencial, 105 no Completo). O gratuito tem 3 perguntas por semana, na mesma renovação.
    // 23/12 (Carlos): o diário é dos três planos, e os relatórios novos por mês são 1 no gratuito, 3 no Essencial e 6 no
    // Completo, no máximo 1, 1 e 2 por semana (segunda a domingo). O que vale em cada conta é o que a API diz.
    planos: {
      essencial: { nome: "Essencial", mensal: 1490, anual: 14900, limite_semanal: 70, diario: true, relatorios: 3, relatorios_por_semana: 1 },
      completo: { nome: "Completo", mensal: 2490, anual: 24900, limite_semanal: 105, diario: true, relatorios: 6, relatorios_por_semana: 2 }
    },
    gratuito: { nome: "Gratuito", limite_semanal: 3, diario: true, relatorios: 1, relatorios_por_semana: 1 }
  };

  // Frases dos códigos de erro das rotas de conta e pagamento. O Worker não manda frase para esses códigos.
  var ERROS = {
    inscricao_desligada: "As inscrições abrem em breve.",
    pagamento_desligado: "O pagamento on-line abre em breve. Sua inscrição fica guardada, e avisaremos por e-mail.",
    credenciais_invalidas: "E-mail ou senha não conferem.",
    assinatura_inativa: "Não encontramos uma assinatura ativa nesta conta. Se você acabou de pagar, aguarde a liberação por e-mail.",
    estado_invalido: "Esta inscrição não pode receber pagamento agora. Fale com a equipe.",
    reembolso_indisponivel: "Não encontramos pagamento para reembolsar com estes dados.",
    reembolso_fora_do_prazo: "O prazo de 7 dias para pedir o reembolso já terminou. Em caso de dúvida, fale com a equipe pelo e-mail endoafetos@endoafetos.com.br.",
    turnstile_invalido: "Não foi possível confirmar a verificação de segurança. Tente de novo.",
    muitas_requisicoes: "Muitas tentativas em pouco tempo: aguarde alguns minutos.",
    dados_invalidos: "Confira os campos e tente de novo.",
    nao_encontrado: "Não encontramos uma inscrição com este protocolo e este e-mail.",
    token_invalido: "Seu acesso terminou. Entre de novo para continuar.",
    senha_fraca: "A senha precisa ter pelo menos 10 caracteres, sem espaço no começo nem no fim.",
    link_vencido: "O link venceu ou já foi usado. Peça um link novo: ele chega no seu e-mail em alguns minutos.",
    // Diário e relatórios do painel (27/11; "bitácora" até 01/12). Os códigos de erro ficaram com o nome de antes.
    // 23/12: o limite muda com o plano; a tela do relatório diz o número da conta.
    limite_de_relatorios: "Você já usou o limite de relatórios deste mês. A contagem recomeça no dia 1º do mês que vem.",
    periodo_repetido: "Já existe um relatório deste mesmo período nesta semana, e ele está na lista. Abrir ou gerar os PDFs dele de novo não conta.",
    sem_registros: "Não há registros do diário neste período. Escolha outro período ou registre alguns dias antes.",
    bitacora_indisponivel: "O diário não está disponível nesta conta agora.",
    // Pagamento dentro da conta (02/12/2026): Pix e cartão sem sair do site.
    tentativas_esgotadas: "Muitas tentativas com cartão. Use o Pix ou tente amanhã.",
    troca_de_plano: "Você já tem outro plano valendo. A troca de plano ainda não está disponível.",
    cobranca_invalida: "Este pagamento não vale mais. Comece de novo.",
    meio_indisponivel: "Este meio não está disponível agora. Use o Pix.",
    conta_preexistente: "Esta conta não pode receber o plano por aqui. Fale com a equipe.",
    pagamento_em_andamento: "Já há um pagamento seu em andamento ou recém-recebido. Aguarde a confirmação por e-mail ou confira o seu plano no painel.",
    // 02/12: o cartão do site pausado pelo disjuntor (recusas demais na hora). A equipe vê o aviso no painel.
    cartao_pausado: "O pagamento com cartão está pausado por alguns minutos, por segurança. Use o Pix ou volte mais tarde.",
    // 02/12: a assinatura mensal que renova sozinha (DESENHO-PAGAMENTO-NO-SITE.md, seção 11).
    assinatura_ativa: "Você já tem uma assinatura mensal. Veja a situação dela em Minha conta.",
    assinatura_desligada: "A assinatura que renova sozinha abre em breve.",
    periodo_em_curso: "Você já tem um período pago. A renovação automática pode ser ligada nos últimos 5 dias dele.",
    preco_mudou: "O preço mudou. Confira antes de continuar.",
    cartao_recusado: "Este cartão não foi aceito. Confira os dados ou use outro.",
    indisponivel: "O serviço está indisponível agora. Tente de novo daqui a pouco.",
    rede: "Não foi possível falar com o servidor. Confira a internet e tente de novo."
  };
  // Dita no lugar do "Enviando" quando a verificação de segurança passa do tempo de aviso.
  var DEMORA_NA_VERIFICACAO = "A verificação de segurança está demorando. Aguarde mais um pouco.";

  function frase(codigo) {
    return Object.prototype.hasOwnProperty.call(ERROS, codigo) ? ERROS[codigo] : ERROS.indisponivel;
  }

  function apiLigada() {
    return /^https:\/\/[a-z0-9.-]+$/.test(CONFIG.api);
  }

  // Pedido à API: devolve {ok, status, json} e nunca lança. Sem API configurada, {ok: false, erro: "desligada"}.
  // `prazo` (opcional, em ms): a espera desta resposta, no lugar de CONFIG.espera_ms (o envio do cartão espera mais).
  function pedir(metodo, caminho, corpo, token, prazo) {
    if (!apiLigada()) return Promise.resolve({ ok: false, status: 0, json: { erro: "desligada" } });
    var cabecalhos = {};
    if (corpo !== undefined) cabecalhos["Content-Type"] = "application/json";
    if (token) cabecalhos.Authorization = "Bearer " + token;
    var espera = typeof prazo === "number" && isFinite(prazo) && prazo > 0 ? prazo : CONFIG.espera_ms;
    var controle = typeof AbortController === "function" ? new AbortController() : null;
    var relogio = controle ? setTimeout(function () { controle.abort(); }, espera) : null;
    return fetch(CONFIG.api + caminho, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: controle ? controle.signal : undefined,
      credentials: "omit",
      cache: "no-store"
    }).then(function (resposta) {
      return resposta.text().then(function (texto) {
        var json = null;
        try { json = JSON.parse(texto); } catch (e) { json = null; }
        return { ok: resposta.ok && Boolean(json) && json.ok === true, status: resposta.status, json: json || {} };
      });
    }).then(null, function () {
      // Sem resposta, ou com o cabeçalho e sem o corpo (a conexão caiu ou o prazo venceu no meio).
      return { ok: false, status: 0, json: { erro: "rede" } };
    }).then(function (resultado) {
      if (relogio) clearTimeout(relogio);
      return resultado;
    });
  }

  // Saúde do servidor com o motivo da falha: "rede" (sem internet ou sem resposta), "desligada" (página sem servidor)
  // ou "indisponivel". Com o motivo, a página não diz "em breve" quando o problema é a internet.
  function consultarSaude() {
    return pedir("GET", "/api/saude").then(function (r) {
      if (r.ok) return { saude: r.json, erro: null };
      return { saude: null, erro: r.json.erro === "rede" || r.json.erro === "desligada" ? r.json.erro : "indisponivel" };
    });
  }
  function saude() {
    return consultarSaude().then(function (r) { return r.saude; });
  }

  function dinheiro(centavos) {
    if (typeof centavos !== "number" || !isFinite(centavos)) return "";
    var reais = Math.floor(centavos / 100);
    var resto = String(Math.abs(centavos % 100));
    return "R$ " + String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + (resto.length < 2 ? "0" + resto : resto);
  }

  function data(iso) {
    // Data sem hora (AAAA-MM-DD, como pago_em): já é o dia na Bahia; a conversão de fuso mostraria o dia anterior.
    var soData = typeof iso === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
    if (soData) return soData[3] + "/" + soData[2] + "/" + soData[1];
    var ms = Date.parse(iso);
    if (!isFinite(ms)) return "";
    var d = new Date(ms - 3 * 60 * 60 * 1000);
    var dois = function (n) { return n < 10 ? "0" + n : String(n); };
    return dois(d.getUTCDate()) + "/" + dois(d.getUTCMonth() + 1) + "/" + d.getUTCFullYear();
  }

  // Contador das perguntas escritas (27/11), o mesmo no painel e em Minha conta. A semana vai da sexta às 00h01 até a
  // quinta. Desde 01/12, em todos os planos o limite é o da semana inteira, liberado desde o começo dela. O ramo de
  // uso.acumula é do servidor de 27/11 a 01/12 (a cada dia entravam mais uso.por_dia), enquanto a página nova e o
  // servidor novo não estão os dois no ar. `restantes` (opcional) é o da última resposta da conversa; sem ele, vale o de `uso`.
  function textoDoUso(uso, restantes) {
    var resto = typeof restantes === "number" ? restantes
      : uso && typeof uso.restantes === "number" ? uso.restantes
        : uso && typeof uso.limite === "number" && typeof uso.usadas === "number" ? Math.max(0, uso.limite - uso.usadas) : null;
    if (typeof resto !== "number" || !isFinite(resto)) return "";
    var dia = uso && uso.renova_em ? data(uso.renova_em).slice(0, 5) : "";
    var renovacao = "na sexta-feira" + (dia ? ", " + dia : "") + ", às 00h01";
    if (uso && uso.acumula === true) {
      var frases = [resto === 1 ? "Resta 1 pergunta escrita." : "Restam " + resto + " perguntas escritas."];
      var naQuinta = !uso.proxima_liberacao_em || !uso.renova_em || Date.parse(uso.proxima_liberacao_em) === Date.parse(uso.renova_em);
      if (!naQuinta && typeof uso.por_dia === "number") frases.push("Amanhã, às 00h01, entram mais " + uso.por_dia + ".");
      frases.push("A semana renova " + renovacao + ".");
      return frases.join(" ");
    }
    var total = uso && typeof uso.limite === "number" ? " de " + uso.limite : "";
    // Resposta do servidor de antes (janela do dia), enquanto a página nova e o servidor novo não estão os dois no ar.
    if (uso && uso.janela === "dia") return (resto === 1 ? "Resta 1" : "Restam " + resto) + total + " hoje.";
    return (resto === 1 ? "Resta 1" : "Restam " + resto) + total + " nesta semana. Elas renovam " + renovacao + ".";
  }

  function no(etiqueta, classe, texto) {
    var elemento = document.createElement(etiqueta);
    if (classe) elemento.className = classe;
    if (texto !== undefined && texto !== null) elemento.textContent = texto;
    return elemento;
  }

  function anunciar(status, texto, tipo) {
    status.textContent = texto || "";
    status.className = "status" + (tipo ? " aviso aviso--" + tipo : "");
  }

  // Turnstile: carrega o widget só quando a página precisa, numa caixa da própria página.
  var promessaDoTurnstile = null;
  var scriptDoTurnstile = null;
  // O script que não chegou sai da página, e a tentativa seguinte começa do zero.
  function desistirDoScript() {
    promessaDoTurnstile = null;
    if (scriptDoTurnstile && scriptDoTurnstile.parentNode) scriptDoTurnstile.parentNode.removeChild(scriptDoTurnstile);
    scriptDoTurnstile = null;
  }
  function carregarTurnstile() {
    if (!CONFIG.turnstile_sitekey) return Promise.reject(new Error("turnstile"));
    if (raiz.turnstile) return Promise.resolve(raiz.turnstile);
    if (promessaDoTurnstile) return promessaDoTurnstile;
    promessaDoTurnstile = new Promise(function (resolver, recusar) {
      var script = document.createElement("script");
      scriptDoTurnstile = script;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = function () {
        if (raiz.turnstile) return resolver(raiz.turnstile);
        desistirDoScript();
        recusar(new Error("turnstile"));
      };
      script.onerror = function () { desistirDoScript(); recusar(new Error("turnstile")); };
      document.head.appendChild(script);
    });
    return promessaDoTurnstile;
  }
  // Uma ficha nova a cada envio (ela só vale uma vez). Correção de 24/11 (conferência do Carlos): apagar a caixa à mão
  // deixava o widget anterior vivo dentro do Turnstile ("Cannot find Widget", erro 600010) e a ficha nova nunca
  // chegava, com a página parada. Agora o widget anterior sai pelo próprio turnstile.remove, e a espera tem prazo.
  // O prazo conta desde o pedido: cobre também o script que não chega. Com `status` (o parágrafo de estado do
  // formulário), a página avisa quando a verificação passa do tempo de aviso, em vez de parecer parada.
  var widgetsPorCaixa = typeof WeakMap === "function" ? new WeakMap() : null;
  function fichaDoTurnstile(caixa, status) {
    return new Promise(function (resolver, recusar) {
      var terminou = false;
      var relogio = setTimeout(function () {
        if (!raiz.turnstile) desistirDoScript();
        acabar(recusar, new Error("turnstile_tempo"));
      }, CONFIG.espera_turnstile_ms);
      var aviso = status ? setTimeout(function () { if (!terminou) anunciar(status, DEMORA_NA_VERIFICACAO, ""); }, CONFIG.aviso_turnstile_ms) : null;
      function acabar(funcao, valor) {
        if (terminou) return;
        terminou = true;
        clearTimeout(relogio);
        if (aviso !== null) clearTimeout(aviso);
        funcao(valor);
      }
      carregarTurnstile().then(function (turnstile) {
        if (terminou) return;
        var anterior = widgetsPorCaixa ? widgetsPorCaixa.get(caixa) : null;
        if (anterior !== null && anterior !== undefined) {
          try { turnstile.remove(anterior); } catch (e) { /* já tinha saído */ }
        }
        try {
          var id = turnstile.render(caixa, {
            sitekey: CONFIG.turnstile_sitekey,
            callback: function (ficha) { acabar(resolver, ficha); },
            "error-callback": function () { acabar(recusar, new Error("turnstile")); return true; },
            "expired-callback": function () { acabar(recusar, new Error("turnstile")); },
            "timeout-callback": function () { acabar(recusar, new Error("turnstile_tempo")); }
          });
          if (widgetsPorCaixa && id !== undefined && id !== null) widgetsPorCaixa.set(caixa, id);
        } catch (e) {
          acabar(recusar, new Error("turnstile"));
        }
      }, function (erro) { acabar(recusar, erro); });
    });
  }

  // O fim do plano pago (23/12/2026), o que /api/conta diz em `plano_terminado` por 30 dias: uma frase para a conversa e para
  // Minha conta, ou "" sem ele. As conversas guardadas entram como "se": a conta não diz se há alguma.
  function textoDoFimDoPlano(conta) {
    var fim = conta && conta.plano_terminado && typeof conta.plano_terminado === "object" ? conta.plano_terminado : null;
    if (!fim || typeof fim.nome !== "string" || typeof fim.em !== "string") return "";
    var ate = typeof fim.guardadas_ate === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(fim.guardadas_ate) : null;
    return "Seu plano " + fim.nome + " terminou em " + data(fim.em) + ", e a conta segue no gratuito."
      + (ate ? " Se você guardou conversas, elas ficam até " + ate[3] + "/" + ate[2] + "/" + ate[1] + " para ver ou apagar." : "");
  }

  // Token da assinante: só nesta aba (sessionStorage), nunca no armazenamento que fica depois de fechar.
  var CHAVE_DO_TOKEN = "endoafetos.assinante";
  // O selo das conversas guardadas (memória da conversa, Etapa 3, 16/12/2026), quando a entrada o traz: fica junto do
  // token, na mesma chave, e sai com ele (esquecerToken). É opaco: a página só o devolve ao servidor.
  function guardarToken(dados) {
    var entrada = { token: dados.token, expira_em: dados.expira_em, plano: dados.plano };
    if (typeof dados.selo === "string" && dados.selo !== "") entrada.selo = dados.selo;
    try { raiz.sessionStorage.setItem(CHAVE_DO_TOKEN, JSON.stringify(entrada)); } catch (e) { /* sem armazenamento */ }
  }
  function seloGuardado() {
    try {
      var lido = JSON.parse(raiz.sessionStorage.getItem(CHAVE_DO_TOKEN) || "null");
      return lido && typeof lido.selo === "string" && lido.selo !== "" ? lido.selo : null;
    } catch (e) {
      return null;
    }
  }
  // O selo novo (a senha confirmada de novo em "Conversas guardadas"), só com a entrada ainda nesta aba.
  function guardarSelo(selo) {
    try {
      var lido = JSON.parse(raiz.sessionStorage.getItem(CHAVE_DO_TOKEN) || "null");
      if (!lido || typeof lido.token !== "string" || typeof selo !== "string" || selo === "") return;
      lido.selo = selo;
      raiz.sessionStorage.setItem(CHAVE_DO_TOKEN, JSON.stringify(lido));
    } catch (e) { /* sem armazenamento */ }
  }
  // Plano da última entrada ("gratuito", "admin", "essencial" ou "completo"), só para o texto do contador da conversa.
  function planoGuardado() {
    try {
      var lido = JSON.parse(raiz.sessionStorage.getItem(CHAVE_DO_TOKEN) || "null");
      return lido && typeof lido.plano === "string" ? lido.plano : "";
    } catch (e) {
      return "";
    }
  }
  function tokenGuardado() {
    try {
      var lido = JSON.parse(raiz.sessionStorage.getItem(CHAVE_DO_TOKEN) || "null");
      if (!lido || typeof lido.token !== "string") return null;
      if (isFinite(Date.parse(lido.expira_em)) && Date.parse(lido.expira_em) <= Date.now()) return null;
      return lido.token;
    } catch (e) {
      return null;
    }
  }
  function esquecerToken() {
    try { raiz.sessionStorage.removeItem(CHAVE_DO_TOKEN); } catch (e) { /* sem armazenamento */ }
  }

  function parametro(nome) {
    var achado = new RegExp("[?&]" + nome + "=([^&#]*)").exec(raiz.location.search);
    return achado ? decodeURIComponent(achado[1].replace(/\+/g, " ")) : "";
  }

  // Páginas públicas da jornada (planos, inscrição, pagamento e termos), com a conta aberta nesta aba (27/11, pedido
  // do Carlos de não sair do app para o site por acaso): o "voltar" do topo leva ao painel, e a marca deixa de levar ao
  // site. O caminho até o painel vem do próprio topo (data-painel, gravado pelo gerador das páginas). As páginas de
  // dentro da conta têm a barra do painel e não têm "voltar": nelas nada muda.
  function voltarAoPainel(documento) {
    if (!documento || typeof documento.querySelector !== "function" || !tokenGuardado()) return false;
    var ligacoes = documento.querySelector(".topo__ligacoes[data-painel]");
    var voltar = documento.querySelector(".topo__voltar");
    if (!ligacoes || !voltar) return false;
    var painel = ligacoes.getAttribute("data-painel");
    if (typeof painel !== "string" || !/^(?:\.\.\/)+conta\/conversa\/$/.test(painel)) return false;
    voltar.setAttribute("href", painel);
    while (voltar.firstChild) voltar.removeChild(voltar.firstChild);
    var seta = documento.createElement("span");
    seta.setAttribute("aria-hidden", "true");
    seta.textContent = "‹ ";
    voltar.appendChild(seta);
    voltar.appendChild(documento.createTextNode("Voltar ao painel"));
    var marca = documento.querySelector("a.topo__marca");
    if (marca) marca.removeAttribute("href");
    // As outras ligações para o site, marcadas com data-site (o "Fale com a equipe"), viram texto: com a conta aberta,
    // a pessoa não sai do app por acaso.
    var doSite = typeof documento.querySelectorAll === "function" ? documento.querySelectorAll("a[data-site]") : [];
    for (var i = 0; i < doSite.length; i += 1) doSite[i].removeAttribute("href");
    return true;
  }
  if (typeof document !== "undefined") voltarAoPainel(document);

  raiz.EndoConta = {
    CONFIG: CONFIG, ERROS: ERROS, frase: frase, apiLigada: apiLigada, pedir: pedir, saude: saude, consultarSaude: consultarSaude,
    dinheiro: dinheiro, data: data, textoDoUso: textoDoUso, textoDoFimDoPlano: textoDoFimDoPlano,
    no: no, anunciar: anunciar, fichaDoTurnstile: fichaDoTurnstile, guardarToken: guardarToken, tokenGuardado: tokenGuardado,
    planoGuardado: planoGuardado, esquecerToken: esquecerToken, seloGuardado: seloGuardado, guardarSelo: guardarSelo, parametro: parametro, voltarAoPainel: voltarAoPainel
  };
})(typeof window !== "undefined" ? window : globalThis);
