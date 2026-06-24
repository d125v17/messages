import { AuthService } from './auth.service';
import { UnauthorizedException } from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;
  const usersService = {
    createUser: jest.fn(),
    validateUser: jest.fn(),
    getUserById: jest.fn(),
  };
  const jwtService = {
    sign: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(usersService as any, jwtService as any);
  });

  it('returns user id and email after sign-up', async () => {
    usersService.createUser.mockResolvedValue({ id: '1', email: 'user@example.com' });

    await expect(service.signUp({ email: 'user@example.com', password: 'password123' })).resolves.toEqual({
      id: '1',
      email: 'user@example.com',
    });
    expect(usersService.createUser).toHaveBeenCalledWith('user@example.com', 'password123');
  });

  it('throws UnauthorizedException when login fails', async () => {
    usersService.validateUser.mockResolvedValue(null);

    await expect(service.login({ email: 'user@example.com', password: 'password123' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns access token and user data when login succeeds', async () => {
    usersService.validateUser.mockResolvedValue({ id: '1', email: 'user@example.com' });
    jwtService.sign.mockReturnValue('jwt-token');

    await expect(service.login({ email: 'user@example.com', password: 'password123' })).resolves.toEqual({
      accessToken: 'jwt-token',
      userId: '1',
      email: 'user@example.com',
    });
    expect(jwtService.sign).toHaveBeenCalledWith({ sub: '1', email: 'user@example.com' });
  });

  it('validates a token payload by id lookup', async () => {
    usersService.getUserById.mockResolvedValue({ id: '1', email: 'user@example.com' });

    await expect(service.validateToken({ sub: '1' })).resolves.toEqual({
      id: '1',
      email: 'user@example.com',
    });
    expect(usersService.getUserById).toHaveBeenCalledWith('1');
  });
});
