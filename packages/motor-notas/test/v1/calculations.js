/**
 * Funções de cálculo para médias ponderadas e notas necessárias
 */

import { safeParseFloat } from './numberUtils.js';

/**
 * Normaliza uma nota para a escala 0-1
 * @param {number} nota - Nota obtida
 * @param {number} notaMax - Nota máxima possível
 * @returns {number} - Nota normalizada (0-1)
 */
export function normalize(nota, notaMax = 10) {
  if (notaMax === 0) return 0;
  return nota / notaMax;
}

/**
 * Calcula a média ponderada de um conjunto de avaliações
 * @param {Array} avaliacoes - Lista de avaliações
 * @param {number} escala - Escala da nota final (10 ou 100)
 * @param {Object} options - Opções de cálculo
 * @param {boolean} options.discardLowerAtividade - Descartar menor nota de atividades
 * @param {boolean} options.missingAsZero - Tratar faltantes como zero
 * @returns {Object} - {media, detalhamento, avaliacoesUsadas}
 */
export function calcMedia(avaliacoes, escala = 10, options = {}) {
  const { discardLowerAtividade = false, missingAsZero = false } = options;
  
  // Filtrar avaliações ativas
  let items = avaliacoes.filter(a => a.salva !== false);
  
  const detalhamento = {
    passos: [],
    avaliacoesConsideradas: [],
    avaliacoesDescartadas: [],
  };

  // Descartar N menores atividades se configurado
  if (discardLowerAtividade && items.length > 0) {
    const quantidadeDescartar = typeof discardLowerAtividade === 'number' ? discardLowerAtividade : 1;
    
    const atividades = items.filter(a => 
      a.tipo?.toLowerCase().includes('atividade') && 
      a.nota !== null && 
      a.nota !== undefined
    );
    
    // Só descartar se houver mais atividades do que a quantidade a descartar
    if (atividades.length > quantidadeDescartar) {
      // Mapear atividades com suas notas normalizadas
      const atividadesComNota = atividades.map(atv => ({
        ...atv,
        notaNormalizada: normalize(atv.nota, atv.nota_maxima || escala),
        indiceOriginal: items.findIndex(i => i.id === atv.id)
      }));
      
      // Ordenar por nota normalizada (menor primeiro)
      atividadesComNota.sort((a, b) => a.notaNormalizada - b.notaNormalizada);
      
      // Pegar as N menores
      const menoresAtividades = atividadesComNota.slice(0, quantidadeDescartar);
      
      // Registrar e remover as menores
      menoresAtividades.forEach(atv => {
        detalhamento.avaliacoesDescartadas.push({
          nome: atv.nome,
          nota: atv.nota,
          motivo: `Menor nota de atividade descartada (${menoresAtividades.indexOf(atv) + 1}/${quantidadeDescartar})`
        });
        detalhamento.passos.push(`✓ Descartada atividade: ${atv.nome} (${atv.nota}/${atv.nota_maxima || escala})`);
      });
      
      // Remover as atividades descartadas do array items
      const idsDescartados = new Set(menoresAtividades.map(a => a.id));
      items = items.filter(item => !idsDescartados.has(item.id));
    }
  }

  // Tratar notas faltantes
  let itemsComNota = items.filter(a => a.nota !== null && a.nota !== undefined && a.nota !== '');
  
  if (!missingAsZero) {
    // Excluir faltantes do cálculo
    items = itemsComNota;
    const faltantes = avaliacoes.filter(a => 
      a.salva !== false && 
      (a.nota === null || a.nota === undefined || a.nota === '')
    );
    if (faltantes.length > 0) {
      detalhamento.passos.push(`⚠ ${faltantes.length} avaliação(ões) sem nota foram excluídas do cálculo`);
    }
  } else {
    // Considerar faltantes como zero
    items = items.map(a => {
      if (a.nota === null || a.nota === undefined || a.nota === '') {
        detalhamento.passos.push(`⚠ ${a.nome}: nota faltante considerada como 0`);
        return { ...a, nota: 0 };
      }
      return a;
    });
  }

  if (items.length === 0) {
    return {
      media: null,
      detalhamento: {
        ...detalhamento,
        passos: ['Nenhuma avaliação com nota disponível']
      },
      avaliacoesUsadas: []
    };
  }

  // Calcular soma dos pesos
  const somaPesos = items.reduce((sum, a) => sum + safeParseFloat(a.peso), 0);
  
  if (somaPesos === 0) {
    return {
      media: null,
      detalhamento,
      avaliacoesUsadas: items.length,
      mensagem: 'Nenhuma avaliação com peso válido'
    };
  }

  detalhamento.passos.push(`Soma dos pesos: ${somaPesos}`);

  // Calcular média ponderada normalizada
  let somaNotasPonderadas = 0;
  
  items.forEach(a => {
    const notaNorm = normalize(safeParseFloat(a.nota), safeParseFloat(a.nota_maxima || escala));
    const peso = safeParseFloat(a.peso);
    const pesoRel = peso / somaPesos;
    const contribuicao = notaNorm * pesoRel;
    
    somaNotasPonderadas += contribuicao;
    
    detalhamento.avaliacoesConsideradas.push({
      nome: a.nome,
      nota: a.nota,
      notaMax: a.nota_maxima || escala,
      notaNormalizada: notaNorm.toFixed(4),
      peso: peso,
      pesoRelativo: pesoRel.toFixed(4),
      contribuicao: contribuicao.toFixed(4)
    });
    
    detalhamento.passos.push(
      `${a.nome}: (${a.nota}/${a.nota_maxima || escala}) × (${peso}/${somaPesos}) = ${notaNorm.toFixed(4)} × ${pesoRel.toFixed(4)} = ${contribuicao.toFixed(4)}`
    );
  });

  // Converter para escala desejada
  const media = somaNotasPonderadas * escala;
  detalhamento.passos.push(`Média normalizada: ${somaNotasPonderadas.toFixed(4)}`);
  detalhamento.passos.push(`Média na escala ${escala}: ${media.toFixed(4)}`);

  return {
    media,
    detalhamento,
    avaliacoesUsadas: items
  };
}

