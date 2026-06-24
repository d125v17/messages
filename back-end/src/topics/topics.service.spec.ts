import { TopicsService } from './topics.service';

describe('TopicsService', () => {
  let service: TopicsService;
  const topicsRepository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TopicsService(topicsRepository as any);
  });

  it('returns all topics', async () => {
    const expected = [{ id: '1', name: 'topic-a' }];
    topicsRepository.findAll.mockResolvedValue(expected);

    await expect(service.getAllTopics()).resolves.toEqual(expected);
    expect(topicsRepository.findAll).toHaveBeenCalled();
  });

  it('returns a topic by id', async () => {
    const topic = { id: '1', name: 'topic-a' };
    topicsRepository.findById.mockResolvedValue(topic);

    await expect(service.getTopicById('1')).resolves.toEqual(topic);
    expect(topicsRepository.findById).toHaveBeenCalledWith('1');
  });

  it('creates a topic through repository', async () => {
    const topic = { id: '1', name: 'topic-a' };
    topicsRepository.create.mockResolvedValue(topic);

    await expect(service.createTopic('topic-a')).resolves.toEqual(topic);
    expect(topicsRepository.create).toHaveBeenCalledWith('topic-a');
  });

  it('deletes a topic through repository', async () => {
    topicsRepository.delete.mockResolvedValue(true);

    await expect(service.deleteTopic('1')).resolves.toEqual(true);
    expect(topicsRepository.delete).toHaveBeenCalledWith('1');
  });
});
