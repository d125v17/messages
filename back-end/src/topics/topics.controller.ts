import { Controller, Get } from '@nestjs/common';
import { TopicsService } from './topics.service';
import { Topic } from './entities/topic.entity';

@Controller('topics')
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Get()
  async getAllTopics(): Promise<Topic[]> {
    return this.topicsService.getAllTopics();
  }
}
