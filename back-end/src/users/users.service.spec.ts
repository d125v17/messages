import { UsersService } from './users.service';
import { BadRequestException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  const usersRepository = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService(usersRepository as any);
  });

  it('throws when email already exists', async () => {
    usersRepository.findByEmail.mockResolvedValue({ id: '1', email: 'test@example.com' });

    await expect(service.createUser('test@example.com', 'password123')).rejects.toThrow(
      BadRequestException,
    );
    expect(usersRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
  });

  it('throws when password is too short', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);

    await expect(service.createUser('user@example.com', 'short')).rejects.toThrow(
      BadRequestException,
    );
    expect(usersRepository.create).not.toHaveBeenCalled();
  });

  it('creates a user with hashed password', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);
    jest.spyOn(service, 'hashPassword').mockResolvedValue('hashed-password');
    usersRepository.create.mockResolvedValue({ id: '1', email: 'user@example.com', password: 'hashed-password' });

    const result = await service.createUser('user@example.com', 'password123');

    expect(result).toEqual({ id: '1', email: 'user@example.com', password: 'hashed-password' });
    expect(usersRepository.create).toHaveBeenCalledWith('user@example.com', 'hashed-password');
  });

  it('returns null when validateUser cannot find user', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);

    await expect(service.validateUser('unknown@example.com', 'password')).resolves.toBeNull();
  });

  it('returns null when password validation fails', async () => {
    usersRepository.findByEmail.mockResolvedValue({ id: '1', email: 'user@example.com', password: 'hashed' });
    jest.spyOn(service, 'validatePassword').mockResolvedValue(false);

    await expect(service.validateUser('user@example.com', 'password123')).resolves.toBeNull();
    expect(service.validatePassword).toHaveBeenCalledWith('password123', 'hashed');
  });

  it('returns user when password validation succeeds', async () => {
    const user = { id: '1', email: 'user@example.com', password: 'hashed' };
    usersRepository.findByEmail.mockResolvedValue(user);
    jest.spyOn(service, 'validatePassword').mockResolvedValue(true);

    await expect(service.validateUser('user@example.com', 'password123')).resolves.toEqual(user);
  });
});
