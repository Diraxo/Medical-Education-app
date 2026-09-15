import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UUID } from '@/types/entities';
import { generateUUID } from '@/utils/id';

/**
 * Anchors a TIMED test session's real start time so leaving/reopening the
 * screen — or killing the app mid-test — can never grant extra time.
 * Remaining time is always computed as `durationSeconds - (Date.now() -
 * startedAt)`, and `startedAt`/`attemptId` are persisted so they survive a
 * force-kill.
 *
 * Anchors are keyed by testId (not a single shared slot): a student who
 * starts Test A, backs out without finishing, and opens Test B must not
 * have Test B's `begin()` overwrite — and later reset — Test A's clock when
 * they return to it. Each test gets its own independent anchor.
 *
 * Honest limitation: this intentionally does NOT restore answers, the
 * current question index, or any other in-session state after a force-kill
 * — that would require real session persistence this mock phase doesn't
 * have. A killed-and-reopened test resumes with a blank question list and
 * whatever time is honestly left (which may be zero, auto-submitting an
 * all-unanswered attempt) rather than pretending to restore progress.
 */
interface TestAnchor {
  attemptId: UUID;
  startedAt: number;
  durationSeconds: number;
}

interface ActiveTestSessionState {
  anchors: Record<UUID, TestAnchor>;
  /** Reuses the existing anchor for the same testId; otherwise starts a fresh one. */
  begin: (testId: UUID, durationSeconds: number) => { attemptId: UUID; startedAt: number };
  /** Clears one test's anchor, or every anchor on this device when called with no id (e.g. sign-out). */
  clear: (testId?: UUID) => void;
}

export const useActiveTestSessionStore = create<ActiveTestSessionState>()(
  persist(
    (set, get) => ({
      anchors: {},
      begin: (testId, durationSeconds) => {
        const current = get().anchors[testId];
        if (current) {
          return { attemptId: current.attemptId, startedAt: current.startedAt };
        }
        const startedAt = Date.now();
        // Must be a real uuid, not a `testattempt_<timestamp>` label: unlike
        // qbank/customModule attempt ids (DB-generated or mock-only), this
        // one is upserted twice into Supabase's `test_attempts.id` (uuid
        // column) — once in_progress, once reviewed — under the same id.
        const attemptId = generateUUID();
        set((state) => ({ anchors: { ...state.anchors, [testId]: { attemptId, startedAt, durationSeconds } } }));
        return { attemptId, startedAt };
      },
      clear: (testId) =>
        set((state) => {
          if (!testId) return { anchors: {} };
          if (!(testId in state.anchors)) return state;
          const next = { ...state.anchors };
          delete next[testId];
          return { anchors: next };
        }),
    }),
    {
      // v3: bumped to drop any v2-persisted anchor whose attemptId was the
      // old non-uuid `testattempt_<timestamp>` label (rejected by Postgres's
      // uuid column) — a stale one would otherwise be reused by `begin()`
      // forever and keep failing.
      name: 'learnora:active-test-session:v3',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
