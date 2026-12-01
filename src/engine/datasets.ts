import {
  DatasetBundle,
  GradeLevel,
  Interaction,
  Position,
  Specialist,
  SpecialistSource,
  WorkFormat,
} from './types.ts';

const SKILL_SYNONYMS: Record<string, string> = {
  js: 'javascript',
  'node.js': 'nodejs',
  node: 'nodejs',
  ts: 'typescript',
  py: 'python',
  k8s: 'kubernetes',
  postgres: 'postgresql',
  pg: 'postgresql',
  ml: 'machine learning',
  'ci/cd': 'cicd',
  ci: 'cicd',
  reactjs: 'react',
  'react.js': 'react',
  vuejs: 'vue',
  'vue.js': 'vue',
  rest: 'rest api',
  restful: 'rest api',
  tf: 'terraform',
  qa: 'quality assurance',
  autotests: 'test automation',
};

export function normalizeSkill(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_SYNONYMS[cleaned] ?? cleaned;
}

export function normalizeSkillsList(skills: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const s of skills) {
    const norm = normalizeSkill(s);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push(norm);
    }
  }
  return result;
}

export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_POSITIONS: Position[] = [
  {
    position_id: 1,
    title: 'Senior Backend Engineer (Core Platform)',
    department: 'Департамент платформної розробки',
    specialization: 'Backend Engineering',
    required_skills: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'REST API', 'Redis'],
    grade: 'Senior',
    work_format: 'Remote',
    description: 'Проєктування високонавантажених мікросервісів, оптимізація SQL-запитів, побудова API та інтеграція черг повідомлень.',
  },
  {
    position_id: 2,
    title: 'Lead Data Engineer / Analytics',
    department: 'Аналітичний центр даних',
    specialization: 'Data & Analytics',
    required_skills: ['Python', 'SQL', 'Pandas', 'Apache Spark', 'Power BI', 'ETL'],
    grade: 'Lead',
    work_format: 'Hybrid',
    description: 'Побудова аналітичних сховищ даних, автоматизація ETL-конвеєрів та підтримка BI-звітності керівництва компанії.',
  },
  {
    position_id: 3,
    title: 'Senior Frontend Developer (Enterprise UI)',
    department: 'Продуктовий підрозділ клієнтських сервісів',
    specialization: 'Frontend & UI',
    required_skills: ['TypeScript', 'React', 'Tailwind CSS', 'Next.js', 'REST API', 'GraphQL'],
    grade: 'Senior',
    work_format: 'Remote',
    description: 'Розробка модульних веб-інтерфейсів корпоративних систем, оптимізація рендерингу та дизайн-системи.',
  },
  {
    position_id: 4,
    title: 'QA Automation Lead',
    department: 'Відділ забезпечення якості',
    specialization: 'Quality Assurance',
    required_skills: ['Python', 'Playwright', 'Selenium', 'API Testing', 'CI/CD', 'Test Design'],
    grade: 'Lead',
    work_format: 'Hybrid',
    description: 'Побудова стратегії автоматизованого тестування, інтеграція регресійних тестів у CI/CD та менторинг QA-інженерів.',
  },
  {
    position_id: 5,
    title: 'DevOps / Site Reliability Engineer',
    department: 'Департамент хмарної інфраструктури',
    specialization: 'DevOps & Security',
    required_skills: ['Kubernetes', 'Docker', 'Terraform', 'AWS', 'CI/CD', 'Prometheus'],
    grade: 'Senior',
    work_format: 'Remote',
    description: 'Автоматизація розгортання кластерів Kubernetes, моніторинг SLA сервісів та впровадження Infrastructure as Code.',
  },
  {
    position_id: 6,
    title: 'Middle Python Developer (Internal Tools)',
    department: 'Відділ внутрішніх інформаційних систем',
    specialization: 'Backend Engineering',
    required_skills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'Git', 'REST API'],
    grade: 'Middle',
    work_format: 'Hybrid',
    description: 'Підтримка та розвиток внутрішнього корпоративного порталу, інтеграція з HRM-системою та автоматизація процесів.',
  },
  {
    position_id: 7,
    title: 'Data Scientist / Recommender Systems',
    department: 'Відділ прикладних моделей даних',
    specialization: 'Data & Analytics',
    required_skills: ['Python', 'Scikit-learn', 'Pandas', 'SQL', 'Machine Learning', 'NLP'],
    grade: 'Senior',
    work_format: 'Remote',
    description: 'Розробка моделей ранжування, контентної та колаборативної фільтрації, проведення A/B тестувань.',
  },
  {
    position_id: 8,
    title: 'Middle Frontend Engineer (HR Portal)',
    department: 'Відділ внутрішніх інформаційних систем',
    specialization: 'Frontend & UI',
    required_skills: ['JavaScript', 'TypeScript', 'React', 'HTML/CSS', 'REST API', 'Git'],
    grade: 'Middle',
    work_format: 'Office',
    description: 'Розробка інтерфейсів кабінету співробітника, візуалізація компетенцій та інтерактивних форм оцінювання.',
  },
  {
    position_id: 9,
    title: 'Information Security Specialist',
    department: 'Служба інформаційної безпеки',
    specialization: 'DevOps & Security',
    required_skills: ['AWS', 'Kubernetes', 'OWASP', 'Linux', 'Terraform', 'SIEM'],
    grade: 'Senior',
    work_format: 'Hybrid',
    description: 'Аудит захищеності хмарної інфраструктури, контроль доступів, аналіз інцидентів та налаштування SIEM.',
  },
  {
    position_id: 10,
    title: 'Junior Data Analyst (People Analytics)',
    department: 'HR-департамент та аналітика персоналу',
    specialization: 'Data & Analytics',
    required_skills: ['SQL', 'Python', 'Pandas', 'Power BI', 'Excel', 'Statistics'],
    grade: 'Junior',
    work_format: 'Hybrid',
    description: 'Аналіз плинності кадрів, оцінка ефективності рекрутингу та побудова дашбордів HR-метрик.',
  },
];

