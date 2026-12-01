export type GradeLevel = 'Junior' | 'Middle' | 'Senior' | 'Lead';

export type WorkFormat = 'Remote' | 'Hybrid' | 'Office';

export type AlgorithmType = 'content' | 'collaborative' | 'hybrid';

export type SpecialistSource = 'Внутрішній резерв' | 'Зовнішній кандидат' | 'Проєктна ротація';

export interface Specialist {
  specialist_id: number;
  full_name: string;
  department: string;
  specialization: string;
  skills: string[];
  grade: GradeLevel;
  experience_years: number;
  work_format: WorkFormat;
  source: SpecialistSource;
  summary: string;
}

export interface Position {
  position_id: number;
  title: string;
  department: string;
  specialization: string;
  required_skills: string[];
  grade: GradeLevel;
  work_format: WorkFormat;
  description: string;
}

export interface Interaction {
  position_id: number;
  specialist_id: number;
  rating: number;
  evaluator_role: string;
  timestamp: string;
}

export interface DatasetBundle {
  id: 'demo' | 'extended' | 'custom';
  name: string;
  description: string;
  positions: Position[];
  specialists: Specialist[];
  interactions: Interaction[];
}

export interface RecommendationParams {
  algorithm: AlgorithmType;
  alpha: number;
  k: number;
  hideRated?: boolean;
  beta1?: number;
  beta2?: number;
  beta3?: number;
}

export interface RecommendationItem {
  rank: number;
  specialist: Specialist;
  finalScore: number;
  predictedRating: number;
  contentScore: number;
  collabScore: number;
  collabPredictedRating: number;
  textSimilarity: number;
  gradeMatch: number;
  formatMatch: number;
  matchedSkills: string[];
  missingSkills: string[];
  isColdStart: boolean;
  effectiveAlpha: number;
  collabSupportCount: number;
  alreadyRated: boolean;
  existingRating?: number;
  explanation: string;
}

export interface RecommendationResponse {
  position: Position;
  algorithm: AlgorithmType;
  alpha: number;
  k: number;
  inferenceTimeMs: number;
  totalSpecialistsEvaluated: number;
  coldStartCount: number;
  items: RecommendationItem[];
  notice?: string;
}

export interface ModelMetrics {
  algorithm: AlgorithmType;
  label: string;
  mae: number;
  rmse: number;
  precisionAt5: number;
  recallAt5: number;
  ndcgAt5: number;
  avgInferenceMs: number;
  evaluatedUsers: number;
  evaluatedRatings: number;
}

export interface AlphaSweepPoint {
  alpha: number;
  valMae: number;
  valRmse: number;
  valPrecisionAt5: number;
  valRecallAt5: number;
  valNdcgAt5: number;
}

export interface ScenarioResult {
  code: 'А' | 'Б' | 'В' | 'Г' | 'Д';
  name: string;
  conditions: string;
  goal: string;
  bestModel: string;
  hybridRmse: number;
  hybridPrecisionAt5: number;
  hybridRecallAt5: number;
  contentPrecisionAt5: number;
  collabPrecisionAt5: number;
  summary: string;
}

export interface FunctionalTestResult {
  id: number;
  scenario: string;
  expected: string;
  actual: string;
  passed: boolean;
  durationMs: number;
}

export interface ExperimentReport {
  seed: number;
  datasetId: string;
  datasetName: string;
  trainCount: number;
  valCount: number;
  testCount: number;
  sparsityPercent: number;
  optimalAlpha: number;
  modelComparison: ModelMetrics[];
  alphaSweep: AlphaSweepPoint[];
  scenarios: ScenarioResult[];
  functionalTests: FunctionalTestResult[];
  timestamp: string;
}
