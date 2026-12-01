import { normalizeSkill, normalizeSkillsList } from './datasets.ts';
import {
  GradeLevel,
  Interaction,
  Position,
  RecommendationItem,
  RecommendationParams,
  RecommendationResponse,
  Specialist,
  WorkFormat,
} from './types.ts';

const GRADE_ORDER: Record<GradeLevel, number> = {
  Junior: 0,
  Middle: 1,
  Senior: 2,
  Lead: 3,
};

const STOP_WORDS = new Set([
  'та', 'і', 'й', 'в', 'у', 'на', 'з', 'із', 'до', 'для', 'по', 'від', 'про', 'або', 'як',
  'and', 'or', 'the', 'of', 'to', 'in', 'for', 'with', 'a', 'an', 'on', 'by',
]);

export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#/.\s-]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return cleaned;
}

export function buildPositionTokens(pos: Position): string[] {
  const normSkills = normalizeSkillsList(pos.required_skills);
  // Repeat normalized skill tokens to emphasize structured technical competencies over prose noise
  const skillTokens: string[] = [];
  for (const sk of normSkills) {
    skillTokens.push(sk, sk, sk);
    for (const part of sk.split(/\s+/)) {
      if (part !== sk && part.length >= 2) skillTokens.push(part);
    }
  }
  const specTokens = tokenizeText(pos.specialization);
  const titleTokens = tokenizeText(pos.title);
  const descTokens = tokenizeText(pos.description);
  return [...skillTokens, ...specTokens, ...specTokens, ...titleTokens, ...descTokens];
}

export function buildSpecialistTokens(spec: Specialist): string[] {
  const normSkills = normalizeSkillsList(spec.skills);
  const skillTokens: string[] = [];
  for (const sk of normSkills) {
    skillTokens.push(sk, sk, sk);
    for (const part of sk.split(/\s+/)) {
      if (part !== sk && part.length >= 2) skillTokens.push(part);
    }
  }
  const specTokens = tokenizeText(spec.specialization);
  const sumTokens = tokenizeText(spec.summary);
  return [...skillTokens, ...specTokens, ...specTokens, ...sumTokens];
}