export const DEMO_SPECIALISTS: Specialist[] = [
  {
    specialist_id: 101,
    full_name: 'Коваленко Олексій Сергійович',
    department: 'Внутрішній інженерний пул',
    specialization: 'Backend Engineering',
    skills: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'Redis', 'REST API', 'Git'],
    grade: 'Senior',
    experience_years: 6,
    work_format: 'Remote',
    source: 'Внутрішній резерв',
    summary: 'Досвідчений бекенд-інженер з фокусом на високопродуктивні FastAPI сервіси, проєктування БД та кешування.',
  },
  {
    specialist_id: 102,
    full_name: 'Мельник Ірина Андріївна',
    department: 'Аналітичний центр даних',
    specialization: 'Data & Analytics',
    skills: ['Python', 'SQL', 'Pandas', 'Apache Spark', 'Power BI', 'ETL', 'Scikit-learn'],
    grade: 'Lead',
    experience_years: 7,
    work_format: 'Hybrid',
    source: 'Внутрішній резерв',
    summary: 'Керівниця напрямку інженерії даних, спеціалізується на ETL-процесах, Spark та корпоративній аналітиці.',
  },
  {
    specialist_id: 103,
    full_name: 'Бондаренко Дмитро Вікторович',
    department: 'Зовнішній ринок (Senior Pool)',
    specialization: 'Frontend & UI',
    skills: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'GraphQL', 'REST API'],
    grade: 'Senior',
    experience_years: 5,
    work_format: 'Remote',
    source: 'Зовнішній кандидат',
    summary: 'Фронтенд-розробник із досвідом побудови масштабних React/Next.js платформ та корпоративних дизайн-систем.',
  },
  {
    specialist_id: 104,
    full_name: 'Ткаченко Марина Олегівна',
    department: 'Відділ забезпечення якості',
    specialization: 'Quality Assurance',
    skills: ['Python', 'Playwright', 'Selenium', 'API Testing', 'CI/CD', 'Test Design', 'Docker'],
    grade: 'Lead',
    experience_years: 6,
    work_format: 'Hybrid',
    source: 'Внутрішній резерв',
    summary: 'Лідерка напрямку автоматизації тестування, побудувала фреймворки E2E та API-тестів з інтеграцією у GitLab CI.',
  },
  {
    specialist_id: 105,
    full_name: 'Шевчук Владислав Ігорович',
    department: 'Хмарна інфраструктура',
    specialization: 'DevOps & Security',
    skills: ['Kubernetes', 'Docker', 'Terraform', 'AWS', 'CI/CD', 'Prometheus', 'Linux'],
    grade: 'Senior',
    experience_years: 5,
    work_format: 'Remote',
    source: 'Проєктна ротація',
    summary: 'SRE-інженер із практичним досвідом оркестрації Kubernetes, Terraform-модулів та побудови систем спостережуваності.',
  },
  {
    specialist_id: 106,
    full_name: 'Савченко Артем Павлович',
    department: 'Внутрішній інженерний пул',
    specialization: 'Backend Engineering',
    skills: ['Python', 'Django', 'FastAPI', 'PostgreSQL', 'Docker', 'REST API', 'Git'],
    grade: 'Middle',
    experience_years: 3,
    work_format: 'Hybrid',
    source: 'Внутрішній резерв',
    summary: 'Бекенд-розробник на Python, розробляв корпоративні портали на Django та внутрішні REST сервіси.',
  },
  {
    specialist_id: 107,
    full_name: 'Гончарук Наталія Володимирівна',
    department: 'Відділ прикладних моделей даних',
    specialization: 'Data & Analytics',
    skills: ['Python', 'Scikit-learn', 'Pandas', 'SQL', 'Machine Learning', 'NLP', 'Statistics'],
    grade: 'Senior',
    experience_years: 5,
    work_format: 'Remote',
    source: 'Зовнішній кандидат',
    summary: 'Спеціалістка з машинного навчання та рекомендаційних систем, досвід впровадження NLP та гібридного ранжування.',
  },
  {
    specialist_id: 108,
    full_name: 'Литвин Тарас Михайлович',
    department: 'Продуктовий підрозділ',
    specialization: 'Frontend & UI',
    skills: ['JavaScript', 'TypeScript', 'React', 'HTML/CSS', 'REST API', 'Git'],
    grade: 'Middle',
    experience_years: 3,
    work_format: 'Office',
    source: 'Проєктна ротація',
    summary: 'Веб-розробник із упевненим знанням React та TypeScript, орієнтований на швидке прототипування інтерфейсів.',
  },
  {
    specialist_id: 109,
    full_name: 'Поліщук Роман Євгенович',
    department: 'Служба інформаційної безпеки',
    specialization: 'DevOps & Security',
    skills: ['AWS', 'Kubernetes', 'OWASP', 'Linux', 'Terraform', 'SIEM', 'Docker'],
    grade: 'Senior',
    experience_years: 6,
    work_format: 'Hybrid',
    source: 'Зовнішній кандидат',
    summary: 'Експерт із хмарної безпеки та DevSecOps, проводив аудит Kubernetes-кластерів і налаштовував SIEM-моніторинг.',
  },
  {
    specialist_id: 110,
    full_name: 'Кравченко Софія Дмитрівна',
    department: 'Відділ забезпечення якості',
    specialization: 'Quality Assurance',
    skills: ['Test Design', 'API Testing', 'Postman', 'SQL', 'Playwright', 'Git'],
    grade: 'Middle',
    experience_years: 2.5,
    work_format: 'Hybrid',
    source: 'Внутрішній резерв',
    summary: 'QA-інженерка з досвідом функціонального та API-тестування, активно розвиває автоматизацію на Playwright.',
  },
  {
    specialist_id: 111,
    full_name: 'Данилюк Максим Романович',
    department: 'Зовнішній ринок',
    specialization: 'Backend Engineering',
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker', 'Kubernetes', 'REST API'],
    grade: 'Senior',
    experience_years: 6,
    work_format: 'Remote',
    source: 'Зовнішній кандидат',
    summary: 'Enterprise Java-розробник, має досвід побудови розподілених систем, Docker та PostgreSQL.',
  },
  {
    specialist_id: 112,
    full_name: 'Романенко Катерина Юріївна',
    department: 'Академічний кадровий резерв',
    specialization: 'Data & Analytics',
    skills: ['SQL', 'Python', 'Pandas', 'Power BI', 'Excel', 'Statistics'],
    grade: 'Junior',
    experience_years: 1,
    work_format: 'Hybrid',
    source: 'Зовнішній кандидат',
    summary: 'Молодша аналітикиня даних з фокусом на SQL, Python та візуалізацію HR-показників у Power BI.',
  },
];

