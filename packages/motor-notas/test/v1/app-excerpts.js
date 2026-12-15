// Trechos copiados literalmente de src/App.jsx da v1 (linhas 261-300, 302-373 e 375-439),
// sem alteração de lógica. Usados só como oráculo nos testes de paridade.
// Mudanças: `const x = (...) =>` virou `export const x = (...) =>` e os imports foram adicionados.
import { arredondar, calcMedia, calcMediaPorTipo, verificarAprovacao } from './calculations.js';
import { calcularMediaPersonalizada } from './formulaEvaluator.js';

export const calculateOverviewStats = (semestres) => {
  let somaSemestresPonderados = 0;
  let totalCreditos = 0;

  semestres.forEach((sem) => {
    const disciplinasValidas = (sem.disciplinas || []).filter(
      (disc) =>
        disc.mediaAtual !== null &&
        disc.mediaAtual !== undefined &&
        (disc.creditos || 0) > 0
    );

    if (disciplinasValidas.length === 0) {
      return;
    }

    const creditosSemestre = disciplinasValidas.reduce(
      (sum, disc) => sum + (disc.creditos || 0),
      0
    );

    if (creditosSemestre === 0) {
      return;
    }

    const mediaSemestre =
      disciplinasValidas.reduce(
        (sum, disc) => sum + disc.mediaAtual * (disc.creditos || 0),
        0
      ) / creditosSemestre;

    somaSemestresPonderados += mediaSemestre * creditosSemestre;
    totalCreditos += creditosSemestre;
  });

  return {
    mediaGeral: totalCreditos > 0 ? somaSemestresPonderados / totalCreditos : null,
    totalCreditos,
  };
};

export const calcularMediaDisciplinaAnual = (disc) => {
  const subdisciplinas = disc.subdisciplinas || [];
  const provasIntegradoras = disc.provas_integradoras || [];
  const escala = disc.config?.escala || 10;

  const pesoSubs = disc.config?.peso_subdisciplinas || 60;
  const pesoProvas = disc.config?.peso_provas_gerais || disc.config?.peso_provas_integradoras || 40;
  const pesoSubsDecimal = pesoSubs / 100;
  const pesoProvasDecimal = pesoProvas / 100;

  let somaNotasCreditos = 0;
  let totalCreditos = 0;
  let todasSubsTemNota = true;

  subdisciplinas.forEach((sub) => {
    if (sub.avaliacoes && sub.avaliacoes.length > 0) {
      const subConfig = sub.config || {};
      const resultadoSub = calcMedia(sub.avaliacoes, escala, {
        discardLowerAtividade: subConfig.descartar_menor_atividades || false,
        missingAsZero: false,
      });

      if (resultadoSub.media !== null) {
        somaNotasCreditos += resultadoSub.media * sub.creditos;
        totalCreditos += sub.creditos;
      } else {
        todasSubsTemNota = false;
      }
    } else {
      todasSubsTemNota = false;
    }
  });

  const mediaSubdisciplinas =
    todasSubsTemNota && totalCreditos > 0 ? somaNotasCreditos / totalCreditos : null;
  const parteSubdisciplinas =
    mediaSubdisciplinas !== null ? mediaSubdisciplinas * pesoSubsDecimal : null;

  const provasComNota = provasIntegradoras.filter((prova) => prova.nota !== null && prova.nota !== undefined);
  const mediaProvas =
    provasComNota.length > 0
      ? provasComNota.reduce((acc, prova) => acc + parseFloat(prova.nota), 0) / provasComNota.length
      : null;
  const parteProvas = mediaProvas !== null ? mediaProvas * pesoProvasDecimal : null;

  let mediaFinal = null;
  if (parteSubdisciplinas !== null && parteProvas !== null) {
    mediaFinal = parteSubdisciplinas + parteProvas;
  }

  const mediaArredondada = mediaFinal !== null ? arredondar(mediaFinal, 2) : null;

  return {
    ...disc,
    mediaAtual: mediaArredondada,
    status:
      mediaArredondada !== null && mediaArredondada >= 5.0
        ? 'aprovado'
        : mediaArredondada !== null
          ? 'reprovado'
          : 'pendente',
    detalhamentoCalculo: {
      passos: [
        `Subdisciplinas (${pesoSubs}%): ${
          mediaSubdisciplinas !== null ? mediaSubdisciplinas.toFixed(2) : '---'
        }`,
        `Provas Integradoras (${pesoProvas}%): ${mediaProvas !== null ? mediaProvas.toFixed(2) : '---'}`,
        `Média Final: ${mediaArredondada !== null ? mediaArredondada.toFixed(2) : '---'}`,
      ],
    },
  };
};

export const calcularMediasDisciplinas = (disciplinas) => {
  return disciplinas.map((disc) => {
    try {
      if (disc.tipo_disciplina === 'anual') {
        return calcularMediaDisciplinaAnual(disc);
      }

      if (!disc.avaliacoes || disc.avaliacoes.length === 0) {
        return {
          ...disc,
          dificuldade: disc.dificuldade || 'media',
          mediaAtual: null,
          status: 'pendente',
          detalhamentoCalculo: { passos: ['Nenhuma avaliação cadastrada'] },
          mediasPorTipo: null,
        };
      }

      const config = disc.config || {};
      let resultado;

      if (config.modo_calculo === 'personalizado') {
        resultado = calcularMediaPersonalizada(disc.avaliacoes || [], config.formula_personalizada || {});
      } else if (config.modo_calculo === 'por_tipo') {
        resultado = calcMediaPorTipo(disc.avaliacoes || [], config.escala || 10, {
          ...config,
          discardLowerAtividade: config.descartar_menor_atividades || false,
          missingAsZero: config.missing_as_zero || false,
        });
      } else {
        resultado = calcMedia(disc.avaliacoes || [], config.escala || 10, {
          discardLowerAtividade: config.descartar_menor_atividades || false,
          missingAsZero: config.missing_as_zero || false,
        });
      }

      const mediaArredondada =
        resultado.media !== null ? arredondar(resultado.media, config.arredondamento_decimais || 2) : null;

      const status = verificarAprovacao(
        mediaArredondada,
        config.regra_aprovacao || { limite: 5.0, tipo: '>=' }
      );

      return {
        ...disc,
        dificuldade: disc.dificuldade || 'media',
        mediaAtual: mediaArredondada,
        status,
        detalhamentoCalculo: resultado.detalhamento,
        mediasPorTipo: resultado.mediasPorTipo,
      };
    } catch (error) {
      console.error('Erro ao calcular média da disciplina:', disc.nome, error);
      return {
        ...disc,
        dificuldade: disc.dificuldade || 'media',
        mediaAtual: null,
        status: 'erro',
        detalhamentoCalculo: { passos: ['Erro no cálculo: ' + error.message] },
        mediasPorTipo: null,
      };
    }
  });
};
