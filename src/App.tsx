import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Database,
  Menu,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { DatabaseView } from './components/DatabaseView.tsx';
import { ExperimentsView } from './components/ExperimentsView.tsx';
import { WorkbenchView } from './components/WorkbenchView.tsx';
import { DEMO_DATASET } from './engine/datasets.ts';
import {
  AlgorithmType,
  DatasetBundle,
  ExperimentReport,
  GradeLevel,
  RecommendationResponse,
  WorkFormat,
} from './engine/types.ts';

type NavTab = 'workbench' | 'database' | 'experiments';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'workbench', label: 'Підбір фахівців', icon: Users },
  { id: 'database', label: 'База фахівців і посад', icon: Database },
  { id: 'experiments', label: 'Експерименти та метрики', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('workbench');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [datasetId, setDatasetId] = useState<'demo' | 'extended' | 'custom'>('demo');
  const [dataset, setDataset] = useState<DatasetBundle>(DEMO_DATASET);

  const [selectedPositionId, setSelectedPositionId] = useState<number>(1);
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('hybrid');
  const [alpha, setAlpha] = useState<number>(0.6);
  const [topK, setTopK] = useState<number>(5);
  const [hideRated, setHideRated] = useState<boolean>(false);

  const [recommendation, setRecommendation] = useState<RecommendationResponse | null>(null);
  const [loadingRec, setLoadingRec] = useState<boolean>(false);

  const [experimentReport, setExperimentReport] = useState<ExperimentReport | null>(null);
  const [loadingExp, setLoadingExp] = useState<boolean>(false);

  const loadDataset = useCallback(async (targetId: 'demo' | 'extended' | 'custom') => {
    const [posRes, specRes, interRes] = await Promise.all([
      fetch(`/api/positions?dataset=${targetId}`).then((r) => r.json()),
      fetch(`/api/specialists?dataset=${targetId}`).then((r) => r.json()),
      fetch(`/api/interactions?dataset=${targetId}`).then((r) => r.json()),
    ]);
    const nameMap: Record<'demo' | 'extended' | 'custom', string> = {
      demo: 'Демонстраційний набір (10 посад / 12 фахівців)',
      extended: 'Розширений синтетичний набір (24 посади / 45 фахівців)',
      custom: 'Користувацький набір (CSV)',
    };
    const nextBundle: DatasetBundle = {
      id: targetId,
      name: nameMap[targetId],
      description: '',
      positions: posRes.positions ?? [],
      specialists: specRes.specialists ?? [],
      interactions: interRes.interactions ?? [],
    };
    setDataset(nextBundle);
    if (nextBundle.positions.length > 0) {
      setSelectedPositionId((prev) =>
        nextBundle.positions.some((p) => p.position_id === prev) ? prev : nextBundle.positions[0].position_id
      );
    }
    return nextBundle;
  }, []);

  const fetchRecommendations = useCallback(
    async (dsId: string, posId: number, alg: AlgorithmType, a: number, k: number, hide: boolean) => {
      setLoadingRec(true);
      try {
        const res = await fetch(
          `/api/recommendations/${posId}?dataset=${dsId}&algorithm=${alg}&alpha=${a}&k=${k}&hideRated=${hide}`
        );
        if (res.ok) {
          const data: RecommendationResponse = await res.json();
          setRecommendation(data);
        }
      } finally {
        setLoadingRec(false);
      }
    },
    []
  );

  const fetchExperiments = useCallback(async (targetDs: 'demo' | 'extended') => {
    setLoadingExp(true);
    try {
      const res = await fetch(`/api/experiments/run?dataset=${targetDs}&seed=42`);
      if (res.ok) {
        const data: ExperimentReport = await res.json();
        setExperimentReport(data);
      }
    } finally {
      setLoadingExp(false);
    }
  }, []);

  useEffect(() => {
    loadDataset('demo');
    fetchExperiments('extended');
  }, [loadDataset, fetchExperiments]);

  useEffect(() => {
    fetchRecommendations(datasetId, selectedPositionId, algorithm, alpha, topK, hideRated);
  }, [datasetId, selectedPositionId, algorithm, alpha, topK, hideRated, fetchRecommendations]);

  const handleDatasetSwitch = async (nextId: 'demo' | 'extended' | 'custom') => {
    setDatasetId(nextId);
    await loadDataset(nextId);
  };

  const handleSubmitRating = async (positionId: number, specialistId: number, rating: number) => {
    const res = await fetch('/api/interactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataset: datasetId,
        position_id: positionId,
        specialist_id: specialistId,
        rating,
        evaluator_role: 'HR BP',
      }),
    });
    if (res.ok) {
      await loadDataset(datasetId);
      await fetchRecommendations(datasetId, selectedPositionId, algorithm, alpha, topK, hideRated);
    }
  };

  const handleRunCustomRole = async (custom: {
    title: string;
    department: string;
    specialization: string;
    required_skills: string[];
    grade: GradeLevel;
    work_format: WorkFormat;
    description: string;
  }) => {
    setLoadingRec(true);
    try {
      const res = await fetch('/api/recommendations/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset: datasetId,
          ...custom,
          algorithm,
          alpha,
          k: topK,
        }),
      });
      if (res.ok) {
        const data: RecommendationResponse = await res.json();
        setRecommendation(data);
      }
    } finally {
      setLoadingRec(false);
    }
  };

  const handleAddSpecialist = async (payload: {
    full_name: string;
    department: string;
    specialization: string;
    skills: string[];
    grade: GradeLevel;
    experience_years: number;
    work_format: WorkFormat;
    summary: string;
  }) => {
    const res = await fetch('/api/specialists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset: datasetId, ...payload }),
    });
    if (res.ok) {
      await loadDataset(datasetId);
      await fetchRecommendations(datasetId, selectedPositionId, algorithm, alpha, topK, hideRated);
    }
  };

  const handleImportCsv = async (specialistsCsv: string, interactionsCsv: string) => {
    const res = await fetch('/api/datasets/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialistsCsv, interactionsCsv }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Помилка імпорту CSV');
    }
    setDatasetId('custom');
    await loadDataset('custom');
  };

  const handleRecalculate = async () => {
    await fetchRecommendations(datasetId, selectedPositionId, algorithm, alpha, topK, hideRated);
    await fetchExperiments(datasetId === 'demo' ? 'demo' : 'extended');
  };

  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? '';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 shrink-0">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            TalentRec HR
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <div className="text-xs font-medium text-slate-500">Активний набір даних</div>
          <select
            value={datasetId}
            onChange={(e) => handleDatasetSwitch(e.target.value as 'demo' | 'extended' | 'custom')}
            className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
          >
            <option value="demo">Демонстраційний (10×12)</option>
            <option value="extended">Розширений (24×45)</option>
            <option value="custom">Користувацький (CSV)</option>
          </select>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {dataset.positions.length} посад · {dataset.specialists.length} фахівців · {dataset.interactions.length} оцінок
          </div>
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-64 bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">TalentRec HR</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} className="p-1.5 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-left ${
                      isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
              aria-label="Відкрити меню"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-slate-500 truncate flex items-center gap-2">
              <span className="hidden sm:inline">Система підбору фахівців</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNavTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRecalculate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Оновити розрахунок
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
          {activeTab === 'workbench' && (
            <WorkbenchView
              positions={dataset.positions}
              selectedPositionId={selectedPositionId}
              onSelectPosition={setSelectedPositionId}
              algorithm={algorithm}
              onChangeAlgorithm={setAlgorithm}
              alpha={alpha}
              onChangeAlpha={setAlpha}
              topK={topK}
              onChangeTopK={setTopK}
              hideRated={hideRated}
              onChangeHideRated={setHideRated}
              recommendation={recommendation}
              loading={loadingRec}
              onSubmitRating={handleSubmitRating}
              onRunCustomRole={handleRunCustomRole}
            />
          )}

          {activeTab === 'database' && (
            <DatabaseView
              dataset={dataset}
              onAddSpecialist={handleAddSpecialist}
              onImportCsv={handleImportCsv}
            />
          )}

          {activeTab === 'experiments' && (
            <ExperimentsView
              report={experimentReport}
              loading={loadingExp}
              onRerun={fetchExperiments}
            />
          )}
        </main>
      </div>
    </div>
  );
}