export const DEMO_INTERACTIONS: Interaction[] = [
  // Position 1 (Senior Backend Python)
  { position_id: 1, specialist_id: 101, rating: 5.0, evaluator_role: 'Tech Lead', timestamp: '2026-09-10' },
  { position_id: 1, specialist_id: 106, rating: 4.0, evaluator_role: 'HR BP', timestamp: '2026-09-12' },
  { position_id: 1, specialist_id: 111, rating: 3.5, evaluator_role: 'Tech Lead', timestamp: '2026-09-14' },
  { position_id: 1, specialist_id: 105, rating: 2.5, evaluator_role: 'Architect', timestamp: '2026-09-15' },
  { position_id: 1, specialist_id: 103, rating: 1.5, evaluator_role: 'HR BP', timestamp: '2026-09-16' },

  // Position 2 (Lead Data Engineer)
  { position_id: 2, specialist_id: 102, rating: 5.0, evaluator_role: 'Head of Data', timestamp: '2026-09-18' },
  { position_id: 2, specialist_id: 107, rating: 4.5, evaluator_role: 'Head of Data', timestamp: '2026-09-19' },
  { position_id: 2, specialist_id: 101, rating: 3.0, evaluator_role: 'HR BP', timestamp: '2026-09-20' },
  { position_id: 2, specialist_id: 104, rating: 2.0, evaluator_role: 'HR BP', timestamp: '2026-09-21' },

  // Position 3 (Senior Frontend)
  { position_id: 3, specialist_id: 103, rating: 5.0, evaluator_role: 'Frontend Lead', timestamp: '2026-09-23' },
  { position_id: 3, specialist_id: 108, rating: 4.0, evaluator_role: 'Frontend Lead', timestamp: '2026-09-25' },
  { position_id: 3, specialist_id: 106, rating: 2.5, evaluator_role: 'HR BP', timestamp: '2026-09-26' },
  { position_id: 3, specialist_id: 110, rating: 2.0, evaluator_role: 'HR BP', timestamp: '2026-09-27' },

  // Position 4 (QA Automation Lead)
  { position_id: 4, specialist_id: 104, rating: 5.0, evaluator_role: 'QA Director', timestamp: '2026-09-29' },
  { position_id: 4, specialist_id: 110, rating: 4.0, evaluator_role: 'QA Director', timestamp: '2026-10-01' },
  { position_id: 4, specialist_id: 101, rating: 2.5, evaluator_role: 'Tech Lead', timestamp: '2026-10-02' },
  { position_id: 4, specialist_id: 106, rating: 3.0, evaluator_role: 'HR BP', timestamp: '2026-10-03' },

  // Position 5 (DevOps / SRE)
  { position_id: 5, specialist_id: 105, rating: 5.0, evaluator_role: 'VP Infra', timestamp: '2026-10-05' },
  { position_id: 5, specialist_id: 109, rating: 4.5, evaluator_role: 'VP Infra', timestamp: '2026-10-06' },
  { position_id: 5, specialist_id: 111, rating: 3.0, evaluator_role: 'Architect', timestamp: '2026-10-07' },
  { position_id: 5, specialist_id: 101, rating: 3.0, evaluator_role: 'Architect', timestamp: '2026-10-08' },
  { position_id: 5, specialist_id: 104, rating: 2.5, evaluator_role: 'HR BP', timestamp: '2026-10-09' },

  // Position 6 (Middle Python)
  { position_id: 6, specialist_id: 106, rating: 5.0, evaluator_role: 'Tech Lead', timestamp: '2026-10-11' },
  { position_id: 6, specialist_id: 101, rating: 4.5, evaluator_role: 'Tech Lead', timestamp: '2026-10-12' },
  { position_id: 6, specialist_id: 107, rating: 3.5, evaluator_role: 'HR BP', timestamp: '2026-10-13' },
  { position_id: 6, specialist_id: 111, rating: 3.5, evaluator_role: 'Tech Lead', timestamp: '2026-10-14' },
  { position_id: 6, specialist_id: 108, rating: 2.0, evaluator_role: 'HR BP', timestamp: '2026-10-15' },

  // Position 7 (Data Scientist / Recommender Systems)
  { position_id: 7, specialist_id: 107, rating: 5.0, evaluator_role: 'Head of Data', timestamp: '2026-10-17' },
  { position_id: 7, specialist_id: 102, rating: 4.5, evaluator_role: 'Head of Data', timestamp: '2026-10-18' },
  { position_id: 7, specialist_id: 101, rating: 3.5, evaluator_role: 'Tech Lead', timestamp: '2026-10-19' },
  { position_id: 7, specialist_id: 106, rating: 3.0, evaluator_role: 'HR BP', timestamp: '2026-10-20' },
  { position_id: 7, specialist_id: 103, rating: 1.5, evaluator_role: 'HR BP', timestamp: '2026-10-21' },

  // Position 8 (Middle Frontend)
  { position_id: 8, specialist_id: 108, rating: 5.0, evaluator_role: 'Frontend Lead', timestamp: '2026-10-22' },
  { position_id: 8, specialist_id: 103, rating: 4.5, evaluator_role: 'Frontend Lead', timestamp: '2026-10-23' },
  { position_id: 8, specialist_id: 110, rating: 2.5, evaluator_role: 'HR BP', timestamp: '2026-10-24' },
  { position_id: 8, specialist_id: 105, rating: 1.5, evaluator_role: 'HR BP', timestamp: '2026-10-25' },

  // Position 9 (InfoSec)
  { position_id: 9, specialist_id: 109, rating: 5.0, evaluator_role: 'CISO', timestamp: '2026-10-27' },
  { position_id: 9, specialist_id: 105, rating: 4.5, evaluator_role: 'CISO', timestamp: '2026-10-28' },
  { position_id: 9, specialist_id: 111, rating: 3.0, evaluator_role: 'Architect', timestamp: '2026-10-29' },
  { position_id: 9, specialist_id: 102, rating: 2.0, evaluator_role: 'HR BP', timestamp: '2026-10-30' },
  { position_id: 9, specialist_id: 104, rating: 2.5, evaluator_role: 'HR BP', timestamp: '2026-11-01' },
  { position_id: 9, specialist_id: 108, rating: 1.5, evaluator_role: 'HR BP', timestamp: '2026-11-02' },
];

