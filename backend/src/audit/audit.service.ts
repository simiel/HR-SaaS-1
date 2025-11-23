import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(data: {
    tenantId?: string;
    actorUserId?: string;
    platformActorId?: string;
    actorType?: 'USER' | 'PLATFORM_USER' | 'SYSTEM';
    actionType: string;
    entityType: string;
    entityId?: string;
    oldValue?: any;
    newValue?: any;
    ipAddress?: string;
    userAgent?: string;
    metadata?: any;
  }) {
    return this.prisma.auditLog.create({
      data: {
        tenantId: data.tenantId,
        actorUserId: data.actorUserId,
        platformActorId: data.platformActorId,
        actorType: data.actorType || (data.actorUserId ? 'USER' : data.platformActorId ? 'PLATFORM_USER' : 'SYSTEM'),
        actionType: data.actionType,
        entityType: data.entityType,
        entityId: data.entityId,
        oldValue: data.oldValue ? JSON.parse(JSON.stringify(data.oldValue)) : null,
        newValue: data.newValue ? JSON.parse(JSON.stringify(data.newValue)) : null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        metadata: data.metadata,
      },
    });
  }

  async findAll(tenantId?: string, filters?: any) {
    const where: any = {};
    if (tenantId) {
      where.tenantId = tenantId;
    }
    if (filters?.entityType) {
      where.entityType = filters.entityType;
    }
    if (filters?.actionType) {
      where.actionType = filters.actionType;
    }

    return this.prisma.auditLog.findMany({
      where,
      include: {
        actorUser: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: filters?.limit || 100,
    });
  }
}

