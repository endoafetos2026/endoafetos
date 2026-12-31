/* =============================================================
   EndoAfetos — Parcerias: calculadora de valores para instituições
   Mostra o valor da assistente virtual por pessoa e por grupo, com o desconto
   de instituição parceira. Não envia nem guarda nada: o botão só leva a
   simulação para o formulário de interesse da mesma página.
   Para mudar preço, faixa ou desconto, altere só o bloco VALORES (e a
   tabela de faixas da página, que o teste confere contra ele).
   ============================================================= */
(function () {
  'use strict';

  var VALORES = {
    // Preço individual do site, por pessoa e por mês, em centavos
    planos: { essencial: { nome: 'Essencial', centavos: 1490 }, completo: { nome: 'Completo', centavos: 2490 } },
    // A partir de quantas pessoas vale cada desconto (Carlos, 30/12/2026: de 15% a 30%, conforme a quantidade)
    faixas: [
      { de: 10, desconto: 15 },
      { de: 30, desconto: 20 },
      { de: 60, desconto: 25 },
      { de: 100, desconto: 30 }
    ],
    // 5% a mais com fidelidade de 12 meses ou com os 12 meses pagos de uma vez (somado ao da faixa)
    extraAnual: 5,
    maximo: 5000
  };
  var PAGAMENTOS = {
    mensal: { nome: 'pagamento mensal, sem fidelidade', extra: false, aVista: false },
    fidelidade: { nome: 'pagamento mensal, com fidelidade de 12 meses', extra: true, aVista: false },
    avista: { nome: '12 meses pagos de uma vez', extra: true, aVista: true }
  };

  function faixaDe(pessoas) {
    var achada = null;
    for (var i = 0; i < VALORES.faixas.length; i++) { if (pessoas >= VALORES.faixas[i].de) { achada = VALORES.faixas[i]; } }
    return achada;
  }

  // null = quantidade fora da calculadora. Tudo em centavos; o arredondamento é sempre a favor da instituição.
  function calcular(pessoas, plano, pagamento) {
    var p = VALORES.planos[plano], forma = PAGAMENTOS[pagamento];
    if (!p || !forma || Math.floor(pessoas) !== pessoas || pessoas > VALORES.maximo) { return null; }
    var faixa = faixaDe(pessoas);
    if (!faixa) { return null; }
    var desconto = faixa.desconto + (forma.extra ? VALORES.extraAnual : 0);
    var porPessoa = Math.floor(p.centavos * (100 - desconto) / 100);
    var mes = porPessoa * pessoas;
    return {
      desconto: desconto, porPessoa: porPessoa, mes: mes, ano: mes * 12,
      cheioPorPessoa: p.centavos, economiaMes: p.centavos * pessoas - mes, plano: p.nome, forma: forma
    };
  }

  // Perto da faixa seguinte, um grupo um pouco maior pode pagar menos no total: a página avisa.
  function dica(pessoas, plano, pagamento) {
    var atual = calcular(pessoas, plano, pagamento);
    if (!atual) { return null; }
    for (var i = 0; i < VALORES.faixas.length; i++) {
      var de = VALORES.faixas[i].de;
      if (de <= pessoas) { continue; }
      var outra = calcular(de, plano, pagamento);
      return outra.mes <= atual.mes ? { pessoas: de, mes: outra.mes } : null;
    }
    return null;
  }

  function reais(centavos) {
    var partes = (centavos / 100).toFixed(2).split('.');
    return 'R$ ' + partes[0].replace(/\B(?=(\d{3})+$)/g, '.') + ',' + partes[1];
  }

  // Para o teste, fora do navegador
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { VALORES: VALORES, calcular: calcular, dica: dica, reais: reais };
  }
  if (typeof document === 'undefined') { return; }

  var form = document.getElementById('calculadora');
  if (!form) { return; }
  var el = function (id) { return document.getElementById(id); };
  var campo = el('calc-pessoas');
  var simulacao = '';

  function marcado(nome) {
    var item = form.querySelector('input[name="' + nome + '"]:checked');
    return item ? item.value : '';
  }

  function atualizar() {
    var pessoas = Number(campo.value);
    var plano = marcado('calc-plano'), pagamento = marcado('calc-pagamento');
    var r = campo.value === '' ? null : calcular(pessoas, plano, pagamento);
    var minimo = VALORES.faixas[0].de;
    el('calc-resultado').hidden = !r;
    el('calc-levar').disabled = !r;
    var aviso = '';
    if (!r) {
      if (campo.value === '') { aviso = 'Escreva quantas pessoas vão usar.'; }
      else if (pessoas > VALORES.maximo) { aviso = 'Para grupos acima de ' + VALORES.maximo.toLocaleString('pt-BR') + ' pessoas, fale com a equipe pelo formulário abaixo.'; }
      else if (pessoas < minimo) { aviso = 'Os valores para instituições começam em ' + minimo + ' pessoas.'; }
      else { aviso = 'Escreva um número inteiro de pessoas.'; }
      simulacao = '';
    } else {
      el('calc-por-pessoa').textContent = reais(r.porPessoa);
      el('calc-cheio').textContent = reais(r.cheioPorPessoa);
      el('calc-desconto').textContent = r.desconto + '% de desconto';
      el('calc-total-rotulo').textContent = r.forma.aVista ? 'Pagamento único, por 12 meses' : 'Total por mês';
      el('calc-total').textContent = reais(r.forma.aVista ? r.ano : r.mes);
      el('calc-economia').textContent = r.forma.aVista
        ? 'Equivale a ' + reais(r.mes) + ' por mês. Economia de ' + reais(r.economiaMes * 12) + ' em 12 meses, em relação ao preço individual mensal.'
        : 'Economia de ' + reais(r.economiaMes) + ' por mês, em relação ao preço individual mensal.';
      var d = dica(pessoas, plano, pagamento);
      if (d) {
        aviso = 'Com ' + d.pessoas + ' pessoas, o total seria ' + (r.forma.aVista ? reais(d.mes * 12) : reais(d.mes) + ' por mês') + ': o desconto aumenta.';
      }
      simulacao = 'Simulação: plano ' + r.plano + (form.getAttribute('data-nome') ? ' da ' + form.getAttribute('data-nome') : '') + ' para ' + pessoas + ' pessoas, ' + r.forma.nome + '. ' +
        reais(r.porPessoa) + ' por pessoa ao mês, ' + (r.forma.aVista ? reais(r.ano) + ' pelos 12 meses' : reais(r.mes) + ' por mês') + ' no total.';
    }
    el('calc-aviso').textContent = aviso;
  }

  // Leva a simulação para o formulário de interesse. O que a pessoa já escreveu fica; uma simulação anterior é trocada.
  el('calc-levar').addEventListener('click', function () {
    if (!simulacao) { return; }
    var mensagem = el('f-mensagem'), caixa = el('f-interesse-assistente'), secao = el('interesse');
    if (mensagem) {
      var resto = mensagem.value.replace(/^Simulação: [^\n]*\n*/, '');
      mensagem.value = simulacao + (resto ? '\n\n' + resto : '');
    }
    if (caixa) { caixa.checked = true; }
    if (secao) { secao.scrollIntoView(); }
    var nome = el('f-nome');
    if (nome) { nome.focus({ preventScroll: true }); }
  });

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);
  form.hidden = false;
  atualizar();
})();