export const DEMO_DATASET: DatasetBundle = {
  id: 'demo',
  name: 'Демонстраційний набір (10 посад / 12 фахівців)',
  description: 'Контрольний набір даних організації для перевірки точності обчислень, матриці оцінок HR та тестування холодного старту.',
  positions: DEMO_POSITIONS,
  specialists: DEMO_SPECIALISTS,
  interactions: DEMO_INTERACTIONS,
};

interface DomainTemplate {
  specialization: string;
  department: string;
  roleTitles: string[];
  coreSkills: string[];
  secondarySkills: string[];
}

const DOMAIN_TEMPLATES: DomainTemplate[] = [
  {
    specialization: 'Backend Engineering',
    department: 'Департамент платформної розробки',
    roleTitles: ['Backend Engineer', 'API Platform Developer', 'Microservices Architect', 'Python/Java Engineer'],
    coreSkills: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'REST API', 'Redis'],
    secondarySkills: ['Java', 'Spring Boot', 'Kafka', 'Git', 'GraphQL'],
  },
  {
    specialization: 'Frontend & UI',
    department: 'Продуктовий підрозділ інтерфейсів',
    roleTitles: ['Frontend Developer', 'React UI Engineer', 'Web Platform Lead', 'Design System Engineer'],
    coreSkills: ['TypeScript', 'React', 'Tailwind CSS', 'Next.js', 'HTML/CSS', 'REST API'],
    secondarySkills: ['JavaScript', 'GraphQL', 'Redux', 'Vite', 'Git'],
  },
  {
    specialization: 'Data & Analytics',
    department: 'Аналітичний центр та ML',
    roleTitles: ['Data Engineer', 'Data Analyst', 'ML Recommender Engineer', 'BI Analytics Lead'],
    coreSkills: ['Python', 'SQL', 'Pandas', 'Scikit-learn', 'Power BI', 'ETL'],
    secondarySkills: ['Apache Spark', 'Machine Learning', 'NLP', 'Statistics', 'Airflow'],
  },
  {
    specialization: 'Quality Assurance',
    department: 'Відділ забезпечення якості',
    roleTitles: ['QA Automation Engineer', 'SDET Specialist', 'QA Lead', 'Performance QA Engineer'],
    coreSkills: ['Playwright', 'Selenium', 'API Testing', 'Test Design', 'CI/CD', 'Python'],
    secondarySkills: ['Postman', 'SQL', 'Docker', 'Git', 'JMeter'],
  },
  {
    specialization: 'DevOps & Security',
    department: 'Хмарна інфраструктура та безпека',
    roleTitles: ['DevOps Engineer', 'Site Reliability Engineer', 'Cloud Security Specialist', 'Platform Infra Lead'],
    coreSkills: ['Kubernetes', 'Docker', 'Terraform', 'AWS', 'CI/CD', 'Linux'],
    secondarySkills: ['Prometheus', 'OWASP', 'SIEM', 'Ansible', 'Helm'],
  },
];

