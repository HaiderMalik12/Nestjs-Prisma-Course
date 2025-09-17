import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTaskDTO {
  @ApiProperty({ example: 'Implement Login in prisma', description: 'Title of the task' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ example: 'Setup the JWT Auth', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'uuid-of-the-project' })
  @IsNotEmpty()
  @IsString()
  projectId: string;

  @ApiProperty({ example: 'uuid-of-the-project', required: false })
  @IsOptional()
  @IsString()
  assigneeId?: string;
}
