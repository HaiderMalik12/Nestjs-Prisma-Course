import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateProjectDTO {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  description: string;

  @IsString()
  teamId: string;

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  memberIds: string[];
}
