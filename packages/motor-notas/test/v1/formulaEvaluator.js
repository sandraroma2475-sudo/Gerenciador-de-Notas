/**
 * Avaliador de fórmulas personalizadas
 * Suporta operações matemáticas básicas e condições
 */

import { safeParseFloat } from './numberUtils.js';

/**
 * Extrai variáveis das avaliações
 * @param {Array} avaliacoes - Lista de avaliações
 * @returns {Object} - Objeto com variáveis P, E, T e índices (P1, P2, etc)
 */
export function extrairVariaveis(avaliacoes) {
  const variaveis = {};
  
  // Agrupar por tipo
  const provas = avaliacoes.filter(a => a.tipo === 'Prova' && a.nota !== null);
  const exercicios = avaliacoes.filter(a => a.tipo === 'Atividade' && a.nota !== null);
  const trabalhos = avaliacoes.filter(a => a.tipo === 'Trabalho' && a.nota !== null);
  
  // Função auxiliar para média ponderada por peso
  const calcularMediaPonderada = (itens) => {
    if (!itens || itens.length === 0) return 0;
    const somaPesos = itens.reduce((acc, item) => acc + safeParseFloat(item.peso || 0), 0);
    if (somaPesos === 0) {
      // Se não houver pesos válidos, cai para média simples
      const somaNotas = itens.reduce((acc, item) => acc + safeParseFloat(item.nota || 0), 0);
      return somaNotas / itens.length;
    }
    const somaPonderada = itens.reduce((acc, item) => {
      const nota = safeParseFloat(item.nota || 0);
      const peso = safeParseFloat(item.peso || 0);
      return acc + nota * peso;
    }, 0);
    return somaPonderada / somaPesos;
  };
  
  // Calcular médias por tipo (ponderadas pelos pesos quando existirem)
  if (provas.length > 0) {
    variaveis.P = calcularMediaPonderada(provas);
    provas.forEach((p, idx) => {
      variaveis[`P${idx + 1}`] = p.nota;
    });
  } else {
    variaveis.P = 0;
  }
  
  if (exercicios.length > 0) {
    variaveis.E = calcularMediaPonderada(exercicios);
    exercicios.forEach((e, idx) => {
      variaveis[`E${idx + 1}`] = e.nota;
    });
  } else {
    variaveis.E = 0;
  }
  
  if (trabalhos.length > 0) {
    variaveis.T = calcularMediaPonderada(trabalhos);
    trabalhos.forEach((t, idx) => {
      variaveis[`T${idx + 1}`] = t.nota;
    });
  } else {
    variaveis.T = 0;
  }
  
  return variaveis;
}

/**
 * Substitui variáveis na fórmula por seus valores
 * @param {string} formula - Fórmula com variáveis
 * @param {Object} variaveis - Objeto com valores das variáveis
 * @returns {string} - Fórmula com valores substituídos
 */
function substituirVariaveis(formula, variaveis) {
  let resultado = formula;
  
  // Ordenar variáveis por tamanho decrescente para evitar substituições parciais
  // (P1 antes de P, E2 antes de E, etc)
  const varOrdenadas = Object.keys(variaveis).sort((a, b) => b.length - a.length);
  
  for (const varName of varOrdenadas) {
    const valor = variaveis[varName];
    // Usar regex para substituir apenas variáveis completas (com word boundary)
    const regex = new RegExp(`\\b${varName}\\b`, 'g');
    resultado = resultado.replace(regex, valor.toString());
  }
  
  return resultado;
}

/**
 * Avalia uma expressão matemática de forma segura
 * @param {string} expressao - Expressão matemática
 * @returns {number} - Resultado da avaliação
 */
function avaliarExpressao(expressao) {
  try {
    // Remover espaços
    const expr = expressao.replace(/\s/g, '');
    
    // Validar que só contém números, operadores e parênteses permitidos
    if (!/^[0-9+\-*/.()]+$/.test(expr)) {
      throw new Error('Fórmula contém caracteres inválidos');
    }
    
    // Avaliar usando Function (mais seguro que eval direto)
    const resultado = Function(`'use strict'; return (${expr})`)();
    
    if (isNaN(resultado) || !isFinite(resultado)) {
      throw new Error('Resultado inválido');
    }
    
    return resultado;
  } catch (error) {
    console.error('Erro ao avaliar expressão:', expressao, error);
    return null;
  }
}

/**
 * Avalia uma condição
 * @param {string} condicao - Condição (ex: "P > 3")
 * @param {Object} variaveis - Variáveis disponíveis
 * @returns {boolean} - Resultado da condição
 */
