import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { MessagesService } from '../messages.service';
import { Message } from '../entities/message.entity';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../auth/auth.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
@Injectable()
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly messagesService: MessagesService,
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
  ) {}

  private async authenticateClient(client: Socket) {
    const token =
      client.handshake.auth?.token ||
      client.handshake.query?.token ||
      this.getBearerTokenFromHeaders(client.handshake.headers.authorization);

    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    const payload = this.jwtService.verify(token, {
      secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production-12345',
    });

    const user = await this.authService.validateToken(payload);
    if (!user) {
      throw new UnauthorizedException('Invalid token');
    }

    client.data.user = user;
  }

  private getBearerTokenFromHeaders(authorization?: string): string | null {
    if (!authorization) {
      return null;
    }

    const [scheme, token] = authorization.split(' ');
    return scheme === 'Bearer' && token ? token : null;
  }

  async handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);

    try {
      await this.authenticateClient(client);
      client.emit('authenticated', { success: true });
    } catch (error) {
      client.emit('unauthorized', { message: 'WebSocket authorization failed' });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  broadcastMessageCreated(message: Message) {
    this.server.to(message.topicId).emit('messageCreated', message);
  }

  broadcastMessageUpdated(message: Message) {
    this.server.to(message.topicId).emit('messageUpdated', message);
  }

  broadcastMessageDeleted(messageId: string, topicId: string) {
    this.server.to(topicId).emit('messageDeleted', { id: messageId });
  }

  @SubscribeMessage('joinTopic')
  async handleJoinTopic(@ConnectedSocket() client: Socket, @MessageBody() topicId: string) {
    if (!client.data.user) {
      throw new UnauthorizedException('WebSocket client is not authenticated');
    }

    if (!topicId) {
      throw new BadRequestException('Topic ID is required');
    }

    client.join(topicId);

    const result = await this.messagesService.getMessages({
      topicId,
      limit: 50,
      sort: 'createdAt',
    });

    client.emit('initialMessages', result.data);
  }

  @SubscribeMessage('createMessage')
  async handleCreateMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { topicId: string; content: string },
  ) {
    if (!client.data.user) {
      throw new UnauthorizedException('WebSocket client is not authenticated');
    }

    const { topicId, content } = payload || {};
    if (!topicId || !content) {
      throw new BadRequestException('Topic ID and content are required');
    }

    const message = await this.messagesService.createMessage(client.data.user.id, topicId, content);
    this.server.to(topicId).emit('newMessage', message);
  }
}