/**
 * Calcula nota necessária usando busca binária - funciona com qualquer modo de cálculo
 */
function calcNotaNecessariaIterativa(avaliacoes, targetMedia, itemId, escala, options, calcFunction) {
  const itemAlvo = avaliacoes.find(a => a.id === itemId);
  if (!itemAlvo) return null;
  
  const notaMaxAlvo = safeParseFloat(itemAlvo.nota_maxima || escala);
  
  console.log('=== BUSCA BINÁRIA - NOTA NECESSÁRIA ===');
  console.log('Item alvo:', itemAlvo.nome, 'Peso:', itemAlvo.peso);
  console.log('Meta desejada:', targetMedia);
  console.log('Nota máxima do item:', notaMaxAlvo);
  console.log('Todas avaliações:', avaliacoes.map(a => ({ 
    nome: a.nome, 
    nota: a.nota, 
    peso: a.peso,
    tipo: a.tipo 
  })));
  
  // Testar nota 0
  const avaliacoesComZero = avaliacoes.map(a => 
    a.id === itemId ? { ...a, nota: 0 } : a
  );
  const { media: mediaComZero } = calcFunction(avaliacoesComZero, escala, options);
  
  console.log('Teste com nota 0 → média:', mediaComZero);
  
  // Se já atinge meta com 0, retorna meta já atingida
  if (mediaComZero >= targetMedia) {
    console.log('✓ Meta já atingida com nota 0!');
    return {
      notaNecessaria: 0,
      notaNecessariaReal: 0,
      viavel: true,
      status: 'ja_atingido',
      detalhamento: ['Meta já atingida! Pode tirar zero e ainda passar.']
    };
  }
  
  // Testar nota máxima
  const avaliacoesComMax = avaliacoes.map(a => 
    a.id === itemId ? { ...a, nota: notaMaxAlvo } : a
  );
  const { media: mediaComMax } = calcFunction(avaliacoesComMax, escala, options);
  
  console.log('Teste com nota máxima (' + notaMaxAlvo + ') → média:', mediaComMax);
  
  // Se nem com nota máxima atinge, é impossível
  if (mediaComMax < targetMedia) {
    console.log('✗ Meta impossível! Máximo possível:', mediaComMax);
    return {
      notaNecessaria: notaMaxAlvo,
      notaNecessariaReal: -1,
      viavel: false,
      status: 'impossivel',
      detalhamento: [`Impossível atingir ${targetMedia.toFixed(2)}. Máximo possível: ${mediaComMax.toFixed(2)}`]
    };
  }
  
  // Busca binária para encontrar nota necessária
  console.log('Iniciando busca binária entre 0 e', notaMaxAlvo);
  let min = 0;
  let max = notaMaxAlvo;
  let notaNecessaria = 0;
  const precisao = 0.01;
  let iteracoes = 0;
  
  while (max - min > precisao) {
    iteracoes++;
    const meio = (min + max) / 2;
    const avaliacoesComMeio = avaliacoes.map(a => 
      a.id === itemId ? { ...a, nota: meio } : a
    );
    const { media: mediaComMeio } = calcFunction(avaliacoesComMeio, escala, options);
    
    console.log(`Iteração ${iteracoes}: nota=${meio.toFixed(2)}, média=${mediaComMeio.toFixed(4)}, alvo=${targetMedia}`);
    
    if (mediaComMeio < targetMedia) {
      min = meio;
    } else {
      max = meio;
      notaNecessaria = meio;
    }
  }
  
  console.log('✓ Nota necessária encontrada:', notaNecessaria.toFixed(2), 'após', iteracoes, 'iterações');
  
  return {
    notaNecessaria: notaNecessaria,
    notaNecessariaReal: notaNecessaria,
    viavel: true,
    status: 'viavel',
    detalhamento: [`Nota necessária: ${notaNecessaria.toFixed(2)}/${notaMaxAlvo}`]
  };
}

