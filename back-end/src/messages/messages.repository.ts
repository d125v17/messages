import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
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
export class MessagesRepository {
  constructor(
    @InjectRepository(Message)
    private readonly repository: Repository<Message>,
  ) {}

  async getMessages(filters: GetMessagesFilters) {
    const {
      page = 1,
      limit = 5,
      sort = 'createdAt',
      topicId,
      userId,
      dateFrom,
      dateTo,
    } = filters;

    const query = this.repository.createQueryBuilder('message');

    if (topicId) {
      query.andWhere('message.topicId = :topicId', { topicId });
    }

    if (userId) {
      query.andWhere('message.userId = :userId', { userId });
    }

    if (dateFrom || dateTo) {
      if (dateFrom && dateTo) {
        query.andWhere('message.createdAt BETWEEN :dateFrom AND :dateTo', {
          dateFrom,
          dateTo,
        });
      } else if (dateFrom) {
        query.andWhere('message.createdAt >= :dateFrom', { dateFrom });
      } else if (dateTo) {
        query.andWhere('message.createdAt <= :dateTo', { dateTo });
      }
    }

    query.leftJoinAndSelect('message.user', 'user');
    query.leftJoinAndSelect('message.topic', 'topic');
    query.orderBy(`message.${sort}`, 'DESC');

    const skip = (page - 1) * limit;
    query.skip(skip).take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async createMessage(userId: string, topicId: string, text: string): Promise<Message> {
    if (text.length > 240) {
      throw new Error('Message text must be 240 characters or less');
    }

    const message = this.repository.create({
      userId,
      topicId,
      text,
    });

    return this.repository.save(message);
  }

  async updateMessage(id: string, text: string): Promise<Message> {
    if (text.length > 240) {
      throw new Error('Message text must be 240 characters or less');
    }

    await this.repository.update(id, { text });
    const msg = await this.findById(id);
    if (!msg) throw new Error('Message not found after update');
    return msg;
  }

  async deleteMessage(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async findById(id: string): Promise<Message | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['user', 'topic'],
    });
  }

  async findByIdSimple(id: string): Promise<Message | null> {
    return this.repository.findOne({ where: { id } });
  }
}
