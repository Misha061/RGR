import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import {
  AlgorithmType,
  GradeLevel,
  Position,
  RecommendationItem,
  RecommendationResponse,
  WorkFormat,
} from '../engine/types.ts';

interface WorkbenchViewProps {
  positions: Position[];
  selectedPositionId: number;
  onSelectPosition: (id: number) => void;
  algorithm: AlgorithmType;
  onChangeAlgorithm: (alg: AlgorithmType) => void;
  alpha: number;
  onChangeAlpha: (val: number) => void;
  topK: number;
  onChangeTopK: (k: number) => void;
  hideRated: boolean;
  onChangeHideRated: (hide: boolean) => void;
  recommendation: RecommendationResponse | null;
  loading: boolean;
  onSubmitRating: (positionId: number, specialistId: number, rating: number) => Promise<void>;
  onRunCustomRole: (custom: {
    title: string;
    department: string;
    specialization: string;
    required_skills: string[];
    grade: GradeLevel;
    work_format: WorkFormat;
    description: string;
  }) => Promise<void>;
}

export const WorkbenchView: React.FC<WorkbenchViewProps> = ({
  positions,
  selectedPositionId,
  onSelectPosition,
  algorithm,
  onChangeAlgorithm,
  alpha,
  onChangeAlpha,
  topK,
  onChangeTopK,
  hideRated,
  onChangeHideRated,
  recommendation,
  loading,
  onSubmitRating,
  onRunCustomRole,
}) => {
  const [selectedRankIdx, setSelectedRankIdx] = useState(0);
  const [customMode, setCustomMode] = useState(false);
  const [customTitle, setCustomTitle] = useState('Tech Lead Backend (FinTech)');
  const [customSpec, setCustomSpec] = useState('Backend Engineering');
  const [customSkills, setCustomSkills] = useState('Python, FastAPI, PostgreSQL, Docker, Kubernetes');
  const [customGrade, setCustomGrade] = useState<GradeLevel>('Senior');
  const [customFormat, setCustomFormat] = useState<WorkFormat>('Remote');
  const [ratingDraft, setRatingDraft] = useState<number>(4.5);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingSavedMsg, setRatingSavedMsg] = useState<string | null>(null);

  const items = recommendation?.items ?? [];
  const activeItem: RecommendationItem | undefined = items[selectedRankIdx] ?? items[0];

  const handleSaveRating = async () => {
    if (!recommendation || !activeItem) return;
    setSavingRating(true);
    setRatingSavedMsg(null);
    try {
      await onSubmitRating(recommendation.position.position_id, activeItem.specialist.specialist_id, ratingDraft);
      setRatingSavedMsg(`Оцінку ${ratingDraft.toFixed(1)} збережено в матриці`);
    } finally {
      setSavingRating(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onRunCustomRole({
      title: customTitle.trim() || 'Нова проєктна роль',
      department: 'Проєктний офіс організації',
      specialization: customSpec,
      required_skills: customSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      grade: customGrade,
      work_format: customFormat,
      description: `Запит на підбір фахівця рівня ${customGrade} (${customFormat}).`,
    });
    setSelectedRankIdx(0);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Налаштування запиту на підбір фахівців</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Оберіть відкриту позицію організації або сформуйте власний профіль вимог
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setCustomMode(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !customMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Посада з каталогу
            </button>
            <button
              type="button"
              onClick={() => setCustomMode(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                customMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Довільний запит ролі
            </button>
          </div>
        </div>

        {!customMode ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
            <div className="lg:col-span-5">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Цільова посада / проєктна роль</label>
              <select
                value={selectedPositionId}
                onChange={(e) => {
                  onSelectPosition(Number(e.target.value));
                  setSelectedRankIdx(0);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {positions.map((pos) => (
                  <option key={pos.position_id} value={pos.position_id}>
                    #{pos.position_id} · {pos.title} ({pos.grade}, {pos.work_format})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Алгоритм рекомендації</label>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'hybrid', label: 'Гібрид' },
                    { id: 'content', label: 'Контент' },
                    { id: 'collaborative', label: 'CF' },
                  ] as Array<{ id: AlgorithmType; label: string }>
                ).map((alg) => (
                  <button
                    key={alg.id}
                    type="button"
                    onClick={() => {
                      onChangeAlgorithm(alg.id);
                      setSelectedRankIdx(0);
                    }}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      algorithm === alg.id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {alg.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
                <span>Вага контенту α</span>
                <span className="font-mono tabular-nums text-slate-900">{alpha.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={algorithm !== 'hybrid'}
                value={alpha}
                onChange={(e) => onChangeAlpha(Number(e.target.value))}
                className="w-full accent-blue-700 disabled:opacity-40 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                <span>CF (0.0)</span>
                <span>Content (1.0)</span>
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col justify-between">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Кількість Top-K</label>
                <select
                  value={topK}
                  onChange={(e) => onChangeTopK(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {[3, 5, 8, 12].map((n) => (
                    <option key={n} value={n}>
                      Top-{n} кандидатів
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-4">
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">Назва проєктної ролі</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">Необхідні навички (через кому)</label>
              <input
                type="text"
                value={customSkills}
                onChange={(e) => setCustomSkills(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Грейд</label>
              <select
                value={customGrade}
                onChange={(e) => setCustomGrade(e.target.value as GradeLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {(['Junior', 'Middle', 'Senior', 'Lead'] as GradeLevel[]).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Підібрати
              </button>
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">Напрямок спеціалізації</label>
              <select
                value={customSpec}
                onChange={(e) => setCustomSpec(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {['Backend Engineering', 'Frontend & UI', 'Data & Analytics', 'Quality Assurance', 'DevOps & Security'].map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Формат роботи</label>
              <select
                value={customFormat}
                onChange={(e) => setCustomFormat(e.target.value as WorkFormat)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {(['Remote', 'Hybrid', 'Office'] as WorkFormat[]).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </form>
        )}

        {recommendation && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span>Посада #{recommendation.position.position_id}</span>
                <span aria-hidden="true">·</span>
                <span>{recommendation.position.department}</span>
                <span aria-hidden="true">·</span>
                <span>{recommendation.position.grade}</span>
                <span aria-hidden="true">·</span>
                <span>{recommendation.position.work_format}</span>
              </div>
              <div className="text-sm text-slate-700">
                <span className="font-medium text-slate-900">Вимоги:</span>{' '}
                {recommendation.position.required_skills.join(' · ')}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideRated}
                onChange={(e) => onChangeHideRated(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Приховати вже оцінених кандидатів</span>
            </label>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">
                Рекомендовані фахівці ({items.length})
              </h3>
            </div>
            {recommendation && (
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Час: {recommendation.inferenceTimeMs.toFixed(2)} мс · Без історії: {recommendation.coldStartCount}
              </div>
            )}
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-800">Немає доступних рекомендацій</p>
              <p className="text-xs text-slate-500">{recommendation?.notice ?? 'Змініть параметри фільтрації або завантажте дані.'}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item, idx) => {
                const isSelected = activeItem?.specialist.specialist_id === item.specialist.specialist_id;
                return (
                  <button
                    key={item.specialist.specialist_id}
                    type="button"
                    onClick={() => {
                      setSelectedRankIdx(idx);
                      setRatingDraft(item.existingRating ?? Math.round(item.predictedRating * 2) / 2);
                      setRatingSavedMsg(null);
                    }}
                    className={`w-full text-left px-5 py-4 transition-colors flex items-start justify-between gap-4 ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-semibold shrink-0 mt-0.5 ${
                          idx === 0 ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.specialist.full_name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span>{item.specialist.specialization}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.specialist.grade}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.specialist.experience_years} р. досвіду</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.specialist.work_format}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.specialist.source}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{item.explanation}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-lg font-mono font-semibold text-blue-700 tabular-nums">
                        {(item.finalScore * 100).toFixed(1)}%
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        Прогноз: {item.predictedRating.toFixed(2)}/5
                      </div>
                      {item.isColdStart && (
                        <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                          Холодний старт
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          {activeItem ? (
            <>
              <div className="pb-4 border-b border-slate-200">
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <span>Декомпозиція оцінки</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">ID {activeItem.specialist.specialist_id}</span>
                  {activeItem.alreadyRated && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-medium">Оцінка HR: {activeItem.existingRating?.toFixed(1)}/5</span>
                    </>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-1">
                  {activeItem.specialist.full_name}
                </h3>
                <p className="text-xs text-slate-600 mt-1">{activeItem.specialist.summary}</p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    label: `Гібридна оцінка H(p, s) [α_eff = ${activeItem.effectiveAlpha.toFixed(2)}]`,
                    val: activeItem.finalScore,
                    color: 'bg-blue-700',
                  },
                  {
                    label: 'Контентна складова C(p, s)',
                    val: activeItem.contentScore,
                    color: 'bg-sky-600',
                  },
                  {
                    label: 'Текстова схожість TF-IDF (sim_text)',
                    val: activeItem.textSimilarity,
                    color: 'bg-teal-600',
                  },
                  {
                    label: 'Відповідність грейду (match_grade)',
                    val: activeItem.gradeMatch,
                    color: 'bg-emerald-600',
                  },
                  {
                    label: `Колаборативний прогноз C_norm (${activeItem.collabSupportCount} сусідів)`,
                    val: activeItem.collabScore,
                    color: 'bg-indigo-600',
                  },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-700">{bar.label}</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {(bar.val * 100).toFixed(1)}% ({bar.val.toFixed(3)})
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${bar.color} rounded-full transition-all duration-200`}
                        style={{ width: `${Math.max(2, bar.val * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Підтверджені навички ({activeItem.matchedSkills.length})</span>
                  </div>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    {activeItem.matchedSkills.length > 0 ? activeItem.matchedSkills.join(', ') : 'Не виявлено'}
                  </p>
                </div>

                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 mb-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                    <span>Зони розвитку ({activeItem.missingSkills.length})</span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {activeItem.missingSkills.length > 0
                      ? activeItem.missingSkills.join(', ')
                      : 'Усі вимоги покрито повністю'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    Виставити експертну оцінку HR (1.0 – 5.0)
                  </span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {ratingDraft.toFixed(1)} / 5.0
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.5}
                  value={ratingDraft}
                  onChange={(e) => setRatingDraft(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {ratingSavedMsg ? (
                      <span className="text-emerald-700 font-medium">{ratingSavedMsg}</span>
                    ) : (
                      'Оновлення матриці перераховує колаборативну модель'
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={savingRating}
                    onClick={handleSaveRating}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {savingRating ? 'Збереження...' : 'Зберегти оцінку'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Оберіть кандидата зі списку ліворуч для перегляду декомпозиції оцінки
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