const FIRST_NAMES = [
  'Олексій', 'Ірина', 'Дмитро', 'Марина', 'Владислав', 'Артем', 'Наталія', 'Тарас',
  'Роман', 'Софія', 'Максим', 'Катерина', 'Богдан', 'Олена', 'Віталій', 'Анна',
  'Юрій', 'Вікторія', 'Сергій', 'Дарина', 'Ігор', 'Аліна', 'Павло', 'Яна',
];

const LAST_NAMES = [
  'Коваленко', 'Мельник', 'Бондаренко', 'Ткаченко', 'Шевчук', 'Савченко', 'Гончарук', 'Литвин',
  'Поліщук', 'Кравченко', 'Данилюк', 'Романенко', 'Сидоренко', 'Петренко', 'Мороз', 'Олійник',
  'Василенко', 'Марченко', 'Павленко', 'Руденко', 'Захарченко', 'Левченко', 'Гаврилюк', 'Ковальчук',
];

const GRADES: GradeLevel[] = ['Junior', 'Middle', 'Senior', 'Lead'];
const FORMATS: WorkFormat[] = ['Remote', 'Hybrid', 'Office'];
const SOURCES: SpecialistSource[] = ['Внутрішній резерв', 'Зовнішній кандидат', 'Проєктна ротація'];

