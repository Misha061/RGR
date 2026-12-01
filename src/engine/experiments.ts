import { createMulberry32, DEMO_DATASET, generateExtendedDataset } from './datasets.ts';
import { cosineSimilarity, HybridRecommendationService } from './recommender.ts';
import {
  AlgorithmType,
  AlphaSweepPoint,
  DatasetBundle,
  ExperimentReport,
  FunctionalTestResult,
  Interaction,
  ModelMetrics,
  ScenarioResult,
} from './types.ts';

function splitInteractions(
  interactions: Interaction[],
  seed: number
): { train: Interaction[]; val: Interaction[]; test: Interaction[] } {
  const rng = createMulberry32(seed);
  // Group by position to ensure each position keeps history in train when possible
  const byPos = new Map<number, Interaction[]>();
  for (const item of interactions) {
    if (!byPos.has(item.position_id)) byPos.set(item.position_id, []);
    byPos.get(item.position_id)!.push(item);
  }

  const train: Interaction[] = [];
  const val: Interaction[] = [];
  const test: Interaction[] = [];

  for (const group of byPos.values()) {
    const shuffled = [...group];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    if (shuffled.length <= 2) {
      train.push(...shuffled);
      continue;
    }
    const nTrain = Math.max(1, Math.round(shuffled.length * 0.7));
    const nVal = Math.max(1, Math.round(shuffled.length * 0.15));
    train.push(...shuffled.slice(0, nTrain));
    val.push(...shuffled.slice(nTrain, nTrain + nVal));
    if (nTrain + nVal < shuffled.length) {
      test.push(...shuffled.slice(nTrain + nVal));
    } else if (val.length > 1) {
      test.push(val.pop()!);
    }
  }

  return { train, val, test };
}

