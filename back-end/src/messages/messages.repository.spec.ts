import { MessagesRepository } from './messages.repository';

describe('MessagesRepository', () => {
  let repository: MessagesRepository;
  const mockQueryBuilder: any = {
    andWhere: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };
  const typeOrmRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    create: jest.fn().mockReturnValue({}),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new MessagesRepository(typeOrmRepository as any);
  });

  it('builds the query with filters and returns paginated results', async () => {
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);
    const filters = {
      page: 2,
      limit: 5,
      sort: 'text' as const,
      topicId: 'topic-1',
      dateFrom: new Date('2026-01-01'),
      dateTo: new Date('2026-01-31'),
    };
    const result = await repository.getMessages(filters);

    expect(typeOrmRepository.createQueryBuilder).toHaveBeenCalledWith('message');
    expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledTimes(2);
    expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('message.text', 'DESC');
    expect(result).toEqual({ data: [], total: 0, page: 2, limit: 5, pages: 0 });
  });

  it('creates a message when text length is valid', async () => {
    const message = { id: '1', text: 'short', userId: 'user', topicId: 'topic' };
    typeOrmRepository.save.mockResolvedValue(message);
    const result = await repository.createMessage('user', 'topic', 'short');

    expect(typeOrmRepository.create).toHaveBeenCalledWith({ userId: 'user', topicId: 'topic', text: 'short' });
    expect(result).toEqual(message);
  });

  it('throws when creating a message longer than 240 chars', async () => {
    await expect(repository.createMessage('user', 'topic', 'x'.repeat(241))).rejects.toThrow(
      'Message text must be 240 characters or less',
    );
  });

  it('updates a message when text length is valid', async () => {
    const message = { id: '1', text: 'updated' };
    repository.findById = jest.fn().mockResolvedValue(message);
    typeOrmRepository.update.mockResolvedValue(undefined);

    const result = await repository.updateMessage('1', 'updated');

    expect(typeOrmRepository.update).toHaveBeenCalledWith('1', { text: 'updated' });
    expect(result).toEqual(message);
  });

  it('throws when updating a message longer than 240 chars', async () => {
    await expect(repository.updateMessage('1', 'x'.repeat(241))).rejects.toThrow(
      'Message text must be 240 characters or less',
    );
  });

  it('throws when updated message cannot be found', async () => {
    repository.findById = jest.fn().mockResolvedValue(null);
    typeOrmRepository.update.mockResolvedValue(undefined);

    await expect(repository.updateMessage('1', 'updated')).rejects.toThrow('Message not found after update');
  });

  it('deletes a message and returns true when affected rows exist', async () => {
    typeOrmRepository.delete.mockResolvedValue({ affected: 1 });
    const result = await repository.deleteMessage('1');

    expect(result).toBe(true);
  });

  it('returns false when delete affects no rows', async () => {
    typeOrmRepository.delete.mockResolvedValue({ affected: 0 });
    const result = await repository.deleteMessage('1');

    expect(result).toBe(false);
  });

  it('finds a message by id with relations', async () => {
    const message = { id: '1' };
    typeOrmRepository.findOne.mockResolvedValue(message);

    const result = await repository.findById('1');

    expect(typeOrmRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' }, relations: ['user', 'topic'] });
    expect(result).toEqual(message);
  });

  it('finds a message by id simple', async () => {
    const message = { id: '1' };
    typeOrmRepository.findOne.mockResolvedValue(message);

    const result = await repository.findByIdSimple('1');

    expect(typeOrmRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    expect(result).toEqual(message);
  });
});
