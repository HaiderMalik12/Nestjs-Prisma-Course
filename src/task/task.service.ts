import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateTaskDTO } from './dto/create-task.dto';
import { UpdateTaskDTO } from './dto/update-task.dto';
import { GetTasksFulterDTO } from './dto/get-tasks-filter.dto';
import { NotificationsGateway } from '@common/notification/notifications.gateway';

@Injectable()
export class TaskService {
  constructor(
    private prisma: PrismaService,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  async create(createTaskDTO: CreateTaskDTO, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: createTaskDTO.projectId },
      include: { ProjectMember: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (createTaskDTO.assigneeId) {
      const isMember = project.ProjectMember.some((m) => m.userId === createTaskDTO.assigneeId);
      if (!isMember) {
        throw new BadRequestException('Assigne is not a member of this project');
      }
    }
    return this.prisma.task.create({
      data: {
        ...createTaskDTO,
        createdBy: userId,
      },
    });
  }
  async update(id: string, updateTaskDTO: UpdateTaskDTO) {
    return this.prisma.task.update({
      where: { id },
      data: {
        status: updateTaskDTO.status,
      },
    });
  }
  async assignTask(taskId: string, memberId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: { project: { include: { ProjectMember: true } } },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // const isMember = task.project.ProjectMember.some((m) => m.userId === memberId);
    // if (!isMember) {
    //   throw new BadRequestException('User is not a part of this project');
    // }

    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data: { assigneeId: memberId },
    });

    this.notificationsGateway.sendNotification(
      memberId,
      `You have been assigned to task: ${updatedTask.title}`,
    );
    return updatedTask;
  }

  async findAll(filters: GetTasksFulterDTO) {
    const { page = 1, limit = 10, status, assigneeId, projectId } = filters;

    const where: any = {};
    if (status) where.status = filters.status;
    if (assigneeId) where.assigneeId = filters.assigneeId;
    if (projectId) where.projectId = filters.projectId;

    const tasks = await this.prisma.task.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: true,
        project: true,
      },
    });

    const total = await this.prisma.task.count({ where });

    return {
      data: tasks,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