/**
 * Calcula a nota necessária em uma avaliação específica para atingir uma meta
 * @param {Array} avaliacoes - Lista de todas as avaliações
 * @param {number} targetMedia - Média desejada
 * @param {string} itemId - ID do item para o qual calcular a nota necessária
 * @param {number} escala - Escala (10 ou 100)
 * @param {Object} options - Opções de cálculo (mesmas do calcMedia)
 * @param {Function} calcFunction - Função de cálculo a usar (padrão: calcMedia)
 * @returns {Object} - {notaNecessaria, viavel, detalhamento}
 */
export function calcNotaNecessaria(avaliacoes, targetMedia, itemId, escala = 10, options = {}, calcFunction = null) {
  const funcaoCalculo = calcFunction || calcMedia;
  
  // Usar método iterativo se calcFunction foi fornecida (modos especiais)
  if (calcFunction) {
    return calcNotaNecessariaIterativa(avaliacoes, targetMedia, itemId, escala, options, funcaoCalculo);
  }
  // Encontrar o item alvo
  const itemAlvo = avaliacoes.find(a => a.id === itemId);
  if (!itemAlvo) {
    return {
      notaNecessaria: null,
      viavel: false,
      detalhamento: ['Item não encontrado']
    };
  }

  const notaMaxAlvo = safeParseFloat(itemAlvo.nota_maxima || escala);
  const pesoAlvo = safeParseFloat(itemAlvo.peso);

  if (pesoAlvo === 0) {
    return {
      notaNecessaria: null,
      viavel: false,
      detalhamento: ['Item tem peso zero - não pode influenciar a média']
    };
  }

  // Calcular média sem o item alvo usando a função apropriada
  const outrasAvaliacoes = avaliacoes.filter(a => a.id !== itemId);
  
  const { media: mediaSemAlvo, detalhamento: detSemAlvo } = funcaoCalculo(
    outrasAvaliacoes, 
    escala, 
    options
  );

  const detalhamento = [];
  detalhamento.push('=== CÁLCULO DE NOTA NECESSÁRIA ===');
  detalhamento.push(`Meta desejada: ${targetMedia.toFixed(2)}`);
  detalhamento.push(`Média atual sem ${itemAlvo.nome}: ${mediaSemAlvo?.toFixed(2) || 'null'}`);
  detalhamento.push(`Item alvo: ${itemAlvo.nome} (peso: ${pesoAlvo})`);

  // Calcular soma de pesos incluindo o item alvo
  const { discardLowerAtividade = false } = options;
  let todosItens = avaliacoes.filter(a => 
    a.salva !== false && 
    (a.nota !== null && a.nota !== undefined && a.nota !== '' || a.id === itemId)
  );

  // Aplicar descarte de N menores atividades se necessário
  if (discardLowerAtividade) {
    const quantidadeDescartar = typeof discardLowerAtividade === 'number' ? discardLowerAtividade : 1;
    
    const atividades = todosItens.filter(a => 
      a.tipo?.toLowerCase().includes('atividade') && 
      a.id !== itemId &&
      a.nota !== null && 
      a.nota !== undefined
    );
    
    if (atividades.length >= quantidadeDescartar) {
      // Mapear com notas normalizadas
      const atividadesComNota = atividades.map(atv => ({
        ...atv,
        notaNormalizada: normalize(atv.nota, atv.nota_maxima || escala)
      }));
      
      // Ordenar por nota normalizada (menor primeiro)
      atividadesComNota.sort((a, b) => a.notaNormalizada - b.notaNormalizada);
      
      // Pegar as N menores
      const menoresAtividades = atividadesComNota.slice(0, quantidadeDescartar);
      const maiorDasMenores = menoresAtividades[menoresAtividades.length - 1].notaNormalizada;
      
      if (itemAlvo.tipo?.toLowerCase().includes('atividade')) {
        // Verificar se o item alvo seria descartado
        const itemAlvoNorm = targetMedia / escala;
        if (itemAlvoNorm < maiorDasMenores) {
          detalhamento.push(`⚠ ATENÇÃO: Com essa nota, ${itemAlvo.nome} seria uma das ${quantidadeDescartar} menores atividades e seria descartada!`);
        } else {
          // Remover as menores atividades
          const idsDescartados = new Set(menoresAtividades.map(a => a.id));
          todosItens = todosItens.filter(item => !idsDescartados.has(item.id));
          detalhamento.push(`✓ As ${quantidadeDescartar} menor(es) atividade(s) serão descartadas no cálculo final`);
        }
      } else {
        // Item alvo não é atividade, descartar normalmente
        const idsDescartados = new Set(menoresAtividades.map(a => a.id));
        todosItens = todosItens.filter(item => !idsDescartados.has(item.id));
        detalhamento.push(`✓ As ${quantidadeDescartar} menor(es) atividade(s) serão descartadas no cálculo final`);
      }
    }
  }

  const somaPesosTotal = todosItens.reduce((sum, a) => sum + safeParseFloat(a.peso), 0);
  const pesoRelAlvo = pesoAlvo / somaPesosTotal;

  // Calcular contribuição das outras avaliações
  let somaContribuicaoOutras = 0;
  outrasAvaliacoes.forEach(a => {
    if (a.nota !== null && a.nota !== undefined && a.nota !== '') {
      const notaNorm = normalize(safeParseFloat(a.nota), safeParseFloat(a.nota_maxima || escala));
      const peso = safeParseFloat(a.peso);
      const pesoRel = peso / somaPesosTotal;
      somaContribuicaoOutras += notaNorm * pesoRel;
    }
  });

  detalhamento.push(`Contribuição das outras avaliações: ${somaContribuicaoOutras.toFixed(4)}`);
  detalhamento.push(`Peso relativo do item alvo: ${pesoRelAlvo.toFixed(4)}`);

  // Calcular nota normalizada necessária
  const metaNormalizada = targetMedia / escala;
  const notaNormNecessaria = (metaNormalizada - somaContribuicaoOutras) / pesoRelAlvo;
  
  detalhamento.push(`Nota normalizada necessária: (${metaNormalizada.toFixed(4)} - ${somaContribuicaoOutras.toFixed(4)}) / ${pesoRelAlvo.toFixed(4)} = ${notaNormNecessaria.toFixed(4)}`);

  // Converter para escala do item alvo
  const notaNecessaria = notaNormNecessaria * notaMaxAlvo;
  
  detalhamento.push(`Nota necessária na escala: ${notaNormNecessaria.toFixed(4)} × ${notaMaxAlvo} = ${notaNecessaria.toFixed(2)}`);

  // Determinar viabilidade e status
  let status = 'viavel';
  let viavel = true;
  
  if (notaNecessaria < 0) {
    status = 'ja_atingido';
    viavel = true;
    detalhamento.push('✓ Meta já atingida! Você pode tirar zero e ainda passar.');
  } else if (notaNecessaria > notaMaxAlvo) {
    status = 'impossivel';
    viavel = false;
    detalhamento.push(`✗ Impossível atingir meta (precisaria de ${notaNecessaria.toFixed(2)}/${notaMaxAlvo})`);
  } else {
    status = 'viavel';
    viavel = true;
    detalhamento.push(`✓ Meta viável: ${notaNecessaria.toFixed(2)}/${notaMaxAlvo}`);
  }

  return {
    notaNecessaria: Math.max(0, Math.min(notaNecessaria, notaMaxAlvo)),
    notaNecessariaReal: notaNecessaria,
    viavel,
    status,
    detalhamento
  };
}