export function generateExtendedDataset(seed = 42): DatasetBundle {
  const rng = createMulberry32(seed);
  const positions: Position[] = [];
  const specialists: Specialist[] = [];
  const interactions: Interaction[] = [];

  for (let i = 0; i < 24; i++) {
    const tpl = DOMAIN_TEMPLATES[i % DOMAIN_TEMPLATES.length];
    const grade = GRADES[Math.min(3, Math.floor(rng() * 4))];
    const workFormat = FORMATS[Math.floor(rng() * 3)];
    const corePick = tpl.coreSkills.filter(() => rng() > 0.22);
    if (corePick.length < 3) corePick.push(tpl.coreSkills[0], tpl.coreSkills[1], tpl.coreSkills[2]);
    const secPick = tpl.secondarySkills.filter(() => rng() > 0.55);
    const reqSkills = Array.from(new Set([...corePick, ...secPick]));

    positions.push({
      position_id: i + 1,
      title: `${grade} ${tpl.roleTitles[Math.floor(i / DOMAIN_TEMPLATES.length) % tpl.roleTitles.length]}`,
      department: tpl.department,
      specialization: tpl.specialization,
      required_skills: reqSkills,
      grade,
      work_format: workFormat,
      description: `Позиція напрямку ${tpl.specialization} рівня ${grade} (${workFormat}) з вимогами до ${reqSkills.slice(0, 4).join(', ')}.`,
    });
  }

  for (let j = 0; j < 45; j++) {
    const tpl = DOMAIN_TEMPLATES[j % DOMAIN_TEMPLATES.length];
    const grade = GRADES[Math.min(3, Math.floor(rng() * 4))];
    const workFormat = FORMATS[Math.floor(rng() * 3)];
    const source = SOURCES[Math.floor(rng() * 3)];
    const expYears =
      grade === 'Junior' ? 1 : grade === 'Middle' ? 2 + Math.floor(rng() * 2) : grade === 'Senior' ? 4 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 4);

    const skills = new Set<string>();
    for (const sk of tpl.coreSkills) {
      if (rng() > 0.2) skills.add(sk);
    }
    for (const sk of tpl.secondarySkills) {
      if (rng() > 0.45) skills.add(sk);
    }
    // Cross-functional skill noise
    const otherTpl = DOMAIN_TEMPLATES[(j + 1) % DOMAIN_TEMPLATES.length];
    if (rng() > 0.5) {
      skills.add(otherTpl.coreSkills[Math.floor(rng() * otherTpl.coreSkills.length)]);
    }

    const firstName = FIRST_NAMES[j % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(j * 3 + Math.floor(rng() * 5)) % LAST_NAMES.length];

    specialists.push({
      specialist_id: 201 + j,
      full_name: `${lastName} ${firstName}`,
      department: tpl.department,
      specialization: tpl.specialization,
      skills: Array.from(skills),
      grade,
      experience_years: expYears,
      work_format: workFormat,
      source,
      summary: `Фахівець напрямку ${tpl.specialization} (${grade}, ${expYears} р. досвіду). Ключові компетенції: ${Array.from(skills).slice(0, 5).join(', ')}.`,
    });
  }

  // Reserve last 3 specialists as Cold Start profiles (0 interactions)
  const activeSpecialistsCount = specialists.length - 3;

  for (let pIdx = 0; pIdx < positions.length - 1; pIdx++) {
    const pos = positions[pIdx];
    const posSkills = new Set(normalizeSkillsList(pos.required_skills));

    for (let sIdx = 0; sIdx < activeSpecialistsCount; sIdx++) {
      const spec = specialists[sIdx];
      const sameDomain = pos.specialization === spec.specialization;
      // Higher observation probability in same domain + some cross-domain observations
      const observeProb = sameDomain ? 0.58 : 0.18;
      if (rng() > observeProb) continue;

      const specSkills = new Set(normalizeSkillsList(spec.skills));
      let overlap = 0;
      for (const sk of posSkills) {
        if (specSkills.has(sk)) overlap++;
      }
      const jaccardLike = overlap / Math.max(1, posSkills.size);
      const gradeBonus = pos.grade === spec.grade ? 0.8 : Math.abs(GRADES.indexOf(pos.grade) - GRADES.indexOf(spec.grade)) === 1 ? 0.35 : -0.35;
      const formatBonus = pos.work_format === spec.work_format ? 0.25 : 0;
      const domainBonus = sameDomain ? 0.9 : -0.4;
      const noise = (rng() - 0.5) * 0.85;

      const rawScore = 1.6 + jaccardLike * 2.2 + gradeBonus + formatBonus + domainBonus + noise;
      const clamped = Math.max(1.0, Math.min(5.0, Math.round(rawScore * 2) / 2));

      const day = String(1 + ((pIdx * 3 + sIdx) % 28)).padStart(2, '0');
      const month = pIdx < 12 ? '09' : '10';
      interactions.push({
        position_id: pos.position_id,
        specialist_id: spec.specialist_id,
        rating: clamped,
        evaluator_role: sameDomain ? 'Tech Lead' : 'HR BP',
        timestamp: `2026-${month}-${day}`,
      });
    }
  }

  return {
    id: 'extended',
    name: 'Розширений синтетичний набір (24 посади / 45 фахівців)',
    description: 'Згенерований із фіксованим seed=42 набір у 5 предметних напрямках з контрольованою розрідженістю та холодностартовими профілями.',
    positions,
    specialists,
    interactions,
  };
}

