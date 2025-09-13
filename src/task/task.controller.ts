import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { CreateTaskDTO } from './dto/create-task.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from 'src/auth/roles/roles.guard';
import { Roles } from 'src/auth/roles.decorator';
import { Role } from 'src/auth/role.enum';
import { TaskService } from './task.service';
import { UpdateTaskDTO } from './dto/update-task.dto';
import { GetTasksFulterDTO } from './dto/get-tasks-filter.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('task')
@ApiBearerAuth()
@ApiTags('Tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TaskController {
  constructor(private taskService: TaskService) {}

  @Roles(Role.ADMIN, Role.MANAGER, Role.MEMBER)
  @Post()
  create(@Body() dto: CreateTaskDTO, @Req() req: any) {
    return this.taskService.create(dto, req.user.id);
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.MEMBER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDTO, @Req() req: any) {
    return this.taskService.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/assign/:memberId')
  assignTask(@Param('id') taskId: string, @Param('memberId') memberId: string) {
    return this.taskService.assignTask(taskId, memberId);
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.MEMBER)
  @Get('')
  findAll(@Query() filters: GetTasksFulterDTO) {
    return this.taskService.findAll(filters);
  }
}
