import * as Crypto from 'expo-crypto';
import {
  onboardingRepository,
  sessionRepository,
  settingsRepository,
  userRepository,
} from '../repositories';
import { User } from '../types/models';
import { createId } from '../utils/id';
import { storageService } from './storageService';

const SESSION_TOKEN_KEY = 'savemoney.session.token';
const SESSION_USER_ID_KEY = 'savemoney.session.userId';

const hashPassword = (password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, password);

export interface RegisterInput {
  fullName: string;
  username: string;
  age: number;
  email: string;
  phoneNumber: string;
  password: string;
}

export const authService = {
  async register(input: RegisterInput): Promise<User> {
    const [existingEmail, existingUsername] = await Promise.all([
      userRepository.getByEmail(input.email),
      userRepository.getByUsername(input.username),
    ]);

    if (existingEmail) {
      throw new Error('An account with this email already exists.');
    }
    if (existingUsername) {
      throw new Error('This username is already taken.');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.create({
      fullName: input.fullName,
      username: input.username,
      age: input.age,
      email: input.email,
      phoneNumber: input.phoneNumber,
      passwordHash,
    });

    await settingsRepository.ensureForUser(user.id, user.preferredCurrency);
    await onboardingRepository.upsert(user.id, { currentStep: 1 });
    await this.createSession(user.id);
    return user;
  },

  async login(identifier: string, password: string): Promise<User> {
    const user = await userRepository.getAuthRecordByLoginIdentifier(identifier);
    if (!user) {
      throw new Error('No account found for this username or email.');
    }

    const passwordHash = await hashPassword(password);
    if (passwordHash !== user.passwordHash) {
      throw new Error('Incorrect password.');
    }

    await this.createSession(user.id);
    return user;
  },

  async logout(userId?: string) {
    const token = await storageService.getItem(SESSION_TOKEN_KEY);
    if (token) {
      const row = await sessionRepository.getByToken(token);
      if (row?.user_id) {
        await sessionRepository.clearForUser(row.user_id);
      } else if (userId) {
        await sessionRepository.clearForUser(userId);
      }
    }

    await storageService.deleteItem(SESSION_TOKEN_KEY);
    await storageService.deleteItem(SESSION_USER_ID_KEY);
  },

  async getSessionUser(): Promise<User | null> {
    const token = await storageService.getItem(SESSION_TOKEN_KEY);
    const userId = await storageService.getItem(SESSION_USER_ID_KEY);
    if (!token || !userId) {
      await this.logout(userId ?? undefined);
      return null;
    }

    const session = await sessionRepository.getByToken(token);
    if (!session || session.user_id !== userId) {
      await this.logout(userId);
      return null;
    }

    const user = await userRepository.getById(userId);
    if (!user) {
      await this.logout(userId);
      return null;
    }
    return user ?? null;
  },

  async createSession(userId: string) {
    const token = createId();
    await sessionRepository.create(userId, token);
    await storageService.setItem(SESSION_TOKEN_KEY, token);
    await storageService.setItem(SESSION_USER_ID_KEY, userId);
  },
};