export function parseCsvSpecialists(csvText: string): Specialist[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows: Specialist[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 4) continue;
    const get = (key: string, fallback = '') => {
      const idx = header.indexOf(key);
      return idx >= 0 && idx < cols.length ? cols[idx].trim() : fallback;
    };
    const id = Number(get('specialist_id', String(300 + i)));
    if (!Number.isFinite(id) || id <= 0) continue;
    const skillsRaw = get('skills', '');
    const gradeRaw = get('grade', 'Middle');
    const grade: GradeLevel = GRADES.includes(gradeRaw as GradeLevel) ? (gradeRaw as GradeLevel) : 'Middle';
    const formatRaw = get('work_format', 'Hybrid');
    const work_format: WorkFormat = FORMATS.includes(formatRaw as WorkFormat) ? (formatRaw as WorkFormat) : 'Hybrid';

    rows.push({
      specialist_id: id,
      full_name: get('full_name', `Фахівець #${id}`),
      department: get('department', 'Імпортований підрозділ'),
      specialization: get('specialization', 'Backend Engineering'),
      skills: skillsRaw
        .split(/[;|]/)
        .map((s) => s.trim())
        .filter(Boolean),
      grade,
      experience_years: Number(get('experience_years', '3')) || 3,
      work_format,
      source: 'Зовнішній кандидат',
      summary: get('summary', `Імпортований профіль фахівця (${skillsRaw}).`),
    });
  }
  return rows;
}

