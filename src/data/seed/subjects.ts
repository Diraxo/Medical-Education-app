import type { Subject, Chapter, Topic } from '@/types/entities';
import { lessons as medicalLessons, medicalCourseIds } from './courses.medical';

const now = new Date().toISOString();

const ANATOMY_COURSE_ID = medicalCourseIds.anatomyMastery;
const PHARM_COURSE_ID = medicalCourseIds.clinicalPharmacology;

/**
 * Finds the Lesson a Topic should be derived from (see the Module/Chapter
 * reconciliation note above `Module` in `types/entities.ts`). Looking this
 * up by title against the course actually built in `courses.medical.ts`
 * means the two trees are structurally incapable of drifting apart the way
 * the old, independently-typed Topic content used to.
 */
function lessonFor(courseId: string, title: string) {
  const lesson = medicalLessons.find((l) => l.courseId === courseId && l.title === title);
  if (!lesson) {
    throw new Error(`subjects.ts: no lesson titled "${title}" found in course ${courseId}`);
  }
  return lesson;
}

/**
 * Medical education hierarchy for Phase 3B: Subject -> Chapter -> Topic.
 * Question records referencing these ids live in `questions.medical.ts`,
 * which imports `subjects` from here (one-directional) to resolve each
 * question's `courseId` from its subject.
 *
 * Anatomy and Pharmacology are linked to real courses via `courseId`
 * (the authoritative Course<->Subject relationship — see `Subject` in
 * types/entities.ts). The other subjects below intentionally have no
 * `courseId`: they back QBank/Test question categories only and have no
 * paid course yet, which is a legitimate product state, not a bug.
 */
