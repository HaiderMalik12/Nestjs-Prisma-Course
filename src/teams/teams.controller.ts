import { Body, Controller, Param, Patch, Post, Req, Request, UseGuards } from '@nestjs/common';
import { CreateTeamDTO } from './dto/create-team-dto';
import { Roles } from 'src/auth/roles.decorator';
import { Role } from 'src/auth/role.enum';
import { TeamsService } from './teams.service';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from 'src/auth/roles/roles.guard';
import { InviteTeamMemberDTO } from './dto/invite-team-member-dto';
import { UpdateRoleDTO } from './dto/update-role-dto';

@Controller('teams')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeamsController {

    constructor(private readonly teamService: TeamsService) {}

    @Roles(Role.ADMIN)
    @Post()
    createTeam(
        @Body() createTeamDto: CreateTeamDTO,
        @Req() req: any
    ){
     const userId = req.user?.id;
     return this.teamService.createTeam(createTeamDto, userId);
    }

     @Roles(Role.ADMIN)
    @Patch('invite')
    async inviteMember(
        @Body() inviteDTO: InviteTeamMemberDTO,
        @Req() req: any
    ){
     return this.teamService.inviteMember(inviteDTO);
    }

    @Roles(Role.ADMIN)
    @Patch(':teamId/members/:memberId/role')
   async updateRole(
        @Body() updateRoleDTO: UpdateRoleDTO,
        @Param('memberId') memberId: string,
        @Param('teamId') teamId: string,
    ){
     return this.teamService.updateRole(updateRoleDTO, memberId, teamId);
    }
}
