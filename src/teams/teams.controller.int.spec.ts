import { Test, TestingModule } from '@nestjs/testing';
import { TeamsController } from './teams.controller';
import { INestApplication } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcyrpt from 'bcrypt';
import { AppModule } from 'src/app.module';
import request from 'supertest';

describe('TeamsController', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userId: string;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    prisma = module.get<PrismaService>(PrismaService);
    await app.init();

    //
    await prisma.team.deleteMany();
    await prisma.user.deleteMany();

    // Create a test user

    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        password: await bcyrpt.hash('password', 10),
        name: 'Test User',
        role: Role.ADMIN,
      },
    });

    userId = user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('should create a team', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'password' });

    const token = response.body.accessToken;

    const teamResponse = await request(app.getHttpServer())
      .post('/teams')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Team' })
      .expect(201);

    expect(teamResponse.body).toHaveProperty('id');
    expect(teamResponse.body.name).toBe('New Team');
    expect(teamResponse.body.ownerId).toBe(userId);

    const newTeam = await prisma.team.findUnique({
      where: { id: teamResponse.body.id },
      include: { members: true },
    });
    expect(newTeam).toBeDefined();
    expect(newTeam?.members.length).toBe(1);
    expect(newTeam?.members[0].userId).toBe(userId);
    expect(newTeam?.members[0].role).toBe(Role.ADMIN);
  });
});