/**
 * Arredonda um número para n casas decimais
 * @param {number} valor 
 * @param {number} decimais 
 * @returns {number}
 */
export function arredondar(valor, decimais = 2) {
  if (valor === null || valor === undefined) return null;
  return Math.round(valor * Math.pow(10, decimais)) / Math.pow(10, decimais);
}

/**
 * Verifica o status de aprovação baseado na regra
 * @param {number} media 
 * @param {Object} regra - {limite, tipo}
 * @returns {string} - 'aprovado', 'alerta', 'reprovado', 'indefinido'
 */
export function verificarAprovacao(media, regra) {
  if (media === null || media === undefined) return 'indefinido';
  
  const limite = safeParseFloat(regra.limite);
  const margemAlerta = limite * 0.9; // 10% abaixo do limite

  if (media >= limite) {
    return 'aprovado';
  } else if (media >= margemAlerta) {
    return 'alerta';
  } else {
    return 'reprovado';
  }
}

/**
 * Converte notas entre escalas
 * @param {number} nota 
 * @param {number} escalaOrigem 
 * @param {number} escalaDestino 
 * @returns {number}
 */
export function converterEscala(nota, escalaOrigem, escalaDestino) {
  if (nota === null || nota === undefined) return nota;
  return (nota / escalaOrigem) * escalaDestino;
}

