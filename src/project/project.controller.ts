import { Body, Controller, Delete, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from 'src/auth/roles/roles.guard';
import { ProjectService } from './project.service';
import { Roles } from 'src/auth/roles.decorator';
import { Role } from 'src/auth/role.enum';
import { CreateProjectDTO } from './dto/create-project.dto';

@Controller('project')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProjectController {
  constructor(private projectService: ProjectService) {}

  @Roles(Role.ADMIN)
  @Post()
  async createProject(@Body() dto: CreateProjectDTO, @Req() req: any) {
    return this.projectService.create(dto, req.user.id);
  }

  @Roles(Role.ADMIN)
  @Delete(':projectId/members/:userId')
  async removeProjectMember(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
    @Req() req: any,
  ) {
    return this.projectService.removeProjectMember(projectId, userId, req.user.id);
  }
}
