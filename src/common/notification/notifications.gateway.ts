import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private activeUsers: Map<string, string> = new Map(); // userId to socketId mapping

  handleConnection(client: Socket) {
    console.log('Client connected:', client.id);
  }

  handleDisconnect(client: Socket) {
    for (const [userId, socketId] of this.activeUsers.entries()) {
      if (socketId === client.id) {
        this.activeUsers.delete(userId);
        break;
      }
    }
  }

  @SubscribeMessage('register')
  handleRegister(client: Socket, payload: { userId: string }) {
    this.activeUsers.set(payload.userId, client.id);
    console.log(`User registered: ${payload.userId} with socket ID: ${client.id}`);
  }

  sendNotification(userId: string, message: string) {
    const socketId = this.activeUsers.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('notification', { message });
      console.log(`Notification sent to user ${userId}: ${message}`);
    } else {
      console.log(`User ${userId} is not connected.`);
    }
  }

  @SubscribeMessage('call-user')
  callUser(client: Socket, { targetUserId, offer }: any) {
    const targetSocketId = this.activeUsers.get(targetUserId);
    if (targetSocketId) {
      this.server.to(targetSocketId).emit('incoming-call', {
        from: this.getUserIdBySocketId(client.id),
        offer,
      });
    }
  }

  @SubscribeMessage('answer-call')
  answerCall(client: Socket, { targetUserId, answer }: any) {
    const targetSocketId = this.activeUsers.get(targetUserId);
    if (targetSocketId) {
      this.server.to(targetSocketId).emit('call-answered', {
        from: this.getUserIdBySocketId(client.id),
        answer,
      });
    }
  }

  @SubscribeMessage('ice-candidate')
  forwardIceCandidate(client: Socket, { targetUserId, candidate }: any) {
    const targetSocketId = this.activeUsers.get(targetUserId);
    if (targetSocketId) {
      this.server.to(targetSocketId).emit('ice-candidate', {
        from: this.getUserIdBySocketId(client.id),
        candidate,
      });
    }
  }

  getUserIdBySocketId(id: string) {
    for (const [userId, socketId] of this.activeUsers.entries()) {
      if (socketId === id) return userId;
    }
    return null;
  }
}