/**
 * Calcula média com agrupamento por tipo de avaliação
 * Primeiro calcula a média dentro de cada tipo, depois combina as médias dos tipos
 * 
 * @param {Array} avaliacoes - Lista de avaliações
 * @param {number} escala - Escala da nota final (10 ou 100)
 * @param {Object} config - Configuração da disciplina
 * @returns {Object} - {media, detalhamento, mediasPorTipo}
 */
export function calcMediaPorTipo(avaliacoes, escala = 10, config = {}) {
  const {
    modo_calculo = 'padrao', // 'padrao' ou 'por_tipo'
    pesos_por_tipo = {
      'Prova': 1,
      'Atividade': 1,
      'Trabalho': 1
    },
    discardLowerAtividade = false,
    missingAsZero = false
  } = config;

  // Se modo padrão, usar cálculo antigo
  if (modo_calculo === 'padrao') {
    return calcMedia(avaliacoes, escala, { discardLowerAtividade, missingAsZero });
  }

  // Filtrar avaliações ativas com nota
  let items = avaliacoes.filter(a => 
    a.salva !== false && 
    a.nota !== null && 
    a.nota !== undefined && 
    a.nota !== ''
  );

  if (items.length === 0) {
    return {
      media: null,
      detalhamento: {
        passos: ['Nenhuma avaliação com nota disponível'],
        mediasPorTipo: {}
      },
      mediasPorTipo: {}
    };
  }

  const detalhamento = {
    passos: [],
    mediasPorTipo: {},
    combinacaoFinal: []
  };

  // Agrupar avaliações por tipo
  const grupos = {};
  items.forEach(item => {
    const tipo = item.tipo || 'Outros';
    if (!grupos[tipo]) {
      grupos[tipo] = [];
    }
    grupos[tipo].push(item);
  });

  detalhamento.passos.push('=== CÁLCULO POR TIPO DE AVALIAÇÃO ===\n');

  // Calcular média de cada tipo
  const mediasPorTipo = {};
  Object.keys(grupos).forEach(tipo => {
    const avaliacoesTipo = grupos[tipo];
    
    // Descartar N menores atividades se configurado
    let avaliacoesParaCalculo = [...avaliacoesTipo];
    
    if (discardLowerAtividade && tipo.toLowerCase().includes('atividade')) {
      const quantidadeDescartar = typeof discardLowerAtividade === 'number' ? discardLowerAtividade : 1;
      
      // Só descartar se houver mais atividades do que a quantidade a descartar
      if (avaliacoesTipo.length > quantidadeDescartar) {
        // Mapear com notas normalizadas
        const atividadesComNota = avaliacoesTipo.map((atv, idx) => ({
          ...atv,
          indice: idx,
          notaNormalizada: normalize(atv.nota, atv.nota_maxima || escala)
        }));
        
        // Ordenar por nota normalizada (menor primeiro)
        atividadesComNota.sort((a, b) => a.notaNormalizada - b.notaNormalizada);
        
        // Pegar as N menores
        const menoresAtividades = atividadesComNota.slice(0, quantidadeDescartar);
        
        // Remover as menores
        const idsDescartados = new Set(menoresAtividades.map(a => a.id));
        avaliacoesParaCalculo = avaliacoesTipo.filter(atv => !idsDescartados.has(atv.id));
        
        // Registrar descarte
        if (!detalhamento.avaliacoesDescartadas) {
          detalhamento.avaliacoesDescartadas = [];
        }
        
        menoresAtividades.forEach(descartada => {
          detalhamento.passos.push(`   ✓ Descartada ${tipo}: ${descartada.nome} (${descartada.nota}/${descartada.nota_maxima || escala})`);
          detalhamento.avaliacoesDescartadas.push({
            nome: descartada.nome,
            nota: descartada.nota,
            motivo: `Menor nota de ${tipo} descartada (${menoresAtividades.indexOf(descartada) + 1}/${quantidadeDescartar})`
          });
        });
      }
    }

    // Calcular soma dos pesos dentro do tipo
    const somaPesos = avaliacoesParaCalculo.reduce((sum, a) => sum + safeParseFloat(a.peso), 0);
    
    if (somaPesos === 0) {
      detalhamento.passos.push(`   ⚠ ${tipo}: soma dos pesos é zero`);
      return;
    }

    // Calcular média ponderada do tipo
    let somaNotasPonderadas = 0;
    detalhamento.passos.push(`\n📊 ${tipo.toUpperCase()}:`);
    
    avaliacoesParaCalculo.forEach(a => {
      const notaNorm = normalize(safeParseFloat(a.nota), safeParseFloat(a.nota_maxima || escala));
      const peso = safeParseFloat(a.peso);
      const contribuicao = notaNorm * peso;
      somaNotasPonderadas += contribuicao;
      
      detalhamento.passos.push(
        `   ${a.nome}: (${a.nota}/${a.nota_maxima || escala}) × peso ${peso} = ${contribuicao.toFixed(4)}`
      );
    });

    const mediaNormTipo = somaNotasPonderadas / somaPesos;
    const mediaTipo = mediaNormTipo * escala;
    
    mediasPorTipo[tipo] = {
      media: mediaTipo,
      mediaNormalizada: mediaNormTipo,
      avaliacoes: avaliacoesParaCalculo.length,
      somaPesos
    };

    detalhamento.passos.push(`   Média ${tipo}: ${mediaTipo.toFixed(2)}/${escala} (soma ponderada: ${somaNotasPonderadas.toFixed(4)}, soma pesos: ${somaPesos})\n`);
  });

  // Combinar médias dos tipos com pesos configurados
  detalhamento.passos.push('\n=== COMBINAÇÃO DAS MÉDIAS POR TIPO ===\n');
  
  let somaPesosFinais = 0;
  let somaMediasPonderadas = 0;

  Object.keys(mediasPorTipo).forEach(tipo => {
    const pesoTipo = pesos_por_tipo[tipo] || 1;
    const { mediaNormalizada } = mediasPorTipo[tipo];
    
    somaPesosFinais += pesoTipo;
    somaMediasPonderadas += mediaNormalizada * pesoTipo;
    
    detalhamento.combinacaoFinal.push({
      tipo,
      media: mediasPorTipo[tipo].media,
      pesoTipo,
      contribuicao: mediaNormalizada * pesoTipo
    });
    
    detalhamento.passos.push(
      `   ${tipo}: ${mediasPorTipo[tipo].media.toFixed(2)} × peso ${pesoTipo} = ${(mediaNormalizada * pesoTipo).toFixed(4)}`
    );
  });

  if (somaPesosFinais === 0) {
    return {
      media: null,
      detalhamento: {
        ...detalhamento,
        passos: [...detalhamento.passos, '\n⚠ Soma dos pesos finais é zero']
      },
      mediasPorTipo
    };
  }

  const mediaNormFinal = somaMediasPonderadas / somaPesosFinais;
  const mediaFinal = mediaNormFinal * escala;

  detalhamento.passos.push(`\nMédia normalizada final: ${mediaNormFinal.toFixed(4)}`);
  detalhamento.passos.push(`Média final: ${mediaFinal.toFixed(2)}/${escala}`);

  return {
    media: mediaFinal,
    detalhamento: {
      ...detalhamento,
      mediasPorTipo
    },
    mediasPorTipo
  };
}
