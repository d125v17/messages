import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { MessagesRepository } from './messages.repository';
import { Message } from './entities/message.entity';

interface GetMessagesFilters {
  page?: number;
  limit?: number;
  sort?: 'createdAt' | 'text';
  topicId?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

@Injectable()
export class MessagesService {
  constructor(private readonly messagesRepository: MessagesRepository) {}

  async getMessages(filters: GetMessagesFilters) {
    return this.messagesRepository.getMessages(filters);
  }

  async createMessage(userId: string, topicId: string, text: string): Promise<Message> {
    if (!text || text.trim().length === 0) {
      throw new BadRequestException('Message text is required');
    }

    if (text.length > 240) {
      throw new BadRequestException('Message must be 240 characters or less');
    }

    return this.messagesRepository.createMessage(userId, topicId, text);
  }

  async updateMessage(id: string, userId: string, text: string): Promise<Message> {
    const message = await this.messagesRepository.findByIdSimple(id);

    if (!message) {
      throw new BadRequestException('Message not found');
    }

    if (message.userId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    if (!text || text.trim().length === 0) {
      throw new BadRequestException('Message text is required');
    }

    if (text.length > 240) {
      throw new BadRequestException('Message must be 240 characters or less');
    }

    return this.messagesRepository.updateMessage(id, text);
  }

  async deleteMessage(id: string, userId: string): Promise<{ id: string; topicId: string }> {
    const message = await this.messagesRepository.findByIdSimple(id);

    if (!message) {
      throw new BadRequestException('Message not found');
    }

    if (message.userId !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    const deleted = await this.messagesRepository.deleteMessage(id);
    if (!deleted) {
      throw new BadRequestException('Message could not be deleted');
    }

    return { id: message.id, topicId: message.topicId };
  }

  async getMessageById(id: string): Promise<Message | null> {
    return this.messagesRepository.findById(id);
  }
}
