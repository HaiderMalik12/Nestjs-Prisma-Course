import { TeamRole } from '@prisma/client';
import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';

export class InviteTeamMemberDTO {
    @IsString()
    @IsNotEmpty()
    teamId: string;

    @IsOptional()
    @IsString()
    inviterId?: string;

    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsOptional()
    @IsEnum(TeamRole)
    role: TeamRole = TeamRole.MEMBER;
}