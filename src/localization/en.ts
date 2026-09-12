/**
 * Flat, dot-namespaced translation keys. Every user-facing string in the app
 * should route through `t('namespace.key')` rather than being hardcoded, so
 * that finishing Somali/Amharic translation later is a data change only.
 */
const en = {
  'common.loading': 'Loading…',
  'common.retry': 'Try again',
  'common.seeAll': 'See all',
  'common.continue': 'Continue',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.done': 'Done',
  'common.minutes': 'min',

  'nav.home': 'Home',
  'nav.courses': 'Courses',
  'nav.quiz': 'Quiz',
  'nav.explore': 'Explore',
  'nav.myLearning': 'My Learning',
  'nav.library': 'Library',
  'nav.notifications': 'Notifications',
  'nav.profile': 'Profile',

  'onboarding.title1': 'Learn from real instructors',
  'onboarding.body1': 'Courses built by working professionals across technology, business, languages, and more.',
  'onboarding.title2': 'Learn at your own pace',
  'onboarding.body2': 'Pick up exactly where you left off, on any device, any time.',
  'onboarding.title3': 'Track real progress',
  'onboarding.body3': 'Quizzes, streaks, and certificates that show what you\u2019ve actually learned.',
  'onboarding.getStarted': 'Get Started',
  'onboarding.skip': 'Skip',

  'auth.welcomeBack': 'Welcome back',
  'auth.signInSubtitle': 'Sign in to continue learning',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.signIn': 'Sign In',
  'auth.demoHint': 'Demo account: student@example.com / password',
  'auth.signOut': 'Sign Out',

  'home.greetingMorning': 'Good morning',
  'home.greetingAfternoon': 'Good afternoon',
  'home.greetingEvening': 'Good evening',
  'home.continueLearning': 'Continue Learning',
  'home.categories': 'Categories',
  'home.recommendedForYou': 'Recommended for You',

  'explore.searchPlaceholder': 'Search courses, instructors, topics',
  'explore.filters': 'Filters',
  'explore.noResultsTitle': 'No courses found',
  'explore.noResultsBody': 'Try a different search term or clear your filters.',

  'myLearning.inProgress': 'In Progress',
  'myLearning.completed': 'Completed',
  'myLearning.saved': 'Saved',
  'myLearning.emptyTitle': 'My Learning is empty',
  'myLearning.emptyBody': 'Courses you enroll in will appear here.',
  'myLearning.exploreCourses': 'Explore Courses',

  'library.notes': 'Notes',
  'library.bookmarks': 'Bookmarks',
  'library.certificates': 'Certificates',
  'library.emptyCertificates': 'No certificates yet — finish a course to earn your first one.',

  'profile.stats': 'Learning Statistics',
  'profile.appearance': 'Appearance',
  'profile.language': 'Language',
  'profile.notifications': 'Notifications',
  'profile.support': 'Support',
  'profile.privacy': 'Privacy',

  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',

  'course.enroll': 'Enroll Now',
  'course.continue': 'Continue Learning',
  'course.review': 'Review Course',
  'course.curriculum': 'Curriculum',
  'course.resources': 'Resources',
  'course.instructor': 'Instructor',
  'course.reviews': 'Reviews',
  'course.related': 'Related Courses',
  'course.startLearning': 'Start Learning',
  'course.badgeFree': 'Free',
  'course.badgeOwned': 'Owned',
  'course.badgeContinue': 'Continue',
  'course.purchaseCourse': 'Purchase Course',
  'course.notStartedYet': 'Not started yet',
  'course.inProgress': 'In progress',
  'course.completedStatus': 'Completed',

  'player.tabCourse': 'Course',
  'player.tabResources': 'Resources',
  'player.tabQuiz': 'Quiz',
  'player.tabNotes': 'Notes',
  'player.checkUnderstanding': 'Check your understanding',
  'player.startQuiz': 'Start Quiz',

  'quiz.question': 'Question',
  'quiz.of': 'of',
  'quiz.submit': 'Submit',
  'quiz.next': 'Next',
  'quiz.finish': 'Finish',
  'quiz.yourScore': 'Your Score',
  'quiz.retry': 'Retry Quiz',

  'streak.days': 'day streak',

  'error.genericTitle': 'Something went wrong',
  'error.genericBody': 'Please try again.',
  'error.offlineTitle': 'No internet connection',
  'error.offlineBody': 'Check your connection and try again.',
} as const;

export default en;
export type TranslationKey = keyof typeof en;
