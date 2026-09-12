import { buildCourse, buildPracticeTest, mergeCollections, type BuiltCollections } from './builder';

const webDev = buildCourse({
  instructorId: 'instr_ahmed_warsame',
  categoryId: 'cat_technology',
  subcategoryId: 'sub_web_dev',
  title: 'Modern JavaScript & Web Fundamentals',
  subtitle: 'Build real websites from scratch with HTML, CSS, and modern JavaScript',
  description:
    'A practical, project-based introduction to building for the web. You will go from static pages to interactive, data-driven sites, learning the same fundamentals used by professional web teams.',
  learningOutcomes: [
    'Structure semantic, accessible HTML pages',
    'Style responsive layouts with modern CSS',
    'Write clean, modern JavaScript (ES2020+)',
    'Fetch and render data from an API',
    'Debug real bugs using browser dev tools',
  ],
  requirements: ['A laptop or desktop computer', 'No prior coding experience required'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800',
  level: 'beginner',
  price: { usd: 24.99, etb: 3200 },
  tags: ['javascript', 'html', 'css', 'web'],
  ratingSeed: 4.8,
  studentCountSeed: 2450,
  createdDaysAgo: 260,
  modules: [
    {
      title: 'Getting Started with the Web',
      lessons: [
        {
          title: 'How the Web Actually Works',
          durationSeconds: 420,
          isPreview: true,
          resource: { title: 'Web Basics Cheat Sheet', kind: 'pdf', fileSizeBytes: 420_000 },
        },
        {
          title: 'Your First HTML Page',
          durationSeconds: 540,
          quiz: {
            title: 'HTML Basics Check',
            questions: [
              {
                prompt: 'Which tag defines the largest heading in HTML?',
                explanation: '<h1> represents the highest-level, most important heading on a page.',
                choices: [
                  { text: '<h1>', isCorrect: true },
                  { text: '<heading>', isCorrect: false },
                  { text: '<h6>', isCorrect: false },
                  { text: '<title>', isCorrect: false },
                ],
              },
              {
                prompt: 'Which attribute provides alternative text for an image?',
                explanation: 'The alt attribute describes an image for screen readers and when the image fails to load.',
                choices: [
                  { text: 'title', isCorrect: false },
                  { text: 'alt', isCorrect: true },
                  { text: 'src', isCorrect: false },
                  { text: 'desc', isCorrect: false },
                ],
              },
            ],
          },
        },
        { title: 'Styling with CSS: Boxes and Layout', durationSeconds: 600 },
      ],
    },
    {
      title: 'JavaScript Fundamentals',
      lessons: [
        {
          title: 'Variables, Types, and Functions',
          durationSeconds: 660,
          resource: { title: 'JS Fundamentals Slides', kind: 'slides', fileSizeBytes: 1_200_000 },
        },
        {
          title: 'Working with Arrays and Objects',
          durationSeconds: 600,
          quiz: {
            title: 'JavaScript Basics Check',
            questions: [
              {
                prompt: 'Which keyword declares a block-scoped, reassignable variable?',
                explanation: '`let` is block-scoped and can be reassigned, unlike `const`.',
                choices: [
                  { text: 'var', isCorrect: false },
                  { text: 'let', isCorrect: true },
                  { text: 'const', isCorrect: false },
                  { text: 'function', isCorrect: false },
                ],
              },
            ],
          },
        },
        { title: 'Fetching Data from an API', durationSeconds: 720 },
        { title: 'Project: Build a Weather Dashboard', durationSeconds: 900 },
      ],
    },
  ],
});

const business = buildCourse({
  instructorId: 'instr_hodan_ismail',
  categoryId: 'cat_business',
  subcategoryId: 'sub_entrepreneurship',
  title: 'Start Your Small Business: From Idea to Launch',
  subtitle: 'A practical roadmap for launching a small business in East Africa',
  description:
    'Learn how to validate a business idea, manage starting capital, and launch with confidence — using real examples from small businesses in Mogadishu, Hargeisa, and Kismayo.',
  learningOutcomes: [
    'Validate a business idea before spending money',
    'Build a simple, realistic financial plan',
    'Price products and services correctly',
    'Market a new business with a small budget',
  ],
  requirements: ['No prior business experience needed'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=800',
  level: 'beginner',
  price: { usd: 19.99, etb: 2600 },
  tags: ['business', 'entrepreneurship', 'finance'],
  ratingSeed: 4.7,
  studentCountSeed: 1980,
  createdDaysAgo: 180,
  modules: [
    {
      title: 'Finding and Validating Your Idea',
      lessons: [
        { title: "Ahmed's Story: From Idea to Shop in Jigjiga", durationSeconds: 480, isPreview: true },
        {
          title: 'Talking to Your First Customers',
          durationSeconds: 540,
          resource: { title: 'Customer Interview Worksheet', kind: 'worksheet', fileSizeBytes: 300_000 },
        },
        {
          title: 'Is There Really a Market?',
          durationSeconds: 500,
          quiz: {
            title: 'Idea Validation Check',
            questions: [
              {
                prompt: 'What is the best first step before investing savings into a new business?',
                explanation: 'Talking to potential customers first avoids building something nobody wants to pay for.',
                choices: [
                  { text: 'Buy inventory in bulk', isCorrect: false },
                  { text: 'Talk to potential customers', isCorrect: true },
                  { text: 'Print business cards', isCorrect: false },
                  { text: 'Hire staff', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Money and Pricing',
      lessons: [
        { title: 'Simple Budgeting for a New Business', durationSeconds: 600 },
        {
          title: 'Pricing Your Product or Service',
          durationSeconds: 540,
          resource: { title: 'Pricing Calculator Guide', kind: 'pdf', fileSizeBytes: 380_000 },
        },
        { title: 'Marketing on a Small Budget', durationSeconds: 480 },
      ],
    },
  ],
});

const english = buildCourse({
  instructorId: 'instr_faarax_cabdullahi',
  categoryId: 'cat_languages',
  subcategoryId: 'sub_english',
  title: 'English for Global Opportunities',
  subtitle: 'Build confident spoken and written English for work, study, and travel',
  description:
    'A structured English course focused on the situations learners across the Somali region actually need: job interviews, scholarship applications, emails, and everyday conversation.',
  learningOutcomes: [
    'Hold a confident conversation in everyday English',
    'Write clear, professional emails',
    'Prepare for common English proficiency exams',
  ],
  requirements: ['Basic reading ability in English'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800',
  level: 'intermediate',
  price: { usd: 14.99, etb: 2000 },
  tags: ['english', 'language', 'exam-prep'],
  ratingSeed: 4.9,
  studentCountSeed: 4100,
  createdDaysAgo: 340,
  modules: [
    {
      title: 'Everyday Conversation',
      lessons: [
        { title: 'Introducing Yourself with Confidence', durationSeconds: 360, isPreview: true },
        { title: 'Asking and Answering Questions Naturally', durationSeconds: 420 },
        {
          title: 'Common Mistakes and How to Fix Them',
          durationSeconds: 480,
          quiz: {
            title: 'Conversation Check',
            questions: [
              {
                prompt: 'Which sentence is grammatically correct?',
                explanation: '"She has been working" correctly uses present perfect continuous.',
                choices: [
                  { text: 'She has been working here since three years.', isCorrect: false },
                  { text: 'She has been working here for three years.', isCorrect: true },
                  { text: 'She is working here since three years.', isCorrect: false },
                  { text: 'She working here for three years.', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Professional Writing',
      lessons: [
        {
          title: 'Writing a Professional Email',
          durationSeconds: 480,
          resource: { title: 'Email Templates Pack', kind: 'doc', fileSizeBytes: 210_000 },
        },
        { title: 'Writing a Scholarship or Job Application', durationSeconds: 600 },
      ],
    },
  ],
});

const communication = buildCourse({
  instructorId: 'instr_sagal_nuur',
  categoryId: 'cat_prof_skills',
  subcategoryId: 'sub_communication',
  title: 'Confident Public Speaking & Communication',
  subtitle: 'Speak clearly, lead meetings, and present with confidence',
  description:
    'Practical techniques for speaking in front of groups, running effective meetings, and communicating clearly under pressure — drawn from years of corporate and NGO training across the region.',
  learningOutcomes: [
    'Structure a clear, persuasive talk',
    'Manage nervousness before speaking',
    'Run a focused, productive meeting',
  ],
  requirements: [],
  thumbnailUrl: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800',
  level: 'all_levels',
  price: { usd: 17.99, etb: 2400 },
  tags: ['communication', 'leadership', 'soft-skills'],
  ratingSeed: 4.6,
  studentCountSeed: 1340,
  createdDaysAgo: 90,
  modules: [
    {
      title: 'Speaking with Confidence',
      lessons: [
        { title: 'Why Most People Fear Public Speaking', durationSeconds: 360, isPreview: true },
        { title: 'Structuring a Talk People Remember', durationSeconds: 480 },
        {
          title: 'Managing Nerves Before You Speak',
          durationSeconds: 420,
          quiz: {
            title: 'Speaking Confidence Check',
            questions: [
              {
                prompt: 'What is a recommended technique to reduce nervousness before speaking?',
                explanation: 'Controlled breathing before speaking lowers physical anxiety symptoms.',
                choices: [
                  { text: 'Avoid preparing so you sound natural', isCorrect: false },
                  { text: 'Practice slow, controlled breathing', isCorrect: true },
                  { text: 'Memorize the talk word-for-word', isCorrect: false },
                  { text: 'Speak as fast as possible', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Leading Meetings',
      lessons: [
        { title: 'Running a Meeting That Stays on Track', durationSeconds: 480 },
        { title: 'Giving and Receiving Feedback', durationSeconds: 420 },
      ],
    },
  ],
});

const health = buildCourse({
  instructorId: 'instr_khadar_yusuf',
  categoryId: 'cat_science',
  subcategoryId: 'sub_health_science',
  title: 'Foundations of Human Health & Biology',
  subtitle: 'A clear introduction to how the human body works',
  description:
    'A foundational course covering the basics of human biology and health — built for students preparing for further science study, not just medical students.',
  learningOutcomes: [
    'Describe the major systems of the human body',
    'Explain the basics of nutrition and disease prevention',
    'Read and understand simple health information critically',
  ],
  requirements: ['Basic secondary-school science background is helpful but not required'],
  thumbnailUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800',
  level: 'beginner',
  price: { usd: 22.0, etb: 2900 },
  tags: ['biology', 'health', 'science'],
  ratingSeed: 4.8,
  studentCountSeed: 1620,
  createdDaysAgo: 150,
  modules: [
    {
      title: 'How the Body Works',
      lessons: [
        { title: 'An Overview of Body Systems', durationSeconds: 480, isPreview: true },
        { title: 'The Circulatory and Respiratory Systems', durationSeconds: 540 },
        {
          title: 'The Digestive System and Nutrition',
          durationSeconds: 480,
          resource: { title: 'Body Systems Diagram Pack', kind: 'pdf', fileSizeBytes: 900_000 },
          quiz: {
            title: 'Body Systems Check',
            questions: [
              {
                prompt: 'Which organ pumps blood through the circulatory system?',
                explanation: 'The heart is the muscular organ that pumps blood throughout the body.',
                choices: [
                  { text: 'Liver', isCorrect: false },
                  { text: 'Heart', isCorrect: true },
                  { text: 'Lungs', isCorrect: false },
                  { text: 'Kidney', isCorrect: false },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Staying Healthy',
      lessons: [
        { title: 'Preventing Common Diseases', durationSeconds: 480 },
        { title: 'Understanding Health Information Responsibly', durationSeconds: 420 },
      ],
    },
  ],
});

const livestock = buildCourse({
  instructorId: 'instr_ifrah_mohamud',
  categoryId: 'cat_agriculture',
  subcategoryId: 'sub_livestock',
  title: 'Modern Livestock Management for Pastoralists',
  subtitle: 'Healthier herds and better yields using proven modern techniques',
  description:
    'Practical guidance for pastoralist and farming families around Baidoa and beyond, covering animal health, feeding, and simple record-keeping that increases yield without requiring expensive equipment.',
  learningOutcomes: [
    'Recognize early signs of common livestock illness',
    'Improve feeding practices during dry seasons',
    'Keep simple, useful herd records',
  ],
  requirements: [],
  thumbnailUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800',
  level: 'beginner',
  language: 'so',
  price: { usd: 12.99, etb: 1700 },
  tags: ['agriculture', 'livestock', 'farming'],
  ratingSeed: 4.9,
  studentCountSeed: 640,
  createdDaysAgo: 60,
  modules: [
    {
      title: 'Herd Health Basics',
      lessons: [
        { title: 'Spotting Illness Early', durationSeconds: 420, isPreview: true },
        {
          title: 'Vaccination and Basic Care',
          durationSeconds: 480,
          resource: { title: 'Vaccination Schedule Guide', kind: 'pdf', fileSizeBytes: 260_000 },
        },
      ],
    },
    {
      title: 'Feeding and Records',
      lessons: [
        { title: 'Feeding Well During Dry Season', durationSeconds: 480 },
        { title: 'Keeping Simple Herd Records', durationSeconds: 360 },
      ],
    },
  ],
});

// A course-level practice test attached to the JavaScript course, separate
// from the per-lesson checks, per spec section 11.
const questionsSink: import('@/types/entities').Question[] = [];
const choicesSink: import('@/types/entities').AnswerChoice[] = [];
const webDevPracticeTest = buildPracticeTest({
  courseId: webDev.courses[0].id,
  title: 'Web Fundamentals Practice Test',
  timeLimitSeconds: 900,
  questions: questionsSink,
  choices: choicesSink,
  questionBlueprints: [
    {
      prompt: 'What does CSS stand for?',
      explanation: 'CSS stands for Cascading Style Sheets, used to style HTML documents.',
      choices: [
        { text: 'Cascading Style Sheets', isCorrect: true },
        { text: 'Computer Style Syntax', isCorrect: false },
        { text: 'Creative Styling System', isCorrect: false },
        { text: 'Coded Style Sheets', isCorrect: false },
      ],
    },
    {
      prompt: 'Which function is used to fetch data from an API in modern JavaScript?',
      explanation: '`fetch()` is the built-in browser API for making network requests.',
      choices: [
        { text: 'require()', isCorrect: false },
        { text: 'fetch()', isCorrect: true },
        { text: 'import()', isCorrect: false },
        { text: 'get()', isCorrect: false },
      ],
    },
    {
      prompt: 'Which CSS property controls spacing inside an element, between its content and border?',
      explanation: 'Padding adds space inside an element, between the content and the border.',
      choices: [
        { text: 'margin', isCorrect: false },
        { text: 'padding', isCorrect: true },
        { text: 'border', isCorrect: false },
        { text: 'gap', isCorrect: false },
      ],
    },
  ],
});

export const featured: BuiltCollections = mergeCollections([
  webDev,
  business,
  english,
  communication,
  health,
  livestock,
  { courses: [], modules: [], lessons: [], resources: [], quizzes: [webDevPracticeTest], questions: questionsSink, choices: choicesSink, videoSources: [] },
]);

export const featuredCourseIds = {
  webDev: webDev.courses[0].id,
  business: business.courses[0].id,
  english: english.courses[0].id,
  communication: communication.courses[0].id,
  health: health.courses[0].id,
  livestock: livestock.courses[0].id,
};
