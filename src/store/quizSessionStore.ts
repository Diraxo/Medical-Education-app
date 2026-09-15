import { create } from 'zustand';
import type { UUID } from '@/types/entities';

/**
 * Ephemeral (non-persisted) hand-off between a "configure/start" screen
 * (QBank filters, a Test's detail screen, a Custom Module) and the shared
 * question-attempt session screen at app/qbank/session.tsx. All three
 * contexts practice the SAME unified `Question` model — this store only
 * carries which question ids to show and where to report the result.
 */
export type QuestionSessionMode = 'qbank' | 'test' | 'customModule' | 'topicPractice';

interface QuestionSessionState {
  mode: QuestionSessionMode | null;
  questionIds: UUID[];
  sourceId?: UUID; // testId or customModuleId, when applicable
  title?: string;
  /** Only set for a timed Test session — drives the countdown in app/qbank/session.tsx. */
  durationSeconds?: number;
  start: (args: { mode: QuestionSessionMode; questionIds: UUID[]; sourceId?: UUID; title?: string; durationSeconds?: number }) => void;
  clear: () => void;
}

export const useQuizSessionStore = create<QuestionSessionState>((set) => ({
  mode: null,
  questionIds: [],
  sourceId: undefined,
  title: undefined,
  durationSeconds: undefined,
  start: (args) =>
    set({
      mode: args.mode,
      questionIds: args.questionIds,
      sourceId: args.sourceId,
      title: args.title,
      durationSeconds: args.durationSeconds,
    }),
  clear: () => set({ mode: null, questionIds: [], sourceId: undefined, title: undefined, durationSeconds: undefined }),
}));
