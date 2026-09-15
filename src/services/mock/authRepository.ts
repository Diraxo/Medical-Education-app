import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Student } from '@/types/entities';
import type { AuthRepository } from '@/services/api/repositories';
import {
  DEMO_NEW_STUDENT_EMAIL,
  DEMO_NEW_STUDENT_PASSWORD,
  DEMO_STUDENT_EMAIL,
  DEMO_STUDENT_PASSWORD,
} from '@/data/seed/students';
import { mockDb, withLatency } from './db';

const SESSION_KEY = 'learnora:mock-session:v1';

export const authRepository: AuthRepository = {
  async signIn(email: string, password: string) {
    await mockDb.ready();
    const normalizedEmail = email.trim().toLowerCase();

    // Only the seeded demo accounts have a working mock credential check —
    // this must never be wired to a real authentication provider.
    const isValidDemoAccount =
      (normalizedEmail === DEMO_STUDENT_EMAIL && password === DEMO_STUDENT_PASSWORD) ||
      (normalizedEmail === DEMO_NEW_STUDENT_EMAIL && password === DEMO_NEW_STUDENT_PASSWORD);
    if (!isValidDemoAccount) {
      throw new Error('Invalid email or password. Try one of the demo accounts shown below.');
    }

    const student = mockDb.get('students').find((s) => s.email.toLowerCase() === normalizedEmail);
    if (!student) throw new Error('Demo account not found.');

    await AsyncStorage.setItem(SESSION_KEY, student.id);
    return withLatency(student, 400);
  },

  async signOut() {
    await AsyncStorage.removeItem(SESSION_KEY);
  },

  async getCurrentUser(): Promise<Student | undefined> {
    await mockDb.ready();
    const userId = await AsyncStorage.getItem(SESSION_KEY);
    if (!userId) return undefined;
    return mockDb.get('students').find((s) => s.id === userId);
  },
};
