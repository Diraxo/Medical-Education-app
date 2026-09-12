import { buildCourse, mergeCollections } from './builder';

/**
 * Medical courses. These are ordinary `Course` records — enrollment,
 * pricing, progress and certificates all work exactly the way they do for
 * the generic courses in `courses.featured.ts`.
 *
 * The Course<->Subject link is authored on the Subject side
 * (`Subject.courseId` in `subjects.ts`), which imports `medicalCourseIds`
 * and this file's built `lessons` so the Subject/Chapter/Topic content for
 * Anatomy and Pharmacology can copy its video/duration/preview fields
 * straight from the matching Lesson below instead of re-authoring them —
 * see the Module/Chapter reconciliation note above `Module` in
 * `types/entities.ts`. Modules below intentionally group lessons by
 * teaching pace (e.g. "Upper & Lower Limb" together), which can differ from
 * how Subject/Chapter groups the same lessons by anatomical region — both
 * are valid views over the same underlying Lesson content.
 */
const anatomyMastery = buildCourse({
  instructorId: 'instr_khadar_yusuf',
  categoryId: 'cat_medical',
  subcategoryId: 'sub_basic_medical_sciences',
  title: 'Anatomy Mastery',
  subtitle: 'A structured, exam-focused tour of human anatomy for medical students',
  description:
    'Build a rock-solid foundation in human anatomy — from terminology and the upper and lower limbs through the thorax, abdomen, pelvis, and back — with the same structure used by our Subject > Chapter > Topic question bank and practice tests.',
  learningOutcomes: [
    'Use correct anatomical terminology and planes of reference',
    'Identify the major bones, muscles, and nerves of the limbs',
    'Describe the organization of the thoracic and abdominopelvic cavities',
    'Apply anatomical landmarks to common clinical scenarios',
  ],
  requirements: ['Enrollment in a pre-clinical medical program (or equivalent self-study)'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1580281657702-257584239a55?w=800',
  level: 'intermediate',
  price: { usd: 39.99, etb: 5200 },
  tags: ['anatomy', 'medical', 'fmge', 'neet-pg'],
  ratingSeed: 4.9,
  studentCountSeed: 3600,
  createdDaysAgo: 90,
  examCategoryIds: ['exam_fmge', 'exam_neet_pg'],
  modules: [
    {
      title: 'Foundations',
      lessons: [
        {
          title: 'Anatomical Terminology & Planes',
          durationSeconds: 720,
          isPreview: true,
          resource: { title: 'Terminology Reference Sheet', kind: 'pdf', fileSizeBytes: 380_000 },
        },
      ],
    },
    {
      title: 'Upper & Lower Limb',
      lessons: [
        { title: 'Bones of the Upper Limb', durationSeconds: 900 },
        { title: 'Muscles of the Upper Limb', durationSeconds: 1200 },
        {
          title: 'Bones of the Lower Limb',
          durationSeconds: 1100,
          quiz: {
            title: 'Limb Anatomy Check',
            questions: [
              {
                prompt: 'Which bone is the longest and strongest in the human body?',
                explanation: 'The femur is both the longest and the strongest bone in the body.',
                choices: [
                  { text: 'Femur', isCorrect: true },
                  { text: 'Tibia', isCorrect: false },
                  { text: 'Humerus', isCorrect: false },
                  { text: 'Fibula', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Trunk',
      lessons: [
        { title: 'Heart & Lungs in the Thoracic Cavity', durationSeconds: 1000 },
        { title: 'Organs of the Abdomen & Pelvis', durationSeconds: 1050 },
        { title: 'The Vertebral Column', durationSeconds: 950 },
      ],
    },
  ],
});

const clinicalPharmacology = buildCourse({
  instructorId: 'instr_khadar_yusuf',
  categoryId: 'cat_medical',
  subcategoryId: 'sub_clinical_medicine',
  title: 'Clinical Pharmacology Essentials',
  subtitle: 'Core pharmacokinetic and pharmacodynamic principles for clinical practice',
  description:
    'A focused course on how drugs move through and act on the body — pharmacokinetics, pharmacodynamics, and the reasoning exam boards test most often — paired with a dedicated Pharmacology question bank.',
  learningOutcomes: [
    'Explain absorption, distribution, metabolism, and excretion (ADME)',
    'Differentiate agonists, antagonists, and partial agonists',
    'Apply half-life and clearance concepts to dosing scenarios',
  ],
  requirements: ['Basic physiology knowledge recommended'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=800',
  level: 'intermediate',
  price: { usd: 34.99, etb: 4500 },
  tags: ['pharmacology', 'medical', 'fmge'],
  ratingSeed: 4.8,
  studentCountSeed: 2100,
  createdDaysAgo: 45,
  examCategoryIds: ['exam_fmge'],
  modules: [
    {
      title: 'General Principles',
      lessons: [
        { title: 'Pharmacokinetics & Pharmacodynamics', durationSeconds: 1100, isPreview: true },
        {
          title: 'Half-Life, Clearance & Dosing',
          durationSeconds: 800,
          quiz: {
            title: 'Pharmacology Basics Check',
            questions: [
              {
                prompt: 'The time for plasma drug concentration to fall by half is called the:',
                explanation: 'This is the definition of a drug’s half-life.',
                choices: [
                  { text: 'Half-life', isCorrect: true },
                  { text: 'Bioavailability', isCorrect: false },
                  { text: 'Clearance', isCorrect: false },
                  { text: 'Onset time', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
});

const merged = mergeCollections([anatomyMastery, clinicalPharmacology]);

export const courses = merged.courses;
export const modules = merged.modules;
export const lessons = merged.lessons;
export const resources = merged.resources;
export const quizzes = merged.quizzes;
export const questions = merged.questions;
export const choices = merged.choices;
export const videoSources = merged.videoSources;

export const medicalCourseIds = {
  anatomyMastery: anatomyMastery.courses[0].id,
  clinicalPharmacology: clinicalPharmacology.courses[0].id,
};