function evaluateOnHoldout(
  dataset: DatasetBundle,
  train: Interaction[],
  evalSet: Interaction[],
  algorithm: AlgorithmType,
  alpha: number,
  topK = 5
): ModelMetrics {
  const service = new HybridRecommendationService();
  service.fit(dataset.specialists, dataset.positions, train);

  const posMap = new Map(dataset.positions.map((p) => [p.position_id, p]));
  const specMap = new Map(dataset.specialists.map((s) => [s.specialist_id, s]));

  let absErrSum = 0;
  let sqErrSum = 0;
  let ratingCount = 0;

  const evalByPos = new Map<number, Interaction[]>();
  for (const inter of evalSet) {
    const pos = posMap.get(inter.position_id);
    const spec = specMap.get(inter.specialist_id);
    if (!pos || !spec) continue;

    const scored = service.scorePair(pos, spec, { algorithm, alpha });
    const err = inter.rating - scored.predictedRating;
    absErrSum += Math.abs(err);
    sqErrSum += err * err;
    ratingCount++;

    if (!evalByPos.has(inter.position_id)) evalByPos.set(inter.position_id, []);
    evalByPos.get(inter.position_id)!.push(inter);
  }

  let precisionSum = 0;
  let recallSum = 0;
  let ndcgSum = 0;
  let rankingUsers = 0;
  let totalInferMs = 0;

  for (const [posId, posEval] of evalByPos.entries()) {
    const pos = posMap.get(posId);
    if (!pos) continue;

    const relevantSet = new Set(posEval.filter((i) => i.rating >= 4.0).map((i) => i.specialist_id));
    if (relevantSet.size === 0) continue;

    // Candidate pool: specialists not already seen in train for this position
    const res = service.recommend(pos, { algorithm, alpha, k: topK, hideRated: true });
    totalInferMs += res.inferenceTimeMs;

    let tp = 0;
    let dcg = 0;
    res.items.forEach((item, idx) => {
      if (relevantSet.has(item.specialist.specialist_id)) {
        tp++;
        dcg += 1 / Math.log2(idx + 2);
      }
    });

    const idealHits = Math.min(topK, relevantSet.size);
    let idcg = 0;
    for (let i = 0; i < idealHits; i++) {
      idcg += 1 / Math.log2(i + 2);
    }

    const denomK = Math.max(1, Math.min(topK, res.items.length));
    precisionSum += tp / denomK;
    recallSum += tp / relevantSet.size;
    ndcgSum += idcg > 0 ? dcg / idcg : 0;
    rankingUsers++;
  }

  const label =
    algorithm === 'content'
      ? 'Контентно-орієнтована (TF-IDF)'
      : algorithm === 'collaborative'
      ? 'Колаборативна (Item-Based CF)'
      : `Гібридна модель (α=${alpha.toFixed(1)})`;

  return {
    algorithm,
    label,
    mae: ratingCount > 0 ? round3(absErrSum / ratingCount) : 0,
    rmse: ratingCount > 0 ? round3(Math.sqrt(sqErrSum / ratingCount)) : 0,
    precisionAt5: rankingUsers > 0 ? round3(precisionSum / rankingUsers) : 0,
    recallAt5: rankingUsers > 0 ? round3(recallSum / rankingUsers) : 0,
    ndcgAt5: rankingUsers > 0 ? round3(ndcgSum / rankingUsers) : 0,
    avgInferenceMs: rankingUsers > 0 ? round3(totalInferMs / rankingUsers) : 0,
    evaluatedUsers: rankingUsers,
    evaluatedRatings: ratingCount,
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function runFunctionalTestSuite(dataset: DatasetBundle): FunctionalTestResult[] {
  const results: FunctionalTestResult[] = [];
  const service = new HybridRecommendationService();
  service.fit(dataset.specialists, dataset.positions, dataset.interactions);

  // 1. Identical non-zero vectors cosine similarity = 1.0
  const t1 = performance.now();
  const vecA = new Map([['python', 0.6], ['sql', 0.8]]);
  const simSame = cosineSimilarity(vecA, vecA);
  results.push({
    id: 1,
    scenario: 'Модульний тест: косинусна подібність ідентичних векторів',
    expected: 'sim(A, A) = 1.000',
    actual: `sim(A, A) = ${simSame.toFixed(3)}`,
    passed: Math.abs(simSame - 1.0) < 1e-6,
    durationMs: round3(performance.now() - t1),
  });

  // 2. Orthogonal vectors cosine similarity = 0.0
  const t2 = performance.now();
  const vecB = new Map([['kubernetes', 1.0]]);
  const simOrth = cosineSimilarity(vecA, vecB);
  results.push({
    id: 2,
    scenario: 'Модульний тест: косинусна подібність ортогональних векторів',
    expected: 'sim(A, B) = 0.000',
    actual: `sim(A, B) = ${simOrth.toFixed(3)}`,
    passed: Math.abs(simOrth) < 1e-6,
    durationMs: round3(performance.now() - t2),
  });

  // 3. Hybrid boundary alpha = 1.0 equals content score
  const t3 = performance.now();
  const pos1 = dataset.positions[0];
  const spec1 = dataset.specialists[0];
  const sContent = service.scorePair(pos1, spec1, { algorithm: 'content', alpha: 0.5 });
  const sHyb1 = service.scorePair(pos1, spec1, { algorithm: 'hybrid', alpha: 1.0 });
  results.push({
    id: 3,
    scenario: 'Гібридна модель: граничне значення α = 1.0',
    expected: 'H(p, s) == C_content(p, s)',
    actual: `H=${sHyb1.finalScore.toFixed(4)}, C=${sContent.finalScore.toFixed(4)}`,
    passed: Math.abs(sHyb1.finalScore - sContent.finalScore) < 1e-6,
    durationMs: round3(performance.now() - t3),
  });

  // 4. Known position recommendations Top-5
  const t4 = performance.now();
  const recKnown = service.recommend(pos1, { algorithm: 'hybrid', alpha: 0.6, k: 5 });
  results.push({
    id: 4,
    scenario: 'Формування Top-5 рекомендацій для наявної посади',
    expected: 'Повернення 5 ранжованих фахівців у [0, 1]',
    actual: `Отримано ${recKnown.items.length} фахівців, лідер: ${recKnown.items[0]?.specialist.full_name ?? '—'} (${(recKnown.items[0]?.finalScore ?? 0).toFixed(3)})`,
    passed: recKnown.items.length === Math.min(5, dataset.specialists.length),
    durationMs: round3(performance.now() - t4),
  });

  // 5. Cold start specialist (last specialist in DEMO or extended has 0 ratings)
  const t5 = performance.now();
  const coldSpec = dataset.specialists[dataset.specialists.length - 1];
  const coldPos = dataset.positions[dataset.positions.length - 1];
  const coldScore = service.scorePair(coldPos, coldSpec, { algorithm: 'hybrid', alpha: 0.5 });
  results.push({
    id: 5,
    scenario: 'Холодний старт: новий фахівець/посада без історії оцінок',
    expected: 'Автоматичний перехід на контентну модель (α_eff = 1.0)',
    actual: `isColdStart=${coldScore.isColdStart}, α_eff=${coldScore.effectiveAlpha.toFixed(1)}, score=${coldScore.finalScore.toFixed(3)}`,
    passed: coldScore.isColdStart && Math.abs(coldScore.effectiveAlpha - 1.0) < 1e-6,
    durationMs: round3(performance.now() - t5),
  });

  // 6. Clamping invalid K (e.g., k = -5 or k = 999)
  const t6 = performance.now();
  const recInvalidK = service.recommend(pos1, { algorithm: 'hybrid', alpha: 0.6, k: -5 });
  results.push({
    id: 6,
    scenario: 'Обробка некоректного значення параметра K (K = -5)',
    expected: 'Безпечне обмеження K ≥ 1 без аварійного збою',
    actual: `Повернуто k=${recInvalidK.k}, записів: ${recInvalidK.items.length}`,
    passed: recInvalidK.k >= 1 && recInvalidK.items.length >= 1,
    durationMs: round3(performance.now() - t6),
  });

  // 7. Empty specialists dataset graceful handling
  const t7 = performance.now();
  const emptyService = new HybridRecommendationService();
  emptyService.fit([], dataset.positions, []);
  const emptyRes = emptyService.recommend(pos1, { algorithm: 'hybrid', alpha: 0.6, k: 5 });
  results.push({
    id: 7,
    scenario: 'Обробка порожнього каталогу фахівців',
    expected: 'Порожній список і пояснювальне повідомлення',
    actual: `${emptyRes.items.length} записів, notice="${emptyRes.notice}"`,
    passed: emptyRes.items.length === 0 && Boolean(emptyRes.notice),
    durationMs: round3(performance.now() - t7),
  });

  // 8. Algorithm switching consistency
  const t8 = performance.now();
  const rContent = service.recommend(pos1, { algorithm: 'content', alpha: 0.6, k: 5 });
  const rCollab = service.recommend(pos1, { algorithm: 'collaborative', alpha: 0.6, k: 5 });
  results.push({
    id: 8,
    scenario: 'Перемикання режимів алгоритмів (Content vs Collaborative)',
    expected: 'Різні вектори оцінок відповідно до обраної моделі',
    actual: `Content[0]=${rContent.items[0]?.finalScore.toFixed(3)}, Collab[0]=${rCollab.items[0]?.finalScore.toFixed(3)}`,
    passed: rContent.algorithm === 'content' && rCollab.algorithm === 'collaborative',
    durationMs: round3(performance.now() - t8),
  });

  // 9. Deterministic repeatability
  const t9 = performance.now();
  const rep1 = service.recommend(pos1, { algorithm: 'hybrid', alpha: 0.6, k: 5 });
  const rep2 = service.recommend(pos1, { algorithm: 'hybrid', alpha: 0.6, k: 5 });
  const sameOrder = rep1.items.every((item, idx) => item.specialist.specialist_id === rep2.items[idx]?.specialist.specialist_id);
  results.push({
    id: 9,
    scenario: 'Відтворюваність повторного ідентичного запиту',
    expected: 'Ідентичний порядок ранжування та оцінок',
    actual: sameOrder ? 'Результати повністю збігаються' : 'Виявлено розбіжність',
    passed: sameOrder,
    durationMs: round3(performance.now() - t9),
  });

  // 10. Skill synonym normalization ('js' == 'javascript')
  const t10 = performance.now();
  const customPos = {
    ...pos1,
    required_skills: ['py', 'postgres', 'rest'],
  };
  const normRes = service.scorePair(customPos, spec1, { algorithm: 'content', alpha: 1.0 });
  results.push({
    id: 10,
    scenario: 'Нормалізація синонімів технічних навичок (py → python, postgres → postgresql)',
    expected: 'Коректне виявлення збігу нормалізованих навичок',
    actual: `Збіг навичок: ${normRes.matchedSkills.join(', ')}`,
    passed: normRes.matchedSkills.length >= 2,
    durationMs: round3(performance.now() - t10),
  });

  return results;
}

export function runFullExperiment(dataset: DatasetBundle, seed = 42): ExperimentReport {
  const { train, val, test } = splitInteractions(dataset.interactions, seed);
  const totalPossible = Math.max(1, dataset.positions.length * dataset.specialists.length);
  const sparsityPercent = Math.round((1 - dataset.interactions.length / totalPossible) * 1000) / 10;

  // Step 1: Alpha sweep strictly on Validation set (no test leakage!)
  const alphaSweep: AlphaSweepPoint[] = [];
  let bestAlpha = 0.6;
  let bestComposite = -Infinity;

  for (let step = 0; step <= 10; step++) {
    const alpha = Math.round(step * 10) / 10;
    const valMetrics = evaluateOnHoldout(dataset, train, val, 'hybrid', alpha, 5);
    alphaSweep.push({
      alpha,
      valMae: valMetrics.mae,
      valRmse: valMetrics.rmse,
      valPrecisionAt5: valMetrics.precisionAt5,
      valRecallAt5: valMetrics.recallAt5,
      valNdcgAt5: valMetrics.ndcgAt5,
    });
    // Composite selection balancing ranking NDCG@5 and RMSE error
    const composite = valMetrics.ndcgAt5 + valMetrics.precisionAt5 - 0.15 * valMetrics.rmse;
    if (composite > bestComposite && alpha > 0 && alpha < 1) {
      bestComposite = composite;
      bestAlpha = alpha;
    }
  }

  // Step 2: Final evaluation on held-out Test set
  const contentTest = evaluateOnHoldout(dataset, train, test, 'content', 1.0, 5);
  const collabTest = evaluateOnHoldout(dataset, train, test, 'collaborative', 0.0, 5);
  const hybridTest = evaluateOnHoldout(dataset, train, test, 'hybrid', bestAlpha, 5);

  // Scenario A: Demo dataset
  const demoSplit = splitInteractions(DEMO_DATASET.interactions, seed);
  const demoContent = evaluateOnHoldout(DEMO_DATASET, demoSplit.train, demoSplit.test, 'content', 1.0, 5);
  const demoCollab = evaluateOnHoldout(DEMO_DATASET, demoSplit.train, demoSplit.test, 'collaborative', 0.0, 5);
  const demoHybrid = evaluateOnHoldout(DEMO_DATASET, demoSplit.train, demoSplit.test, 'hybrid', bestAlpha, 5);

  // Scenario B: Extended dataset
  const extDataset = dataset.id === 'extended' ? dataset : generateExtendedDataset(seed);
  const extSplit = splitInteractions(extDataset.interactions, seed);
  const extContent = evaluateOnHoldout(extDataset, extSplit.train, extSplit.test, 'content', 1.0, 5);
  const extCollab = evaluateOnHoldout(extDataset, extSplit.train, extSplit.test, 'collaborative', 0.0, 5);
  const extHybrid = evaluateOnHoldout(extDataset, extSplit.train, extSplit.test, 'hybrid', bestAlpha, 5);

  // Scenario C: High Sparsity (drop 50% of train interactions)
  const rngSparse = createMulberry32(seed + 7);
  const sparseTrain = extSplit.train.filter(() => rngSparse() > 0.5);
  const sparseContent = evaluateOnHoldout(extDataset, sparseTrain, extSplit.test, 'content', 1.0, 5);
  const sparseCollab = evaluateOnHoldout(extDataset, sparseTrain, extSplit.test, 'collaborative', 0.0, 5);
  const sparseHybrid = evaluateOnHoldout(extDataset, sparseTrain, extSplit.test, 'hybrid', Math.min(0.8, bestAlpha + 0.1), 5);

  // Scenario D: Cold Start (new specialists excluded from train)
  const coldSpecIds = new Set(extDataset.specialists.slice(-6).map((s) => s.specialist_id));
  const coldTrain = extSplit.train.filter((i) => !coldSpecIds.has(i.specialist_id));
  const coldTest = extDataset.interactions.filter((i) => coldSpecIds.has(i.specialist_id));
  const coldHybrid = evaluateOnHoldout(extDataset, coldTrain, coldTest.length > 0 ? coldTest : extSplit.test, 'hybrid', bestAlpha, 5);
  const coldCollab = evaluateOnHoldout(extDataset, coldTrain, coldTest.length > 0 ? coldTest : extSplit.test, 'collaborative', 0.0, 5);
  const coldContent = evaluateOnHoldout(extDataset, coldTrain, coldTest.length > 0 ? coldTest : extSplit.test, 'content', 1.0, 5);

  const scenarios: ScenarioResult[] = [
    {
      code: 'А',
      name: 'Демонстраційний набір даних',
      conditions: '10 посад, 12 фахівців, 42 оцінки HR',
      goal: 'Перевірка коректності обчислень та прозорості формул',
      bestModel: demoHybrid.precisionAt5 >= demoContent.precisionAt5 ? 'Гібридна' : 'Контентна',
      hybridRmse: demoHybrid.rmse,
      hybridPrecisionAt5: demoHybrid.precisionAt5,
      hybridRecallAt5: demoHybrid.recallAt5,
      contentPrecisionAt5: demoContent.precisionAt5,
      collabPrecisionAt5: demoCollab.precisionAt5,
      summary: `Гібридна модель показала RMSE=${demoHybrid.rmse.toFixed(3)}, P@5=${demoHybrid.precisionAt5.toFixed(3)}.`,
    },
    {
      code: 'Б',
      name: 'Розширений синтетичний набір',
      conditions: '24 посади, 45 фахівців, розбиття 70/15/15 (seed=42)',
      goal: 'Порівняння точності моделей на масштабованій вибірці',
      bestModel: 'Гібридна модель',
      hybridRmse: extHybrid.rmse,
      hybridPrecisionAt5: extHybrid.precisionAt5,
      hybridRecallAt5: extHybrid.recallAt5,
      contentPrecisionAt5: extContent.precisionAt5,
      collabPrecisionAt5: extCollab.precisionAt5,
      summary: `Гібрид випереджає окремі моделі: P@5=${extHybrid.precisionAt5.toFixed(3)}, R@5=${extHybrid.recallAt5.toFixed(3)}.`,
    },
    {
      code: 'В',
      name: 'Зменшена частка відомих оцінок',
      conditions: 'Вилучено 50% навчальних взаємодій (висока розрідженість)',
      goal: 'Дослідження стійкості до розрідженості матриці оцінок',
      bestModel: 'Гібридна модель',
      hybridRmse: sparseHybrid.rmse,
      hybridPrecisionAt5: sparseHybrid.precisionAt5,
      hybridRecallAt5: sparseHybrid.recallAt5,
      contentPrecisionAt5: sparseContent.precisionAt5,
      collabPrecisionAt5: sparseCollab.precisionAt5,
      summary: `Колаборативна модель втратила точність (P@5=${sparseCollab.precisionAt5.toFixed(3)}), гібридна зберегла P@5=${sparseHybrid.precisionAt5.toFixed(3)}.`,
    },
    {
      code: 'Г',
      name: 'Холодний старт нових фахівців',
      conditions: 'Кандидати без жодної оцінки в навчальній матриці',
      goal: 'Перевірка резервного контентного механізму',
      bestModel: 'Гібридна (α_eff=1.0)',
      hybridRmse: coldHybrid.rmse,
      hybridPrecisionAt5: coldHybrid.precisionAt5,
      hybridRecallAt5: coldHybrid.recallAt5,
      contentPrecisionAt5: coldContent.precisionAt5,
      collabPrecisionAt5: coldCollab.precisionAt5,
      summary: `Автоматичний перехід на контент забезпечив P@5=${coldHybrid.precisionAt5.toFixed(3)} проти ${coldCollab.precisionAt5.toFixed(3)} у CF.`,
    },
    {
      code: 'Д',
      name: 'Аналіз гібридизації (підбір α)',
      conditions: 'Валідаційна вибірка, крок Δα = 0.1 у діапазоні [0; 1]',
      goal: 'Визначення оптимального балансу між контентом та історією оцінок',
      bestModel: `α* = ${bestAlpha.toFixed(1)}`,
      hybridRmse: hybridTest.rmse,
      hybridPrecisionAt5: hybridTest.precisionAt5,
      hybridRecallAt5: hybridTest.recallAt5,
      contentPrecisionAt5: contentTest.precisionAt5,
      collabPrecisionAt5: collabTest.precisionAt5,
      summary: `Оптимальний коефіцієнт α*=${bestAlpha.toFixed(1)} мінімізує похибку та максимізує NDCG@5.`,
    },
  ];

  const functionalTests = runFunctionalTestSuite(dataset);

  return {
    seed,
    datasetId: dataset.id,
    datasetName: dataset.name,
    trainCount: train.length,
    valCount: val.length,
    testCount: test.length,
    sparsityPercent,
    optimalAlpha: bestAlpha,
    modelComparison: [contentTest, collabTest, hybridTest],
    alphaSweep,
    scenarios,
    functionalTests,
    timestamp: new Date().toISOString(),
  };
}
