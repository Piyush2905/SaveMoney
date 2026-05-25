import { registerSchema } from '../utils/schemas';

describe('auth validation', () => {
  it('rejects weak registration passwords', () => {
    const result = registerSchema.safeParse({
      fullName: 'Ava Money',
      username: 'ava.money',
      age: 24,
      email: 'ava@example.com',
      phoneNumber: '+15555550123',
      password: 'password',
      confirmPassword: 'password',
    });

    expect(result.success).toBe(false);
  });
});
