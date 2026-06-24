import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Topic } from './entities/topic.entity';

@Injectable()
export class TopicsRepository {
  constructor(
    @InjectRepository(Topic)
    private readonly repository: Repository<Topic>,
  ) {}

  async findAll(): Promise<Topic[]> {
    return this.repository.find();
  }

  async findById(id: string): Promise<Topic | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<Topic | null> {
    return this.repository.findOne({ where: { name } });
  }

  async create(name: string): Promise<Topic> {
    const topic = this.repository.create({ name });
    return this.repository.save(topic);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
