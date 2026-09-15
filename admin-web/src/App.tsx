import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireAuth, RequireAdmin } from './components/RequireAuth';
import { SignInPage } from './pages/SignIn';
import { DashboardPage } from './pages/Dashboard';
import { CategoriesPage } from './pages/taxonomy/CategoriesPage';
import { CoursesListPage } from './pages/courses/CoursesListPage';
import { CourseDetailPage } from './pages/courses/CourseDetailPage';
import { SubjectsListPage } from './pages/subjects/SubjectsListPage';
import { SubjectDetailPage } from './pages/subjects/SubjectDetailPage';
import { QuestionsListPage } from './pages/questions/QuestionsListPage';
import { QuestionEditorPage } from './pages/questions/QuestionEditorPage';
import { ExamCategoriesPage } from './pages/examCategories/ExamCategoriesPage';
import { TestsListPage } from './pages/tests/TestsListPage';
import { TestEditorPage } from './pages/tests/TestEditorPage';
import { QuizzesListPage } from './pages/quizzes/QuizzesListPage';
import { QuizEditorPage } from './pages/quizzes/QuizEditorPage';
import { AchievementsPage } from './pages/achievements/AchievementsPage';
import { QbankProductsPage } from './pages/qbank/QbankProductsPage';
import { QotdPage } from './pages/qotd/QotdPage';
import { PromotionsPage } from './pages/promotions/PromotionsPage';
import { DiscountsPage } from './pages/promotions/DiscountsPage';
import { BundlesListPage } from './pages/bundles/BundlesListPage';
import { BundleDetailPage } from './pages/bundles/BundleDetailPage';
import { InstructorsListPage } from './pages/instructors/InstructorsListPage';
import { InstructorDetailPage } from './pages/instructors/InstructorDetailPage';
import { StudentsListPage } from './pages/students/StudentsListPage';
import { StudentDetailPage } from './pages/students/StudentDetailPage';

export default function App() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignInPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="courses" element={<CoursesListPage />} />
        <Route path="courses/:id" element={<CourseDetailPage />} />
        <Route path="subjects" element={<SubjectsListPage />} />
        <Route path="subjects/:id" element={<SubjectDetailPage />} />
        <Route path="questions" element={<QuestionsListPage />} />
        <Route path="questions/new" element={<QuestionEditorPage />} />
        <Route path="questions/:id" element={<QuestionEditorPage />} />
        <Route path="exam-categories" element={<ExamCategoriesPage />} />
        <Route path="tests" element={<TestsListPage />} />
        <Route path="tests/:id" element={<TestEditorPage />} />
        <Route path="quizzes" element={<QuizzesListPage />} />
        <Route path="quizzes/:id" element={<QuizEditorPage />} />
        <Route path="qbank-products" element={<QbankProductsPage />} />
        <Route path="qotd" element={<QotdPage />} />
        <Route
          path="promotions"
          element={
            <RequireAdmin>
              <PromotionsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="discounts"
          element={
            <RequireAdmin>
              <DiscountsPage />
            </RequireAdmin>
          }
        />
        <Route path="bundles" element={<BundlesListPage />} />
        <Route path="bundles/:id" element={<BundleDetailPage />} />
        <Route
          path="achievements"
          element={
            <RequireAdmin>
              <AchievementsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="instructors"
          element={
            <RequireAdmin>
              <InstructorsListPage />
            </RequireAdmin>
          }
        />
        <Route
          path="instructors/:id"
          element={
            <RequireAdmin>
              <InstructorDetailPage />
            </RequireAdmin>
          }
        />
        <Route
          path="students"
          element={
            <RequireAdmin>
              <StudentsListPage />
            </RequireAdmin>
          }
        />
        <Route
          path="students/:id"
          element={
            <RequireAdmin>
              <StudentDetailPage />
            </RequireAdmin>
          }
        />
      </Route>
    </Routes>
  );
}
