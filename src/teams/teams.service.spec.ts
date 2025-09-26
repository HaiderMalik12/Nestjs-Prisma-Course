import { Test, TestingModule } from '@nestjs/testing';
import { TeamsService } from './teams.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '@common/email/email.service';

describe('TeamsService', () => {
  let service: TeamsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamsService,
        {
          provide: PrismaService,
          useValue: {
            team: {
              create: jest.fn(),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('mock-value'),
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendInvite: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TeamsService>(TeamsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('it should create a team', () => {
    const mockTeam = {
      id: '1',
      name: 'Test Team',
      ownerId: 'user-1',
      members: [
        {
          userId: 'm1',
          role: 'ADMIN',
        },
      ],
    };

    (prisma.team.create as jest.Mock).mockResolvedValue(mockTeam);

    const result = service.createTeam({ name: 'Test Team' }, 'user-1');

    expect(prisma.team.create).toHaveBeenCalledWith({
      data: {
        name: 'Test Team',
        ownerId: 'user-1',
        members: {
          create: {
            userId: 'user-1',
            role: 'ADMIN',
          },
        },
      },
      include: {
        members: true,
      },
    });
    expect(result).resolves.toEqual(mockTeam);
  });
});
