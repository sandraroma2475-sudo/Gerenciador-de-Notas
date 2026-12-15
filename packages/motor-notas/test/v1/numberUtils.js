/**
 * Utilitários para manipulação segura de números
 * Evita imprecisões de ponto flutuante do JavaScript
 */

/**
 * Parse seguro de número com arredondamento para evitar imprecisões
 * @param {any} value - Valor a ser convertido
 * @param {number} decimals - Casas decimais (padrão 2)
 * @returns {number} - Número arredondado
 */
export function safeParseFloat(value, decimals = 2) {
  if (value === null || value === undefined || value === '') return 0;
  const num = Number(value);
  if (isNaN(num)) return 0;
  // Arredondar para evitar imprecisões (7.499999 → 7.5)
  return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

/**
 * Parse seguro de inteiro
 * @param {any} value - Valor a ser convertido
 * @param {number} defaultValue - Valor padrão se inválido
 * @returns {number} - Número inteiro
 */
export function safeParseInt(value, defaultValue = 0) {
  const num = parseInt(value, 10);
  return isNaN(num) ? defaultValue : num;
}

/**
 * Formata um número garantindo precisão
 * @param {number} value - Valor a formatar
 * @param {number} decimals - Casas decimais
 * @returns {string} - Número formatado
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined) return '---';
  const rounded = safeParseFloat(value, decimals);
  return rounded.toFixed(decimals);
}
