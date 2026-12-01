import React from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { ExperimentReport } from '../engine/types.ts';

interface ExperimentsViewProps {
  report: ExperimentReport | null;
  loading: boolean;
  onRerun: (datasetId: 'demo' | 'extended') => void;
}

const ModelComparisonSvgChart: React.FC<{ report: ExperimentReport }> = ({ report }) => {
  const models = report.modelComparison;
  const colors = ['#64748b', '#0284c7', '#1d4ed8'];
  const metrics: Array<{ key: 'precisionAt5' | 'recallAt5' | 'ndcgAt5'; label: string }> = [
    { key: 'precisionAt5', label: 'Precision@5' },
    { key: 'recallAt5', label: 'Recall@5' },
    { key: 'ndcgAt5', label: 'NDCG@5' },
  ];

  const chartX = 56;
  const chartY = 28;
  const chartW = 480;
  const chartH = 210;
  const groupW = chartW / metrics.length;
  const barW = 28;

  return (
    <svg viewBox="0 0 580 300" className="w-full h-auto">
      {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((v) => {
        const py = chartY + chartH - v * chartH;
        return (
          <g key={v}>
            <line x1={chartX} y1={py} x2={chartX + chartW} y2={py} stroke="#e2e8f0" strokeWidth="1" />
            <text x={chartX - 8} y={py + 4} textAnchor="end" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#64748b">
              {v.toFixed(1)}
            </text>
          </g>
        );
      })}
      <line x1={chartX} y1={chartY} x2={chartX} y2={chartY + chartH} stroke="#334155" strokeWidth="1.2" />
      <line x1={chartX} y1={chartY + chartH} x2={chartX + chartW} y2={chartY + chartH} stroke="#334155" strokeWidth="1.2" />

      {metrics.map((m, gIdx) => {
        const gx = chartX + gIdx * groupW + groupW / 2;
        return (
          <g key={m.key}>
            <text x={gx} y={chartY + chartH + 20} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0f172a">
              {m.label}
            </text>
            {models.map((mod, mIdx) => {
              const val = mod[m.key];
              const bh = Math.max(3, val * chartH);
              const bx = gx - (3 * barW + 10) / 2 + mIdx * (barW + 5);
              const by = chartY + chartH - bh;
              return (
                <g key={mod.algorithm}>
                  <rect x={bx} y={by} width={barW} height={bh} rx="3" fill={colors[mIdx]} />
                  <text x={bx + barW / 2} y={by - 5} textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#0f172a">
                    {val.toFixed(2)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {[
        { label: 'Контентна', color: colors[0], x: 110 },
        { label: 'Колаборативна', color: colors[1], x: 245 },
        { label: `Гібридна (α=${report.optimalAlpha.toFixed(1)})`, color: colors[2], x: 400 },
      ].map((leg) => (
        <g key={leg.label}>
          <rect x={leg.x} y={278} width="12" height="10" rx="2" fill={leg.color} />
          <text x={leg.x + 17} y={287} fontSize="11" fill="#334155">
            {leg.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

const AlphaSweepSvgChart: React.FC<{ report: ExperimentReport }> = ({ report }) => {
  const points = report.alphaSweep;
  const px = 56;
  const py = 28;
  const pw = 480;
  const ph = 210;
  const maxY = Math.max(1.05, ...points.map((p) => p.valRmse)) * 1.05;

  const toX = (idx: number) => px + (idx / Math.max(1, points.length - 1)) * pw;
  const toY = (val: number) => py + ph - (val / maxY) * ph;

  const buildPath = (getter: (p: typeof points[number]) => number) =>
    points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx)} ${toY(getter(p))}`).join(' ');

  const optIdx = points.findIndex((p) => Math.abs(p.alpha - report.optimalAlpha) < 0.05);

  return (
    <svg viewBox="0 0 580 300" className="w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
        const val = frac * maxY;
        const yy = py + ph - frac * ph;
        return (
          <g key={frac}>
            <line x1={px} y1={yy} x2={px + pw} y2={yy} stroke="#e2e8f0" strokeWidth="1" />
            <text x={px - 8} y={yy + 4} textAnchor="end" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fill="#64748b">
              {val.toFixed(2)}
            </text>
          </g>
        );
      })}
      {points.map((p, idx) => (
        <text key={p.alpha} x={toX(idx)} y={py + ph + 18} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#475569">
          {p.alpha.toFixed(1)}
        </text>
      ))}
      <line x1={px} y1={py} x2={px} y2={py + ph} stroke="#334155" strokeWidth="1.2" />
      <line x1={px} y1={py + ph} x2={px + pw} y2={py + ph} stroke="#334155" strokeWidth="1.2" />

      {optIdx >= 0 && (
        <g>
          <line x1={toX(optIdx)} y1={py} x2={toX(optIdx)} y2={py + ph} stroke="#16a34a" strokeWidth="1.5" strokeDasharray="5 4" />
          <text x={toX(optIdx)} y={py - 8} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#16a34a">
            α* = {report.optimalAlpha.toFixed(1)}
          </text>
        </g>
      )}

      <path d={buildPath((p) => p.valPrecisionAt5)} fill="none" stroke="#1d4ed8" strokeWidth="2.4" />
      <path d={buildPath((p) => p.valNdcgAt5)} fill="none" stroke="#0284c7" strokeWidth="2.4" />
      <path d={buildPath((p) => p.valRmse)} fill="none" stroke="#d97706" strokeWidth="2.4" />

      {points.map((p, idx) => (
        <g key={`pts-${p.alpha}`}>
          <circle cx={toX(idx)} cy={toY(p.valPrecisionAt5)} r="3.5" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2" />
          <circle cx={toX(idx)} cy={toY(p.valNdcgAt5)} r="3.5" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
          <circle cx={toX(idx)} cy={toY(p.valRmse)} r="3.5" fill="#ffffff" stroke="#d97706" strokeWidth="2" />
        </g>
      ))}

      {[
        { label: 'Precision@5', color: '#1d4ed8', x: 115 },
        { label: 'NDCG@5', color: '#0284c7', x: 255 },
        { label: 'RMSE', color: '#d97706', x: 380 },
      ].map((leg) => (
        <g key={leg.label}>
          <rect x={leg.x} y={280} width="14" height="3" fill={leg.color} />
          <text x={leg.x + 20} y={286} fontSize="11" fill="#334155">
            {leg.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

export const ExperimentsView: React.FC<ExperimentsViewProps> = ({
  report,
  loading,
  onRerun,
}) => {
  if (loading || !report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
        Виконується оцінювання моделей та підбір параметра α...
      </div>
    );
  }

  const hybrid = report.modelComparison.find((m) => m.algorithm === 'hybrid');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Оцінювання якості моделей та валідація</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Набір: {report.datasetName} · Розбиття 70/15/15 (Train: {report.trainCount}, Val: {report.valCount}, Test: {report.testCount}) · Розрідженість: {report.sparsityPercent}%
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRerun('demo')}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              report.datasetId === 'demo'
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Набір А (Демо)
          </button>
          <button
            type="button"
            onClick={() => onRerun('extended')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              report.datasetId === 'extended'
                ? 'bg-blue-700 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            Набір Б (Розширений)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Оптимальний α*', value: report.optimalAlpha.toFixed(1), sub: 'Обрано на валідації' },
          { label: 'Гібридна RMSE', value: hybrid?.rmse.toFixed(3) ?? '—', sub: 'Менше — краще' },
          { label: 'Гібридна MAE', value: hybrid?.mae.toFixed(3) ?? '—', sub: 'Шкала 1–5 балів' },
          { label: 'Precision@5', value: hybrid?.precisionAt5.toFixed(3) ?? '—', sub: 'Релевантні ≥ 4.0' },
          { label: 'Recall@5', value: hybrid?.recallAt5.toFixed(3) ?? '—', sub: 'Повнота Top-5' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{kpi.label}</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 mt-1 tabular-nums">{kpi.value}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{kpi.sub}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Порівняння моделей на тестовій вибірці
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Модель</th>
                <th className="py-3 px-4 text-right">MAE</th>
                <th className="py-3 px-4 text-right">RMSE</th>
                <th className="py-3 px-4 text-right">Precision@5</th>
                <th className="py-3 px-4 text-right">Recall@5</th>
                <th className="py-3 px-4 text-right">NDCG@5</th>
                <th className="py-3 px-4 text-right">Час запиту (мс)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.modelComparison.map((m) => (
                <tr key={m.algorithm} className={m.algorithm === 'hybrid' ? 'bg-blue-50/50 font-medium' : ''}>
                  <td className="py-3 px-4 text-slate-900">{m.label}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{m.mae.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{m.rmse.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-700">{m.precisionAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{m.recallAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{m.ndcgAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{m.avgInferenceMs.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Метрики ранжування на тестовій вибірці</h3>
          <ModelComparisonSvgChart report={report} />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Залежність якості гібридної моделі від α</h3>
          <AlphaSweepSvgChart report={report} />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Результати сценарного тестування моделей</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-3 px-4">Сценарій</th>
                <th className="py-3 px-4">Умови</th>
                <th className="py-3 px-4">Лідер</th>
                <th className="py-3 px-4 text-right">Гібрид P@5</th>
                <th className="py-3 px-4 text-right">Контент P@5</th>
                <th className="py-3 px-4 text-right">CF P@5</th>
                <th className="py-3 px-4">Результат</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.scenarios.map((sc) => (
                <tr key={sc.code} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">{sc.code}. {sc.name}</td>
                  <td className="py-3 px-4 text-slate-600">{sc.conditions}</td>
                  <td className="py-3 px-4 font-medium text-blue-700 whitespace-nowrap">{sc.bestModel}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{sc.hybridPrecisionAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{sc.contentPrecisionAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{sc.collabPrecisionAt5.toFixed(3)}</td>
                  <td className="py-3 px-4 text-slate-700">{sc.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Автоматизовані модульні та функціональні тести
          </h3>
          <span className="text-xs font-medium text-emerald-700">
            Пройдено: {report.functionalTests.filter((t) => t.passed).length} / {report.functionalTests.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-4">№</th>
                <th className="py-2.5 px-4">Перевірка</th>
                <th className="py-2.5 px-4">Очікуваний результат</th>
                <th className="py-2.5 px-4">Фактичний результат</th>
                <th className="py-2.5 px-4">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.functionalTests.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">{t.id}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{t.scenario}</td>
                  <td className="py-2.5 px-4 text-slate-600">{t.expected}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-700">{t.actual}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    {t.passed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Пройдено
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                        <XCircle className="w-3.5 h-3.5" />
                        Помилка
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
