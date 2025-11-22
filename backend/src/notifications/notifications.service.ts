import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    tenantId?: string;
    recipientId: string;
    type: string;
    title: string;
    body: string;
    link?: string;
    metadata?: any;
  }) {
    return this.prisma.notification.create({
      data: {
        tenantId: data.tenantId,
        recipientId: data.recipientId,
        type: data.type as any,
        title: data.title,
        body: data.body,
        link: data.link,
        metadata: data.metadata,
      },
    });
  }

  async findAll(recipientId: string, filters?: { isRead?: boolean }) {
    const where: any = { recipientId };
    if (filters?.isRead !== undefined) {
      where.isRead = filters.isRead;
    }

    return this.prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(recipientId: string, notificationId: string) {
    return this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        recipientId,
      },
      data: {
        isRead: true,
      },
    });
  }
}

