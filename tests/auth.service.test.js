const authService = require('../src/modules/auth/auth.service');
const prisma = require('../src/config/database');
const bcrypt = require('bcryptjs');

// Mock prisma and bcrypt for isolated unit tests
jest.mock('../src/config/database', () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock('bcryptjs', () => ({
  genSalt: jest.fn(),
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('Auth Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should throw error if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'test@zorvyn.com', password: 'password' })
      ).rejects.toThrow('Invalid email or password');
    });

    it('should throw error if user is deactivated', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@zorvyn.com',
        isActive: false,
      });

      await expect(
        authService.login({ email: 'test@zorvyn.com', password: 'password' })
      ).rejects.toThrow('Your account has been deactivated');
    });

    it('should throw error if password does not match', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@zorvyn.com',
        isActive: true,
        password: 'hashedpassword',
      });
      bcrypt.compare.mockResolvedValue(false);

      await expect(
        authService.login({ email: 'test@zorvyn.com', password: 'wrongpassword' })
      ).rejects.toThrow('Invalid email or password');
    });

    it('should return user and token on successful login', async () => {
      const mockUser = {
        id: '1',
        email: 'test@zorvyn.com',
        name: 'Test',
        role: 'VIEWER',
        isActive: true,
        password: 'hashedpassword',
      };
      
      prisma.user.findUnique.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(true);

      const result = await authService.login({ email: 'test@zorvyn.com', password: 'password' });

      expect(result).toHaveProperty('token');
      expect(result.user).not.toHaveProperty('password');
      expect(result.user.email).toBe('test@zorvyn.com');
    });
  });
});