function avaliarCondicao(condicao, variaveis) {
  try {
    // Substituir variáveis
    const condicaoComValores = substituirVariaveis(condicao, variaveis);
    
    // Validar operadores permitidos
    if (!/^[0-9+\-*/.() ><=!]+$/.test(condicaoComValores)) {
      throw new Error('Condição contém caracteres inválidos');
    }
    
    // Avaliar usando Function
    const resultado = Function(`'use strict'; return (${condicaoComValores})`)();
    
    return Boolean(resultado);
  } catch (error) {
    console.error('Erro ao avaliar condição:', condicao, error);
    return false;
  }
}

/**
 * Calcula média usando fórmula personalizada
 * @param {Array} avaliacoes - Lista de avaliações
 * @param {Object} config - Configuração da fórmula personalizada
 * @returns {Object} - Resultado com média e detalhamento
 */
export function calcularMediaPersonalizada(avaliacoes, config) {
  try {
    // Extrair variáveis das avaliações
    const variaveis = extrairVariaveis(avaliacoes);
    
    let formulaUsada = '';
    let media = null;
    
    if (config.tipo === 'simples') {
      // Fórmula simples
      formulaUsada = config.formula_se_verdadeiro;
      const formulaComValores = substituirVariaveis(formulaUsada, variaveis);
      media = avaliarExpressao(formulaComValores);
      
      return {
        media,
        detalhamento: {
          tipo: 'formula_personalizada',
          formula: formulaUsada,
          variaveis,
          calculo: formulaComValores,
          descricao: config.descricao || 'Fórmula personalizada'
        }
      };
      
    } else if (config.tipo === 'condicional') {
      // Fórmula condicional
      const condicaoAtendida = avaliarCondicao(config.condicao, variaveis);
      
      formulaUsada = condicaoAtendida 
        ? config.formula_se_verdadeiro 
        : config.formula_se_falso;
      
      const formulaComValores = substituirVariaveis(formulaUsada, variaveis);
      media = avaliarExpressao(formulaComValores);
      
      return {
        media,
        detalhamento: {
          tipo: 'formula_personalizada_condicional',
          condicao: config.condicao,
          condicaoAtendida,
          formula: formulaUsada,
          variaveis,
          calculo: formulaComValores,
          descricao: config.descricao || 'Fórmula personalizada com condição'
        }
      };
    }
    
    throw new Error('Tipo de fórmula não reconhecido');
    
  } catch (error) {
    console.error('Erro ao calcular média personalizada:', error);
    return {
      media: null,
      detalhamento: {
        erro: error.message
      }
    };
  }
}

/**
 * Valida uma fórmula antes de salvar
 * @param {Object} config - Configuração da fórmula
 * @returns {Object} - { valido: boolean, erro: string }
 */
export function validarFormula(config) {
  try {
    // Criar variáveis de teste
    const variaveisTeste = {
      P: 7.5,
      E: 8.0,
      T: 7.0,
      P1: 7.0,
      P2: 8.0,
      P3: 7.5,
      E1: 8.0,
      E2: 8.0,
      T1: 7.0
    };
    
    if (config.tipo === 'simples') {
      if (!config.formula_se_verdadeiro || config.formula_se_verdadeiro.trim() === '') {
        return { valido: false, erro: 'Fórmula não pode estar vazia' };
      }
      
      const formulaComValores = substituirVariaveis(config.formula_se_verdadeiro, variaveisTeste);
      const resultado = avaliarExpressao(formulaComValores);
      
      if (resultado === null) {
        return { valido: false, erro: 'Fórmula inválida ou produz resultado indefinido' };
      }
      
    } else if (config.tipo === 'condicional') {
      if (!config.condicao || config.condicao.trim() === '') {
        return { valido: false, erro: 'Condição não pode estar vazia' };
      }
      
      if (!config.formula_se_verdadeiro || config.formula_se_verdadeiro.trim() === '') {
        return { valido: false, erro: 'Fórmula "se verdadeiro" não pode estar vazia' };
      }
      
      if (!config.formula_se_falso || config.formula_se_falso.trim() === '') {
        return { valido: false, erro: 'Fórmula "se falso" não pode estar vazia' };
      }
      
      // Validar condição
      const condicaoValida = avaliarCondicao(config.condicao, variaveisTeste);
      
      // Validar ambas as fórmulas
      const formula1 = substituirVariaveis(config.formula_se_verdadeiro, variaveisTeste);
      const resultado1 = avaliarExpressao(formula1);
      
      const formula2 = substituirVariaveis(config.formula_se_falso, variaveisTeste);
      const resultado2 = avaliarExpressao(formula2);
      
      if (resultado1 === null || resultado2 === null) {
        return { valido: false, erro: 'Uma ou ambas as fórmulas são inválidas' };
      }
    }
    
    return { valido: true };
    
  } catch (error) {
    return { valido: false, erro: error.message };
  }
}
