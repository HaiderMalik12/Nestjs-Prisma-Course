import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { CreateProjectDTO } from './dto/create-project.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProjectService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProjectDTO, currentUserId: string) {
    const teamMember = await this.prisma.teamMember.findFirst({
      where: { teamId: dto.teamId, userId: currentUserId },
    });
    if (!teamMember) {
      throw new ForbiddenException('You are not a member of this team');
    }

    const validMembers = await this.prisma.teamMember.findMany({
      where: { teamId: dto.teamId, userId: { in: dto.memberIds } },
    });
    if (validMembers.length !== dto.memberIds.length) {
      throw new BadRequestException('One or more members are not in this team');
    }

    return this.prisma.$transaction(async (tx) => {
      // create new project
      const project = await tx.project.create({
        data: {
          name: dto.name,
          description: dto.description,
          teamId: dto.teamId,
          createdBy: currentUserId,
        },
      });

      // create project members
      await tx.projectMember.createMany({
        data: dto.memberIds.map((userId) => {
          return {
            userId,
            projectId: project.id,
          };
        }),
      });
      return project;
    });
  }
  async removeProjectMember(projectId: string, userId: string, currentUserId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) {
      throw new BadRequestException('project not found');
    }

    const teamMember = await this.prisma.teamMember.findFirst({
      where: { teamId: project.teamId, userId: currentUserId },
    });
    if (!teamMember) {
      throw new ForbiddenException('You are not in this team');
    }
    return this.prisma.projectMember.deleteMany({
      where: { projectId, userId },
    });
  }
}