export const subjects: Subject[] = [
  {
    id: 'subj_anatomy',
    categoryId: 'cat_medical',
    courseId: ANATOMY_COURSE_ID,
    name: 'Anatomy',
    slug: 'anatomy',
    description: 'Study of body structure',
    icon: 'body-outline',
    order: 1,
    chapterIds: [
      'chap_anatomy_general',
      'chap_anatomy_upper',
      'chap_anatomy_lower',
      'chap_anatomy_thorax',
      'chap_anatomy_abdomen_pelvis',
      'chap_anatomy_back',
    ],
    topicCount: 7,
    // Independently priced, lower than the linked course — a course owner
    // already has access via Subject.courseId (see subjectAccess.ts).
    pricing: { price: { usd: 9.99, etb: 1300 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'subj_physiology',
    categoryId: 'cat_medical',
    name: 'Physiology',
    slug: 'physiology',
    description: 'Study of body functions',
    icon: 'pulse-outline',
    order: 2,
    chapterIds: ['chap_phys_cardio'],
    topicCount: 2,
    // No linked course yet — a QBank-only category, free.
    pricing: { price: { usd: 0, etb: 0 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'subj_pharmacology',
    categoryId: 'cat_medical',
    courseId: PHARM_COURSE_ID,
    name: 'Pharmacology',
    slug: 'pharmacology',
    description: 'Study of drug action and therapeutics',
    icon: 'flask-outline',
    order: 3,
    chapterIds: ['chap_pharm_general'],
    topicCount: 1,
    // Independently priced, lower than the linked course.
    pricing: { price: { usd: 7.99, etb: 1000 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'subj_pathology',
    categoryId: 'cat_medical',
    name: 'Pathology',
    slug: 'pathology',
    description: 'Study of disease processes',
    icon: 'medkit-outline',
    order: 4,
    chapterIds: ['chap_path_general'],
    topicCount: 1,
    pricing: { price: { usd: 0, etb: 0 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'subj_microbiology',
    categoryId: 'cat_medical',
    name: 'Microbiology',
    slug: 'microbiology',
    description: 'Study of microorganisms and infectious disease',
    icon: 'bug-outline',
    order: 5,
    chapterIds: ['chap_micro_bacteriology'],
    topicCount: 1,
    pricing: { price: { usd: 0, etb: 0 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'subj_biochemistry',
    categoryId: 'cat_medical',
    name: 'Biochemistry',
    slug: 'biochemistry',
    description: 'Study of chemical processes within and related to living organisms',
    icon: 'flask-outline',
    order: 6,
    chapterIds: ['chap_biochem_metabolism'],
    topicCount: 1,
    pricing: { price: { usd: 0, etb: 0 } },
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
];

export const chapters: Chapter[] = [
  {
    id: 'chap_anatomy_general',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'General Anatomy',
    order: 0,
    topicIds: ['topic_anatomy_general_terminology'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_anatomy_upper',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'Upper Limb',
    order: 1,
    topicIds: ['topic_anatomy_upper_bones', 'topic_anatomy_upper_muscles'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_anatomy_lower',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'Lower Limb',
    order: 2,
    topicIds: ['topic_anatomy_lower_bones'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_anatomy_thorax',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'Thorax',
    order: 3,
    topicIds: ['topic_anatomy_thorax_heart_lungs'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_anatomy_abdomen_pelvis',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'Abdomen & Pelvis',
    order: 4,
    topicIds: ['topic_anatomy_abdomen_organs'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_anatomy_back',
    subjectId: 'subj_anatomy',
    courseId: ANATOMY_COURSE_ID,
    title: 'Back',
    order: 5,
    topicIds: ['topic_anatomy_back_spine'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_phys_cardio',
    subjectId: 'subj_physiology',
    title: 'Cardiovascular System',
    order: 1,
    topicIds: ['topic_phys_cardio_heart', 'topic_phys_cardio_blood'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_pharm_general',
    subjectId: 'subj_pharmacology',
    courseId: PHARM_COURSE_ID,
    title: 'General Principles',
    order: 1,
    topicIds: ['topic_pharm_general_principles'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_path_general',
    subjectId: 'subj_pathology',
    title: 'General Pathology',
    order: 1,
    topicIds: ['topic_path_general_inflammation'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_micro_bacteriology',
    subjectId: 'subj_microbiology',
    title: 'Bacteriology',
    order: 1,
    topicIds: ['topic_micro_bacteriology_intro'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'chap_biochem_metabolism',
    subjectId: 'subj_biochemistry',
    title: 'Metabolism',
    order: 1,
    topicIds: ['topic_biochem_metabolism_overview'],
    status: 'published',
    createdAt: now,
    updatedAt: now,
  },
];

export const topics: Topic[] = [
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Anatomical Terminology & Planes');
    return {
      id: 'topic_anatomy_general_terminology',
      chapterId: 'chap_anatomy_general',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_gen_1', 'q_anat_gen_2', 'q_anat_gen_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Bones of the Upper Limb');
    return {
      id: 'topic_anatomy_upper_bones',
      chapterId: 'chap_anatomy_upper',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_upper_bones_1', 'q_anat_upper_bones_2', 'q_anat_upper_bones_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Muscles of the Upper Limb');
    return {
      id: 'topic_anatomy_upper_muscles',
      chapterId: 'chap_anatomy_upper',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 2,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_upper_muscles_1', 'q_anat_upper_muscles_2', 'q_anat_upper_muscles_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Bones of the Lower Limb');
    return {
      id: 'topic_anatomy_lower_bones',
      chapterId: 'chap_anatomy_lower',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_lower_bones_1', 'q_anat_lower_bones_2', 'q_anat_lower_bones_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Heart & Lungs in the Thoracic Cavity');
    return {
      id: 'topic_anatomy_thorax_heart_lungs',
      chapterId: 'chap_anatomy_thorax',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_thorax_1', 'q_anat_thorax_2', 'q_anat_thorax_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'Organs of the Abdomen & Pelvis');
    return {
      id: 'topic_anatomy_abdomen_organs',
      chapterId: 'chap_anatomy_abdomen_pelvis',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_abdomen_1', 'q_anat_abdomen_2', 'q_anat_abdomen_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  (() => {
    const lesson = lessonFor(ANATOMY_COURSE_ID, 'The Vertebral Column');
    return {
      id: 'topic_anatomy_back_spine',
      chapterId: 'chap_anatomy_back',
      subjectId: 'subj_anatomy',
      courseId: ANATOMY_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_anat_back_1', 'q_anat_back_2', 'q_anat_back_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  {
    id: 'topic_phys_cardio_heart',
    chapterId: 'chap_phys_cardio',
    subjectId: 'subj_physiology',
    title: 'Heart Anatomy and Function',
    order: 1,
    kind: 'video',
    durationSeconds: 1500,
    resourceIds: [],
    questionIds: ['q_phys_heart_1', 'q_phys_heart_2', 'q_phys_heart_3'],
    isPreview: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'topic_phys_cardio_blood',
    chapterId: 'chap_phys_cardio',
    subjectId: 'subj_physiology',
    title: 'Blood Circulation',
    order: 2,
    kind: 'video',
    durationSeconds: 1300,
    resourceIds: [],
    questionIds: ['q_phys_blood_1', 'q_phys_blood_2', 'q_phys_blood_3'],
    isPreview: false,
    createdAt: now,
    updatedAt: now,
  },
  (() => {
    const lesson = lessonFor(PHARM_COURSE_ID, 'Pharmacokinetics & Pharmacodynamics');
    return {
      id: 'topic_pharm_general_principles',
      chapterId: 'chap_pharm_general',
      subjectId: 'subj_pharmacology',
      courseId: PHARM_COURSE_ID,
      lessonId: lesson.id,
      title: lesson.title,
      order: 1,
      kind: lesson.kind === 'assignment' ? 'interactive' : lesson.kind,
      durationSeconds: lesson.durationSeconds,
      videoSourceId: lesson.videoSourceId,
      resourceIds: lesson.resourceIds,
      questionIds: ['q_pharm_gen_1', 'q_pharm_gen_2', 'q_pharm_gen_3'],
      isPreview: lesson.isPreview,
      createdAt: now,
      updatedAt: now,
    } satisfies Topic;
  })(),
  {
    id: 'topic_path_general_inflammation',
    chapterId: 'chap_path_general',
    subjectId: 'subj_pathology',
    title: 'Acute & Chronic Inflammation',
    order: 1,
    kind: 'video',
    durationSeconds: 1000,
    resourceIds: [],
    questionIds: ['q_path_inflam_1', 'q_path_inflam_2', 'q_path_inflam_3'],
    isPreview: false,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'topic_micro_bacteriology_intro',
    chapterId: 'chap_micro_bacteriology',
    subjectId: 'subj_microbiology',
    title: 'Introduction to Bacterial Structure',
    order: 1,
    kind: 'video',
    durationSeconds: 900,
    resourceIds: [],
    questionIds: ['q_micro_bact_1', 'q_micro_bact_2', 'q_micro_bact_3'],
    isPreview: false,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'topic_biochem_metabolism_overview',
    chapterId: 'chap_biochem_metabolism',
    subjectId: 'subj_biochemistry',
    title: 'Overview of Carbohydrate Metabolism',
    order: 1,
    kind: 'video',
    durationSeconds: 950,
    resourceIds: [],
    questionIds: ['q_biochem_metab_1', 'q_biochem_metab_2', 'q_biochem_metab_3'],
    isPreview: false,
    createdAt: now,
    updatedAt: now,
  },
];
