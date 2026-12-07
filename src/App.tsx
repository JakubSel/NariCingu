import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import LegacyRedirect from './components/LegacyRedirect';
import GrammarIndex from './features/grammar/GrammarIndex';
import GrammarTopicPage from './features/grammar/GrammarTopicPage';
import PracticeLayout from './features/practice/PracticeLayout';
import RulesPage from './features/rules/RulesPage';
import { StoriesLibrary, StoryReader } from './features/stories';
import VocabularyPage from './features/vocabulary/VocabularyPage';
import { ContentProvider } from './lib/content';
import { ROUTES } from './lib/routes';
import DailyPractice from './pages/DailyPractice';
import Dashboard from './pages/Dashboard';
import Hangul from './pages/Hangul';
import Listening from './pages/Listening';
import ListeningSession from './pages/ListeningSession';
import NotFound from './pages/NotFound';
import Settings from './pages/Settings';
import TrainerLesson from './pages/TrainerLesson';
import TrainerList from './pages/TrainerList';
import Writing from './pages/Writing';

const rel = (path: string) => path.replace(/^\//, '');

// The exercises (generators, items, pictures) are loaded only when the tab is opened.
const ExercisesPage = lazy(() => import('./features/exercises/ExercisesPage'));
const PicturesPage = lazy(() => import('./features/pictures/PicturesPage'));
const ScenesPage = lazy(() => import('./features/scenes/ScenesPage'));
const ScenePlayer = lazy(() => import('./features/scenes/ScenePlayer'));

// HashRouter works on GitHub Pages without server-side redirects (no 404 on reload).
export default function App() {
  return (
    <ContentProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path={rel(ROUTES.daily)} element={<DailyPractice />} />
            <Route path={rel(ROUTES.hangul)} element={<Hangul />} />
            <Route path={rel(ROUTES.vocabulary)} element={<VocabularyPage />} />
            <Route path={rel(ROUTES.grammar)} element={<GrammarIndex />} />
            <Route path={`${rel(ROUTES.grammar)}/:id`} element={<GrammarTopicPage />} />
            <Route path={rel(ROUTES.exercises)} element={
                <Suspense fallback={null}>
                  <ExercisesPage />
                </Suspense>
              } />
            <Route path={rel(ROUTES.scenes)} element={
                <Suspense fallback={null}>
                  <ScenesPage />
                </Suspense>
              } />
            <Route path={`${rel(ROUTES.scenes)}/:id`} element={
                <Suspense fallback={null}>
                  <ScenePlayer />
                </Suspense>
              } />
            <Route path={rel(ROUTES.pictures)} element={
                <Suspense fallback={null}>
                  <PicturesPage />
                </Suspense>
              } />
            <Route path={rel(ROUTES.rules)} element={<RulesPage />} />
            <Route path={`${rel(ROUTES.rules)}/:ruleId`} element={<RulesPage />} />
            <Route path={rel(ROUTES.practice)} element={<PracticeLayout />}>
              <Route index element={<Navigate to={ROUTES.pronunciation} replace />} />
              <Route path="vyslovnost" element={<TrainerList />} />
              <Route path="vyslovnost/:id" element={<TrainerLesson />} />
              <Route path="pocuvanie" element={<Listening />} />
              <Route path="pocuvanie/:id" element={<ListeningSession />} />
              <Route path="pisanie" element={<Writing />} />
            </Route>
            <Route path={rel(ROUTES.stories)} element={<StoriesLibrary />} />
            <Route path={`${rel(ROUTES.stories)}/:id`} element={<StoryReader />} />
            <Route path={rel(ROUTES.settings)} element={<Settings />} />
            {/* old routes -> new locations */}
            {['trener', 'pocuvanie', 'pisanie', 'slovicka', 'asimilacia'].map((p) => (
              <Route key={p} path={`${p}/*`} element={<LegacyRedirect />} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </ContentProvider>
  );
}
