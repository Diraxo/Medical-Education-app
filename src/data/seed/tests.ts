import type { Test } from '@/types/entities';

const now = new Date().toISOString();

function hoursFromNowISO(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function daysFromNowISO(days: number): string {
  return hoursFromNowISO(days * 24);
}

const FMGE_QUESTION_IDS = [
  'q_anat_gen_1',
  'q_anat_upper_bones_1',
  'q_anat_lower_bones_2',
  'q_phys_blood_2',
  'q_pharm_gen_2',
  'q_biochem_metab_2',
];

const NEET_PG_QUESTION_IDS = [
  'q_anat_gen_3',
  'q_anat_upper_bones_1',
  'q_anat_thorax_2',
  'q_anat_thorax_3',
  'q_phys_heart_2',
  'q_micro_bact_2',
  'q_path_inflam_2',
];

const INI_CET_QUESTION_IDS = ['q_anat_upper_muscles_2', 'q_anat_back_2', 'q_anat_thorax_3'];

const VB_QUESTION_IDS = ['q_anat_upper_bones_1', 'q_anat_upper_bones_2', 'q_anat_lower_bones_1'];

export const tests: Test[] = [
  {
    id: 'test_fmge_practice_1',
    examCategoryId: 'exam_fmge',
    title: 'FMGE Practice Test 1',
    description: 'Full practice test covering all subjects',
    type: 'practice',
    questionIds: FMGE_QUESTION_IDS,
    durationSeconds: 10800, // 3 hours
    pricing: { price: { usd: 0, etb: 0 } },
    passingScorePercent: 60,
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'test_neet_pg_mock_1',
    examCategoryId: 'exam_neet_pg',
    title: 'NEET PG Mock Test 1',
    description: 'Mock test simulating actual NEET PG',
    type: 'mock',
    questionIds: NEET_PG_QUESTION_IDS,
    durationSeconds: 7200, // 2 hours
    pricing: { price: { usd: 2.99, etb: 400 } },
    passingScorePercent: 50,
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'test_vb_upcoming',
    examCategoryId: 'exam_fmge',
    title: 'VB Test - 10',
    description: 'Video-based test covering upper and lower limb anatomy',
    type: 'video_based',
    questionIds: VB_QUESTION_IDS,
    durationSeconds: 600, // 10 minutes
    pricing: { price: { usd: 1.49, etb: 200 } },
    passingScorePercent: 60,
    scheduledStartAt: daysFromNowISO(3),
    scheduledEndAt: daysFromNowISO(3.2),
    year: new Date().getFullYear(),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'test_vb_live',
    examCategoryId: 'exam_fmge',
    title: 'VB Test - 11 (Live now)',
    description: 'Video-based test — currently open for attempts',
    type: 'video_based',
    questionIds: VB_QUESTION_IDS,
    durationSeconds: 600,
    pricing: { price: { usd: 1.49, etb: 200 } },
    passingScorePercent: 60,
    scheduledStartAt: hoursFromNowISO(-1),
    scheduledEndAt: hoursFromNowISO(3),
    year: new Date().getFullYear(),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'test_vb_missed',
    examCategoryId: 'exam_neet_pg',
    title: 'VB Test - 9',
    description: 'Video-based test from last week',
    type: 'video_based',
    questionIds: VB_QUESTION_IDS,
    durationSeconds: 600,
    pricing: { price: { usd: 1.49, etb: 200 } },
    passingScorePercent: 60,
    scheduledStartAt: daysFromNowISO(-7),
    scheduledEndAt: daysFromNowISO(-6.9),
    year: new Date().getFullYear(),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'test_predictor_gt',
    examCategoryId: 'exam_ini_cet',
    title: 'Predictor GT',
    description: 'Grand test predicting your INI-CET rank',
    type: 'predictive',
    questionIds: INI_CET_QUESTION_IDS,
    durationSeconds: 5400, // 90 minutes
    pricing: { price: { usd: 3.99, etb: 500 } },
    passingScorePercent: 50,
    scheduledStartAt: daysFromNowISO(5),
    scheduledEndAt: daysFromNowISO(5.25),
    year: new Date().getFullYear(),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
];
