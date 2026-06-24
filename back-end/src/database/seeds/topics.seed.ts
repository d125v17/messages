import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Topic } from '../../topics/entities/topic.entity';
import { Message } from '../../messages/entities/message.entity';
import { User } from '../../users/entities/user.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'messages_db',
  // Register entities directly so metadata is available when running via ts-node
  entities: [Topic, Message, User],
  // For seeding in development, allow TypeORM to create tables automatically
  synchronize: true,
});

const topics = [
  'Technology',
  'Sports',
  'Health',
  'Entertainment',
  'Business',
  'Politics',
  'Science',
  'Travel',
  'Food',
  'Music',
  'Art',
  'Education',
  'Nature',
  'Gaming',
  'Books',
  'Fashion',
  'Movies',
  'History',
  'Finance',
  'Lifestyle',
];

async function seed() {
  try {
    await AppDataSource.initialize();
    const topicRepository = AppDataSource.getRepository(Topic);

    console.log('Seeding topics...');

    for (const topicName of topics) {
      const existingTopic = await topicRepository.findOne({
        where: { name: topicName },
      });

      if (!existingTopic) {
        const topic = topicRepository.create({ name: topicName });
        await topicRepository.save(topic);
        console.log(`✓ Created topic: ${topicName}`);
      } else {
        console.log(`- Topic already exists: ${topicName}`);
      }
    }

    console.log('✓ Seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
