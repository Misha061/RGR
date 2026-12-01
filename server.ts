import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEMO_DATASET, generateExtendedDataset, parseCsvInteractions, parseCsvSpecialists } from './src/engine/datasets.ts';
import { runFullExperiment } from './src/engine/experiments.ts';
import { HybridRecommendationService } from './src/engine/recommender.ts';
import { AlgorithmType, DatasetBundle, Interaction, Position, Specialist } from './src/engine/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// In-memory store initialized with both datasets
const datasetsStore: Record<'demo' | 'extended' | 'custom', DatasetBundle> = {
  demo: structuredClone(DEMO_DATASET),
  extended: generateExtendedDataset(42),
  custom: {
    id: 'custom',
    name: 'Користувацький набір (CSV)',
    description: 'Набір даних, імпортований користувачем у форматі CSV.',
    positions: structuredClone(DEMO_DATASET.positions),
    specialists: structuredClone(DEMO_DATASET.specialists),
    interactions: structuredClone(DEMO_DATASET.interactions),
  },
};

function getDataset(idParam: unknown): DatasetBundle {
  if (idParam === 'extended') return datasetsStore.extended;
  if (idParam === 'custom') return datasetsStore.custom;
  return datasetsStore.demo;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'TalentRec HR Recommendation API',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/datasets', (_req: Request, res: Response) => {
    const summary = (Object.values(datasetsStore) as DatasetBundle[]).map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      positionsCount: d.positions.length,
      specialistsCount: d.specialists.length,
      interactionsCount: d.interactions.length,
    }));
    res.json({ datasets: summary });
  });

  app.get('/api/positions', (req: Request, res: Response) => {
    const ds = getDataset(req.query.dataset);
    res.json({ dataset: ds.id, positions: ds.positions });
  });

  app.get('/api/specialists', (req: Request, res: Response) => {
    const ds = getDataset(req.query.dataset);
    res.json({ dataset: ds.id, specialists: ds.specialists });
  });

  app.get('/api/interactions', (req: Request, res: Response) => {
    const ds = getDataset(req.query.dataset);
    res.json({ dataset: ds.id, interactions: ds.interactions });
  });

  app.post('/api/interactions', (req: Request, res: Response) => {
    const ds = getDataset(req.body?.dataset);
    const positionId = Number(req.body?.position_id);
    const specialistId = Number(req.body?.specialist_id);
    const rating = Number(req.body?.rating);
    const evaluatorRole = String(req.body?.evaluator_role || 'HR Manager').slice(0, 60);

    if (!Number.isFinite(positionId) || !Number.isFinite(specialistId) || !Number.isFinite(rating)) {
      res.status(400).json({ error: 'Некоректні параметри оцінки (position_id, specialist_id, rating).' });
      return;
    }
    if (rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Оцінка має бути в діапазоні від 1 до 5.' });
      return;
    }

    const posExists = ds.positions.some((p) => p.position_id === positionId);
    const specExists = ds.specialists.some((s) => s.specialist_id === specialistId);
    if (!posExists || !specExists) {
      res.status(404).json({ error: 'Посаду або фахівця з вказаним ідентифікатором не знайдено.' });
      return;
    }

    const existingIdx = ds.interactions.findIndex(
      (i) => i.position_id === positionId && i.specialist_id === specialistId
    );
    const entry: Interaction = {
      position_id: positionId,
      specialist_id: specialistId,
      rating: Math.round(rating * 10) / 10,
      evaluator_role: evaluatorRole,
      timestamp: new Date().toISOString().slice(0, 10),
    };

    if (existingIdx >= 0) {
      ds.interactions[existingIdx] = entry;
    } else {
      ds.interactions.push(entry);
    }

    res.json({ ok: true, interaction: entry, totalInteractions: ds.interactions.length });
  });

  app.post('/api/specialists', (req: Request, res: Response) => {
    const ds = getDataset(req.body?.dataset);
    const fullName = String(req.body?.full_name || '').trim();
    if (!fullName) {
      res.status(400).json({ error: 'Поле full_name є обовʼязковим.' });
      return;
    }
    const maxId = ds.specialists.reduce((acc, s) => Math.max(acc, s.specialist_id), 100);
    const skillsRaw = Array.isArray(req.body?.skills)
      ? req.body.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(req.body?.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const newSpec: Specialist = {
      specialist_id: maxId + 1,
      full_name: fullName,
      department: String(req.body?.department || 'Внутрішній резерв'),
      specialization: String(req.body?.specialization || 'Backend Engineering'),
      skills: skillsRaw,
      grade: req.body?.grade || 'Middle',
      experience_years: Number(req.body?.experience_years) || 3,
      work_format: req.body?.work_format || 'Hybrid',
      source: req.body?.source || 'Зовнішній кандидат',
      summary: String(req.body?.summary || `Профіль фахівця ${fullName}.`),
    };
    ds.specialists.push(newSpec);
    res.status(201).json({ ok: true, specialist: newSpec });
  });

  app.post('/api/datasets/import', (req: Request, res: Response) => {
    const specialistsCsv = typeof req.body?.specialistsCsv === 'string' ? req.body.specialistsCsv : '';
    const interactionsCsv = typeof req.body?.interactionsCsv === 'string' ? req.body.interactionsCsv : '';
    const importedSpecs = specialistsCsv ? parseCsvSpecialists(specialistsCsv) : [];
    const importedInters = interactionsCsv ? parseCsvInteractions(interactionsCsv) : [];

    if (importedSpecs.length === 0 && importedInters.length === 0) {
      res.status(400).json({ error: 'Не вдалося розпізнати коректні записи у CSV файлі.' });
      return;
    }

    if (importedSpecs.length > 0) {
      datasetsStore.custom.specialists = importedSpecs;
    }
    if (importedInters.length > 0) {
      const validSpecIds = new Set(datasetsStore.custom.specialists.map((s) => s.specialist_id));
      const validPosIds = new Set(datasetsStore.custom.positions.map((p) => p.position_id));
      datasetsStore.custom.interactions = importedInters.filter(
        (i) => validSpecIds.has(i.specialist_id) && validPosIds.has(i.position_id)
      );
    }

    res.json({
      ok: true,
      dataset: 'custom',
      specialistsCount: datasetsStore.custom.specialists.length,
      interactionsCount: datasetsStore.custom.interactions.length,
    });
  });

  app.get('/api/recommendations/:positionId', (req: Request, res: Response) => {
    const ds = getDataset(req.query.dataset);
    const positionId = Number(req.params.positionId);
    const position = ds.positions.find((p) => p.position_id === positionId);

    if (!position) {
      res.status(404).json({ error: `Посаду з ідентифікатором ${req.params.positionId} не знайдено.` });
      return;
    }

    const rawAlg = String(req.query.algorithm || 'hybrid');
    const algorithm: AlgorithmType =
      rawAlg === 'content' || rawAlg === 'collaborative' || rawAlg === 'hybrid' ? rawAlg : 'hybrid';
    const rawAlpha = Number(req.query.alpha ?? 0.6);
    const alpha = Number.isFinite(rawAlpha) ? Math.max(0, Math.min(1, rawAlpha)) : 0.6;
    const rawK = Number(req.query.k ?? 5);
    const k = Number.isFinite(rawK) ? Math.max(1, Math.min(50, Math.floor(rawK))) : 5;
    const hideRated = req.query.hideRated === 'true';

    const service = new HybridRecommendationService();
    service.fit(ds.specialists, ds.positions, ds.interactions);
    const result = service.recommend(position, { algorithm, alpha, k, hideRated });
    res.json(result);
  });

  app.post('/api/recommendations/custom', (req: Request, res: Response) => {
    const ds = getDataset(req.body?.dataset);
    const customPos: Position = {
      position_id: 9999,
      title: String(req.body?.title || 'Нова проєктна позиція'),
      department: String(req.body?.department || 'Цільовий підрозділ'),
      specialization: String(req.body?.specialization || 'Backend Engineering'),
      required_skills: Array.isArray(req.body?.required_skills)
        ? req.body.required_skills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : String(req.body?.required_skills || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      grade: req.body?.grade || 'Senior',
      work_format: req.body?.work_format || 'Hybrid',
      description: String(req.body?.description || ''),
    };

    const rawAlg = String(req.body?.algorithm || 'hybrid');
    const algorithm: AlgorithmType =
      rawAlg === 'content' || rawAlg === 'collaborative' || rawAlg === 'hybrid' ? rawAlg : 'hybrid';
    const alpha = Number.isFinite(Number(req.body?.alpha)) ? Math.max(0, Math.min(1, Number(req.body.alpha))) : 0.6;
    const k = Number.isFinite(Number(req.body?.k)) ? Math.max(1, Math.min(50, Math.floor(Number(req.body.k)))) : 5;

    const service = new HybridRecommendationService();
    service.fit(ds.specialists, [...ds.positions, customPos], ds.interactions);
    const result = service.recommend(customPos, { algorithm, alpha, k, hideRated: false });
    res.json(result);
  });

  app.get('/api/experiments/run', (req: Request, res: Response) => {
    const ds = getDataset(req.query.dataset || 'extended');
    const seed = Number(req.query.seed) || 42;
    const report = runFullExperiment(ds, seed);
    res.json(report);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalentRec HR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
