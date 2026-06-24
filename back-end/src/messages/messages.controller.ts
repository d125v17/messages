import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesGateway } from './gateways/messages.gateway';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('messages')
export class MessagesController {
  static readonly DEFAULT_LIMIT = 5;
  static readonly ALLOWED_LIMITS = [5, 10, 20];

  constructor(
    private readonly messagesService: MessagesService,
    private readonly messagesGateway: MessagesGateway,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getMessages(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sort') sort?: 'createdAt' | 'text',
    @Query('topicId') topicId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const parsedPage = page ? parseInt(page, 10) : 1;
    const parsedLimit = limit ? parseInt(limit, 10) : MessagesController.DEFAULT_LIMIT;

    const filters = {
      page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
      limit: MessagesController.ALLOWED_LIMITS.includes(parsedLimit)
        ? parsedLimit
        : MessagesController.DEFAULT_LIMIT,
      sort: sort || 'createdAt',
      topicId,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined,
    };

    return this.messagesService.getMessages(filters);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createMessage(
    @Body() createMessageDto: CreateMessageDto,
    @Request() req: any,
  ) {
    const message = await this.messagesService.createMessage(
      req.user.id,
      createMessageDto.topicId,
      createMessageDto.text,
    );
    this.messagesGateway.broadcastMessageCreated(message);
    return message;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async updateMessage(
    @Param('id') id: string,
    @Body() updateMessageDto: UpdateMessageDto,
    @Request() req: any,
  ) {
    const message = await this.messagesService.updateMessage(id, req.user.id, updateMessageDto.text);
    this.messagesGateway.broadcastMessageUpdated(message);
    return message;
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMessage(@Param('id') id: string, @Request() req: any) {
    const deleted = await this.messagesService.deleteMessage(id, req.user.id);
    this.messagesGateway.broadcastMessageDeleted(deleted.id, deleted.topicId);
  }
}
