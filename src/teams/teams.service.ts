import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTeamDTO } from './dto/create-team-dto';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import { InviteTeamMemberDTO } from './dto/invite-team-member-dto';
import { UpdateRoleDTO } from './dto/update-role-dto';

@Injectable()
export class TeamsService {
    updateRole(updateRoleDTO: UpdateRoleDTO, memberId: string, teamId: string) {
        
        if(!Object.values(Role).includes(updateRoleDTO.role)) {
            throw new BadRequestException('Invalid role');
        }

        const teamMember = this.prisma.teamMember.findFirst({   
            where: {
                teamId: teamId,
                userId: memberId
            }
        });

        if(!teamMember) {
            throw new NotFoundException('Member not found in the team');
        }   
        return this.prisma.teamMember.update({
            where: {
                id: memberId
            },
            data: {
                role: updateRoleDTO.role
            }
        });

    }
    constructor(private readonly prisma: PrismaService) {} // Assume prisma is properly injected
    async createTeam(createTeamDto: CreateTeamDTO, userId: string) {
        console.log('Creating team with data:', createTeamDto, 'for user:', userId);
        const team = await this.prisma.team.create({
            data: {
                name: createTeamDto.name,
                ownerId: userId,
                members: {
                    create:{
                        userId: userId,
                        role: Role.ADMIN // Assign the creator as ADMIN of the team
                    }
                }
            },
            include: {
                members: true
            }
        })
        return team;
    }

    async inviteMember(inviteTeamMemberDto: InviteTeamMemberDTO) {
      
        const inviter = await this.prisma.teamMember.findFirst({
            where: {
                teamId: inviteTeamMemberDto.teamId,
                userId: inviteTeamMemberDto.inviterId  
            }
        });

        if(!inviter || inviter.role !== Role.ADMIN) {
            throw new Error('Only team admins can invite members');
        }
    
        const existingMember = await this.prisma.teamMember.findFirst({
            where: {
                teamId: inviteTeamMemberDto.teamId,
                userId: inviteTeamMemberDto.userId
            }
        }); 

        if(existingMember) {
            throw new Error('User is already a member of the team');
        }

        const newMember = await this.prisma.teamMember.create({
            data: {
                teamId: inviteTeamMemberDto.teamId,
                userId: inviteTeamMemberDto.userId,
                role: inviteTeamMemberDto.role || Role.MEMBER
            }
        });

        return newMember
    }
}