export function cosineSimilarity(vecA: Map<string, number>, vecB: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, valA] of vecA.entries()) {
    normA += valA * valA;
    const valB = vecB.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  for (const valB of vecB.values()) {
    normB += valB * valB;
  }
  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

export function matchGradeScore(required: GradeLevel, candidate: GradeLevel): number {
  const diff = Math.abs(GRADE_ORDER[required] - GRADE_ORDER[candidate]);
  if (diff === 0) return 1.0;
  if (diff === 1) return GRADE_ORDER[candidate] > GRADE_ORDER[required] ? 0.75 : 0.65;
  if (diff === 2) return 0.3;
  return 0.1;
}

export function matchFormatScore(required: WorkFormat, candidate: WorkFormat): number {
  if (required === candidate) return 1.0;
  if (required === 'Hybrid' || candidate === 'Hybrid') return 0.65;
  return 0.25;
}

export class ContentBasedRecommender {
  private idf: Map<string, number> = new Map();
  private specialistVectors: Map<number, Map<string, number>> = new Map();
  private specialistsMap: Map<number, Specialist> = new Map();

  fit(specialists: Specialist[], positions: Position[]): void {
    this.idf.clear();
    this.specialistVectors.clear();
    this.specialistsMap.clear();

    const docs: Array<{ id: string; tokens: string[] }> = [];
    for (const s of specialists) {
      this.specialistsMap.set(s.specialist_id, s);
      docs.push({ id: `s:${s.specialist_id}`, tokens: buildSpecialistTokens(s) });
    }
    for (const p of positions) {
      docs.push({ id: `p:${p.position_id}`, tokens: buildPositionTokens(p) });
    }

    const totalDocs = Math.max(1, docs.length);
    const df = new Map<string, number>();

    for (const doc of docs) {
      const unique = new Set(doc.tokens);
      for (const term of unique) {
        df.set(term, (df.get(term) ?? 0) + 1);
      }
    }

    for (const [term, count] of df.entries()) {
      this.idf.set(term, Math.log((totalDocs + 1) / (count + 1)) + 1);
    }

    for (const s of specialists) {
      const tokens = buildSpecialistTokens(s);
      this.specialistVectors.set(s.specialist_id, this.vectorize(tokens));
    }
  }

  vectorize(tokens: string[]): Map<string, number> {
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    const len = Math.max(1, tokens.length);
    let sqNorm = 0;

    for (const [term, count] of tf.entries()) {
      const idfVal = this.idf.get(term) ?? Math.log(10);
      const weight = (count / len) * idfVal;
      vec.set(term, weight);
      sqNorm += weight * weight;
    }

    if (sqNorm > 0) {
      const invNorm = 1 / Math.sqrt(sqNorm);
      for (const [term, val] of vec.entries()) {
        vec.set(term, val * invNorm);
      }
    }
    return vec;
  }

  score(
    position: Position,
    specialist: Specialist,
    beta1 = 0.65,
    beta2 = 0.2,
    beta3 = 0.15
  ): {
    total: number;
    textSim: number;
    gradeMatch: number;
    formatMatch: number;
    matchedSkills: string[];
    missingSkills: string[];
  } {
    const posVec = this.vectorize(buildPositionTokens(position));
    const specVec = this.specialistVectors.get(specialist.specialist_id) ?? this.vectorize(buildSpecialistTokens(specialist));

    const textSim = cosineSimilarity(posVec, specVec);
    const gradeMatch = matchGradeScore(position.grade, specialist.grade);
    const formatMatch = matchFormatScore(position.work_format, specialist.work_format);

    const specNormSet = new Set(specialist.skills.map(normalizeSkill));
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    for (const req of position.required_skills) {
      if (specNormSet.has(normalizeSkill(req))) {
        matchedSkills.push(req);
      } else {
        missingSkills.push(req);
      }
    }

    const total = Math.max(0, Math.min(1, beta1 * textSim + beta2 * gradeMatch + beta3 * formatMatch));
    return { total, textSim, gradeMatch, formatMatch, matchedSkills, missingSkills };
  }
}

export class CollaborativeRecommender {
  // Position -> Specialist -> Rating
  private posRatings: Map<number, Map<number, number>> = new Map();
  // Specialist -> Position -> Rating
  private specRatings: Map<number, Map<number, number>> = new Map();
  private specMeans: Map<number, number> = new Map();
  private posMeans: Map<number, number> = new Map();
  private globalMean = 3.0;
  // Specialist-to-Specialist similarity matrix
  private itemSim: Map<number, Map<number, number>> = new Map();

  fit(interactions: Interaction[]): void {
    this.posRatings.clear();
    this.specRatings.clear();
    this.specMeans.clear();
    this.posMeans.clear();
    this.itemSim.clear();

    if (interactions.length === 0) {
      this.globalMean = 3.0;
      return;
    }

    let sumAll = 0;
    for (const inter of interactions) {
      sumAll += inter.rating;
      if (!this.posRatings.has(inter.position_id)) {
        this.posRatings.set(inter.position_id, new Map());
      }
      this.posRatings.get(inter.position_id)!.set(inter.specialist_id, inter.rating);

      if (!this.specRatings.has(inter.specialist_id)) {
        this.specRatings.set(inter.specialist_id, new Map());
      }
      this.specRatings.get(inter.specialist_id)!.set(inter.position_id, inter.rating);
    }

    this.globalMean = sumAll / interactions.length;

    for (const [specId, ratings] of this.specRatings.entries()) {
      let s = 0;
      for (const r of ratings.values()) s += r;
      this.specMeans.set(specId, s / ratings.size);
    }

    for (const [posId, ratings] of this.posRatings.entries()) {
      let s = 0;
      for (const r of ratings.values()) s += r;
      this.posMeans.set(posId, s / ratings.size);
    }

    const specialistIds = Array.from(this.specRatings.keys());
    for (let i = 0; i < specialistIds.length; i++) {
      const idA = specialistIds[i];
      const mapA = this.specRatings.get(idA)!;
      const meanA = this.specMeans.get(idA) ?? this.globalMean;

      for (let j = i + 1; j < specialistIds.length; j++) {
        const idB = specialistIds[j];
        const mapB = this.specRatings.get(idB)!;
        const meanB = this.specMeans.get(idB) ?? this.globalMean;

        let num = 0;
        let denA = 0;
        let denB = 0;
        let common = 0;

        for (const [posId, rA] of mapA.entries()) {
          const rB = mapB.get(posId);
          if (rB !== undefined) {
            common++;
            const dA = rA - meanA;
            const dB = rB - meanB;
            num += dA * dB;
            denA += dA * dA;
            denB += dB * dB;
          }
        }

        if (common > 0) {
          let sim = 0;
          if (denA > 1e-9 && denB > 1e-9) {
            sim = num / (Math.sqrt(denA) * Math.sqrt(denB));
          } else {
            // Fallback to raw cosine similarity when variance is zero
            let rawNum = 0;
            let rawA = 0;
            let rawB = 0;
            for (const [posId, rA] of mapA.entries()) {
              const rB = mapB.get(posId);
              if (rB !== undefined) {
                rawNum += rA * rB;
                rawA += rA * rA;
                rawB += rB * rB;
              }
            }
            sim = rawA > 0 && rawB > 0 ? rawNum / (Math.sqrt(rawA) * Math.sqrt(rawB)) : 0;
          }
          // Shrinkage regularization to avoid noisy 1-item overlaps dominating
          const shrunk = sim * (common / (common + 1.5));
          if (!this.itemSim.has(idA)) this.itemSim.set(idA, new Map());
          if (!this.itemSim.has(idB)) this.itemSim.set(idB, new Map());
          this.itemSim.get(idA)!.set(idB, shrunk);
          this.itemSim.get(idB)!.set(idA, shrunk);
        }
      }
    }
  }

  predict(
    positionId: number,
    specialistId: number
  ): {
    predictedRating: number;
    normalizedScore: number;
    supportCount: number;
    isColdStart: boolean;
  } {
    const evaluatedForPos = this.posRatings.get(positionId);
    const specHistory = this.specRatings.get(specialistId);

    if (!evaluatedForPos || evaluatedForPos.size === 0 || !specHistory || specHistory.size === 0) {
      const fallback = this.specMeans.get(specialistId) ?? this.posMeans.get(positionId) ?? this.globalMean;
      const clamped = Math.max(1, Math.min(5, fallback));
      return {
        predictedRating: clamped,
        normalizedScore: (clamped - 1) / 4,
        supportCount: 0,
        isColdStart: true,
      };
    }

    const simMap = this.itemSim.get(specialistId);
    const targetMean = this.specMeans.get(specialistId) ?? this.globalMean;

    let weightedSum = 0;
    let absSimSum = 0;
    let supportCount = 0;

    if (simMap) {
      // Top-N neighbors sorted by absolute similarity
      const neighbors: Array<{ otherId: number; sim: number; rating: number }> = [];
      for (const [otherSpecId, rating] of evaluatedForPos.entries()) {
        if (otherSpecId === specialistId) continue;
        const sim = simMap.get(otherSpecId);
        if (sim !== undefined && Math.abs(sim) > 1e-4) {
          neighbors.push({ otherId: otherSpecId, sim, rating });
        }
      }
      neighbors.sort((a, b) => Math.abs(b.sim) - Math.abs(a.sim));

      for (const nb of neighbors.slice(0, 10)) {
        const nbMean = this.specMeans.get(nb.otherId) ?? this.globalMean;
        weightedSum += nb.sim * (nb.rating - nbMean);
        absSimSum += Math.abs(nb.sim);
        supportCount++;
      }
    }

    if (absSimSum <= 1e-9 || supportCount === 0) {
      const fallback = targetMean;
      const clamped = Math.max(1, Math.min(5, fallback));
      return {
        predictedRating: clamped,
        normalizedScore: (clamped - 1) / 4,
        supportCount: 0,
        isColdStart: specHistory.size === 0,
      };
    }

    const rawPred = targetMean + weightedSum / absSimSum;
    const clamped = Math.max(1, Math.min(5, rawPred));
    return {
      predictedRating: clamped,
      normalizedScore: (clamped - 1) / 4,
      supportCount,
      isColdStart: false,
    };
  }
}

export class HybridRecommendationService {
  private contentModel = new ContentBasedRecommender();
  private collabModel = new CollaborativeRecommender();
  private specialists: Specialist[] = [];
  private positions: Position[] = [];
  private existingLookup: Map<string, number> = new Map();

  fit(specialists: Specialist[], positions: Position[], trainInteractions: Interaction[]): void {
    this.specialists = specialists;
    this.positions = positions;
    this.existingLookup.clear();
    for (const inter of trainInteractions) {
      this.existingLookup.set(`${inter.position_id}:${inter.specialist_id}`, inter.rating);
    }
    this.contentModel.fit(specialists, positions);
    this.collabModel.fit(trainInteractions);
  }

  scorePair(
    position: Position,
    specialist: Specialist,
    params: Pick<RecommendationParams, 'algorithm' | 'alpha' | 'beta1' | 'beta2' | 'beta3'>
  ): Omit<RecommendationItem, 'rank'> {
    const cRes = this.contentModel.score(
      position,
      specialist,
      params.beta1 ?? 0.65,
      params.beta2 ?? 0.2,
      params.beta3 ?? 0.15
    );
    const cfRes = this.collabModel.predict(position.position_id, specialist.specialist_id);

    let effectiveAlpha = params.alpha;
    if (params.algorithm === 'content') {
      effectiveAlpha = 1.0;
    } else if (params.algorithm === 'collaborative') {
      effectiveAlpha = 0.0;
    } else if (cfRes.isColdStart || cfRes.supportCount === 0) {
      // Automatic cold start fallback in hybrid mode
      effectiveAlpha = 1.0;
    }

    let finalScore = 0;
    if (params.algorithm === 'content') {
      finalScore = cRes.total;
    } else if (params.algorithm === 'collaborative') {
      finalScore = cfRes.normalizedScore;
    } else {
      finalScore = effectiveAlpha * cRes.total + (1 - effectiveAlpha) * cfRes.normalizedScore;
    }

    finalScore = Math.max(0, Math.min(1, finalScore));
    const predictedRating = Math.round((1 + 4 * finalScore) * 100) / 100;

    const existingRating = this.existingLookup.get(`${position.position_id}:${specialist.specialist_id}`);
    const alreadyRated = existingRating !== undefined;

    const skillRatio = `${cRes.matchedSkills.length}/${Math.max(1, position.required_skills.length)}`;
    const skillPart =
      cRes.matchedSkills.length > 0
        ? `Збіг ${skillRatio} навичок (${cRes.matchedSkills.slice(0, 4).join(', ')})`
        : 'Прямий збіг ключових навичок відсутній';
    const gradePart = cRes.gradeMatch >= 0.99 ? 'повна відповідність грейду' : cRes.gradeMatch >= 0.65 ? 'близький грейд' : 'відхилення за грейдом';
    const cfPart =
      cfRes.isColdStart || cfRes.supportCount === 0
        ? 'холодний старт (активовано контентний резерв α=1.0)'
        : `колаборативний прогноз ${cfRes.predictedRating.toFixed(2)}/5 (${cfRes.supportCount} сусідів)`;

    return {
      specialist,
      finalScore,
      predictedRating,
      contentScore: cRes.total,
      collabScore: cfRes.normalizedScore,
      collabPredictedRating: cfRes.predictedRating,
      textSimilarity: cRes.textSim,
      gradeMatch: cRes.gradeMatch,
      formatMatch: cRes.formatMatch,
      matchedSkills: cRes.matchedSkills,
      missingSkills: cRes.missingSkills,
      isColdStart: cfRes.isColdStart || cfRes.supportCount === 0,
      effectiveAlpha,
      collabSupportCount: cfRes.supportCount,
      alreadyRated,
      existingRating,
      explanation: `${skillPart}; ${gradePart}; ${cfPart}.`,
    };
  }

  recommend(position: Position, params: RecommendationParams): RecommendationResponse {
    const t0 = performance.now();

    if (this.specialists.length === 0) {
      return {
        position,
        algorithm: params.algorithm,
        alpha: params.alpha,
        k: params.k,
        inferenceTimeMs: 0,
        totalSpecialistsEvaluated: 0,
        coldStartCount: 0,
        items: [],
        notice: 'База фахівців порожня. Завантажте дані або оберіть демонстраційний набір.',
      };
    }

    const safeK = Math.max(1, Math.min(50, Math.floor(params.k || 5)));
    let scored = this.specialists.map((spec) => this.scorePair(position, spec, params));

    if (params.hideRated) {
      scored = scored.filter((item) => !item.alreadyRated);
    }

    scored.sort((a, b) => {
      if (Math.abs(b.finalScore - a.finalScore) > 1e-6) {
        return b.finalScore - a.finalScore;
      }
      return b.matchedSkills.length - a.matchedSkills.length;
    });

    const topItems: RecommendationItem[] = scored.slice(0, safeK).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));

    const coldStartCount = topItems.filter((i) => i.isColdStart).length;
    const elapsed = Math.round((performance.now() - t0) * 100) / 100;

    return {
      position,
      algorithm: params.algorithm,
      alpha: params.alpha,
      k: safeK,
      inferenceTimeMs: elapsed,
      totalSpecialistsEvaluated: scored.length,
      coldStartCount,
      items: topItems,
      notice: topItems.length === 0 ? 'Усіх кандидатів уже оцінено для цієї посади або критерії не дали збігів.' : undefined,
    };
  }

  getPositions(): Position[] {
    return this.positions;
  }

  getSpecialists(): Specialist[] {
    return this.specialists;
  }
}
