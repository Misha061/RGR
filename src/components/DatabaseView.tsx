import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Upload } from 'lucide-react';
import { specialistsToCsv } from '../engine/datasets.ts';
import { DatasetBundle, GradeLevel, WorkFormat } from '../engine/types.ts';

interface DatabaseViewProps {
  dataset: DatasetBundle;
  onAddSpecialist: (payload: {
    full_name: string;
    department: string;
    specialization: string;
    skills: string[];
    grade: GradeLevel;
    experience_years: number;
    work_format: WorkFormat;
    summary: string;
  }) => Promise<void>;
  onImportCsv: (specialistsCsv: string, interactionsCsv: string) => Promise<void>;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  dataset,
  onAddSpecialist,
  onImportCsv,
}) => {
  const [subTab, setSubTab] = useState<'specialists' | 'positions' | 'matrix' | 'csv'>('specialists');
  const [searchQuery, setSearchQuery] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newSpec, setNewSpec] = useState('Backend Engineering');
  const [newSkills, setNewSkills] = useState('Python, FastAPI, SQL, Docker');
  const [newGrade, setNewGrade] = useState<GradeLevel>('Middle');
  const [newFormat, setNewFormat] = useState<WorkFormat>('Hybrid');
  const [newExp, setNewExp] = useState(3);

  const [csvSpecialistsInput, setCsvSpecialistsInput] = useState('');
  const [csvInteractionsInput, setCsvInteractionsInput] = useState('');
  const [csvStatus, setCsvStatus] = useState<string | null>(null);

  const filteredSpecialists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataset.specialists.filter((s) => {
      if (specFilter !== 'all' && s.specialization !== specFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.skills.some((sk) => sk.toLowerCase().includes(q)) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [dataset.specialists, searchQuery, specFilter]);

  const interactionMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const inter of dataset.interactions) {
      map.set(`${inter.position_id}:${inter.specialist_id}`, inter.rating);
    }
    return map;
  }, [dataset.interactions]);

  const handleDownloadCsv = () => {
    const csv = specialistsToCsv(dataset.specialists);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `specialists_${dataset.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateSpecialist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddSpecialist({
      full_name: newName.trim(),
      department: 'Кадровий резерв',
      specialization: newSpec,
      skills: newSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      grade: newGrade,
      experience_years: newExp,
      work_format: newFormat,
      summary: `Профіль фахівця напрямку ${newSpec} (${newGrade}, ${newExp} р. досвіду).`,
    });
    setNewName('');
    setShowAddForm(false);
  };

  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsvStatus(null);
    try {
      await onImportCsv(csvSpecialistsInput, csvInteractionsInput);
      setCsvStatus('CSV-дані успішно імпортовано та активовано в наборі «Користувацький».');
    } catch (err) {
      setCsvStatus(err instanceof Error ? err.message : 'Помилка імпорту CSV');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'specialists', label: `Фахівці (${dataset.specialists.length})` },
              { id: 'positions', label: `Посади (${dataset.positions.length})` },
              { id: 'matrix', label: `Матриця оцінок (${dataset.interactions.length})` },
              { id: 'csv', label: 'CSV Імпорт / Експорт' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Експорт CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Додати фахівця
          </button>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreateSpecialist} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">ПІБ фахівця</label>
            <input
              type="text"
              placeholder="Напр. Сидоренко Олена Іванівна"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">Навички (через кому)</label>
            <input
              type="text"
              value={newSkills}
              onChange={(e) => setNewSkills(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Напрямок</label>
            <select
              value={newSpec}
              onChange={(e) => setNewSpec(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {['Backend Engineering', 'Frontend & UI', 'Data & Analytics', 'Quality Assurance', 'DevOps & Security'].map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
            >
              Зберегти
            </button>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Грейд</label>
            <select
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value as GradeLevel)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {(['Junior', 'Middle', 'Senior', 'Lead'] as GradeLevel[]).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Формат</label>
            <select
              value={newFormat}
              onChange={(e) => setNewFormat(e.target.value as WorkFormat)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {(['Remote', 'Hybrid', 'Office'] as WorkFormat[]).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Досвід (років)</label>
            <input
              type="number"
              min={0}
              max={25}
              value={newExp}
              onChange={(e) => setNewExp(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </form>
      )}

      {subTab === 'specialists' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Пошук за ПІБ, навичками або підрозділом..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <select
              value={specFilter}
              onChange={(e) => setSpecFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Усі напрямки</option>
              {['Backend Engineering', 'Frontend & UI', 'Data & Analytics', 'Quality Assurance', 'DevOps & Security'].map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">ПІБ фахівця</th>
                  <th className="py-3 px-4">Напрямок</th>
                  <th className="py-3 px-4">Грейд</th>
                  <th className="py-3 px-4 text-right">Досвід</th>
                  <th className="py-3 px-4">Формат</th>
                  <th className="py-3 px-4">Ключові компетенції</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSpecialists.map((s) => (
                  <tr key={s.specialist_id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">{s.specialist_id}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{s.full_name}</div>
                      <div className="text-xs text-slate-500">{s.source} · {s.department}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700">{s.specialization}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-800">{s.grade}</td>
                    <td className="py-2.5 px-4 text-xs font-mono text-right text-slate-700 tabular-nums">{s.experience_years} р.</td>
                    <td className="py-2.5 px-4 text-xs text-slate-700">{s.work_format}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 max-w-md">{s.skills.join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'positions' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Посада</th>
                <th className="py-3 px-4">Підрозділ</th>
                <th className="py-3 px-4">Грейд</th>
                <th className="py-3 px-4">Формат</th>
                <th className="py-3 px-4">Вимоги до навичок</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dataset.positions.map((p) => (
                <tr key={p.position_id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">{p.position_id}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{p.title}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{p.department}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-800">{p.grade}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-700">{p.work_format}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{p.required_skills.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'matrix' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Матриця оцінок R (Посади × Фахівці, показано перші 10×10)
            </h3>
            <span className="text-xs text-slate-500">
              Символ «—» означає відсутність оцінки
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-2 px-3 text-left font-semibold text-slate-700">Посада \ Фахівець</th>
                  {dataset.specialists.slice(0, 10).map((s) => (
                    <th key={s.specialist_id} className="py-2 px-2 font-mono text-slate-600">
                      S{s.specialist_id}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.positions.slice(0, 10).map((p) => (
                  <tr key={p.position_id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-left font-medium text-slate-800 whitespace-nowrap">
                      P{p.position_id} · {p.title.slice(0, 28)}
                    </td>
                    {dataset.specialists.slice(0, 10).map((s) => {
                      const val = interactionMap.get(`${p.position_id}:${s.specialist_id}`);
                      return (
                        <td
                          key={s.specialist_id}
                          className={`py-2 px-2 font-mono tabular-nums ${
                            val !== undefined
                              ? val >= 4
                                ? 'text-blue-700 font-semibold bg-blue-50/50'
                                : 'text-slate-800'
                              : 'text-slate-300'
                          }`}
                        >
                          {val !== undefined ? val.toFixed(1) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'csv' && (
        <form onSubmit={handleCsvUpload} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Імпорт користувацьких CSV-таблиць</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Вставте CSV-текст профілів фахівців (specialist_id,full_name,department,specialization,skills,grade,experience_years,work_format,summary) та/або оцінок.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CSV Фахівці</label>
              <textarea
                rows={7}
                value={csvSpecialistsInput}
                onChange={(e) => setCsvSpecialistsInput(e.target.value)}
                placeholder="specialist_id,full_name,department,specialization,skills,grade,experience_years,work_format,summary&#10;301,Петренко Олег,IT,Backend Engineering,Python; FastAPI; SQL,Senior,5,Remote,Backend розробник"
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CSV Оцінки HR (position_id,specialist_id,rating)</label>
              <textarea
                rows={7}
                value={csvInteractionsInput}
                onChange={(e) => setCsvInteractionsInput(e.target.value)}
                placeholder="position_id,specialist_id,rating,evaluator_role,timestamp&#10;1,301,5.0,Tech Lead,2026-11-20"
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-600">{csvStatus ?? 'Після імпорту автоматично активується набір «Користувацький».'}</span>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
            >
              <Upload className="w-3.5 h-3.5" />
              Імпортувати CSV
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