export function parseCsvInteractions(csvText: string): Interaction[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows: Interaction[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 3) continue;
    const get = (key: string, fallback = '') => {
      const idx = header.indexOf(key);
      return idx >= 0 && idx < cols.length ? cols[idx].trim() : fallback;
    };
    const posId = Number(get('position_id'));
    const specId = Number(get('specialist_id'));
    const rating = Number(get('rating'));
    if (!Number.isFinite(posId) || !Number.isFinite(specId) || !Number.isFinite(rating)) continue;
    if (rating < 1 || rating > 5) continue;

    rows.push({
      position_id: posId,
      specialist_id: specId,
      rating: Math.round(rating * 10) / 10,
      evaluator_role: get('evaluator_role', 'HR Manager'),
      timestamp: get('timestamp', new Date().toISOString().slice(0, 10)),
    });
  }
  return rows;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function specialistsToCsv(specialists: Specialist[]): string {
  const header = 'specialist_id,full_name,department,specialization,skills,grade,experience_years,work_format,summary';
  const rows = specialists.map((s) =>
    [
      s.specialist_id,
      `"${s.full_name.replace(/"/g, '""')}"`,
      `"${s.department.replace(/"/g, '""')}"`,
      `"${s.specialization.replace(/"/g, '""')}"`,
      `"${s.skills.join('; ')}"`,
      s.grade,
      s.experience_years,
      s.work_format,
      `"${s.summary.replace(/"/g, '""')}"`,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
