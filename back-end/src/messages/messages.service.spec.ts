import { MessagesService } from './messages.service';
import { BadRequestException, ForbiddenException } from '@nestjs/common';

describe('MessagesService', () => {
  let service: MessagesService;
  const messagesRepository = {
    getMessages: jest.fn(),
    createMessage: jest.fn(),
    findByIdSimple: jest.fn(),
    updateMessage: jest.fn(),
    deleteMessage: jest.fn(),
    findById: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MessagesService(messagesRepository as any);
  });

  it('forwards filters to repository.getMessages', async () => {
    const filters = { page: 2, limit: 5, sort: 'text' as const, topicId: 'topic1' };
    const expected = { data: [], total: 0, page: 2, limit: 5, pages: 0 };
    messagesRepository.getMessages.mockResolvedValue(expected);

    await expect(service.getMessages(filters)).resolves.toEqual(expected);
    expect(messagesRepository.getMessages).toHaveBeenCalledWith(filters);
  });

  it('throws when creating a message with empty text', async () => {
    await expect(service.createMessage('userid', 'topicid', '   ')).rejects.toThrow(
      BadRequestException,
    );
    expect(messagesRepository.createMessage).not.toHaveBeenCalled();
  });

  it('throws when creating a message longer than 240 chars', async () => {
    const longText = 'x'.repeat(241);
    await expect(service.createMessage('userid', 'topicid', longText)).rejects.toThrow(
      BadRequestException,
    );
    expect(messagesRepository.createMessage).not.toHaveBeenCalled();
  });

  it('creates a message when content is valid', async () => {
    const message = { id: '1', text: 'hello', userId: 'userid', topicId: 'topicid' };
    messagesRepository.createMessage.mockResolvedValue(message);

    await expect(service.createMessage('userid', 'topicid', 'hello')).resolves.toEqual(message);
    expect(messagesRepository.createMessage).toHaveBeenCalledWith('userid', 'topicid', 'hello');
  });

  it('throws when updating a missing message', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue(null);

    await expect(service.updateMessage('1', 'userid', 'hello')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws when updating a message owned by another user', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'other-user' });

    await expect(service.updateMessage('1', 'userid', 'hello')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws when updating a message with invalid text', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'userid' });

    await expect(service.updateMessage('1', 'userid', '   ')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws when updating a message with text longer than 240 chars', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'userid' });
    const longText = 'x'.repeat(241);

    await expect(service.updateMessage('1', 'userid', longText)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('updates a message when user owns it', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'userid' });
    messagesRepository.updateMessage.mockResolvedValue({ id: '1', text: 'updated' });

    await expect(service.updateMessage('1', 'userid', 'updated')).resolves.toEqual({
      id: '1',
      text: 'updated',
    });
    expect(messagesRepository.updateMessage).toHaveBeenCalledWith('1', 'updated');
  });

  it('throws when deleting a missing message', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue(null);

    await expect(service.deleteMessage('1', 'userid')).rejects.toThrow(BadRequestException);
  });

  it('throws when deleting a message owned by another user', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'other-user' });

    await expect(service.deleteMessage('1', 'userid')).rejects.toThrow(ForbiddenException);
  });

  it('deletes a message when user owns it', async () => {
    messagesRepository.findByIdSimple.mockResolvedValue({ id: '1', userId: 'userid' });
    messagesRepository.deleteMessage.mockResolvedValue(true);

    await expect(service.deleteMessage('1', 'userid')).resolves.toBeUndefined();
    expect(messagesRepository.deleteMessage).toHaveBeenCalledWith('1');
  });

  it('returns a message by id', async () => {
    const message = { id: '1', text: 'hello' };
    messagesRepository.findById.mockResolvedValue(message);

    await expect(service.getMessageById('1')).resolves.toEqual(message);
    expect(messagesRepository.findById).toHaveBeenCalledWith('1');
  });
});
