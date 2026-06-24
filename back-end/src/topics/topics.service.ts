import { Injectable } from '@nestjs/common';
import { TopicsRepository } from './topics.repository';
import { Topic } from './entities/topic.entity';

@Injectable()
export class TopicsService {
  constructor(private readonly topicsRepository: TopicsRepository) {}

  async getAllTopics(): Promise<Topic[]> {
    return this.topicsRepository.findAll();
  }

  async getTopicById(id: string): Promise<Topic | null> {
    return this.topicsRepository.findById(id);
  }

  async createTopic(name: string): Promise<Topic> {
    return this.topicsRepository.create(name);
  }

  async deleteTopic(id: string): Promise<boolean> {
    return this.topicsRepository.delete(id);
  }
}
