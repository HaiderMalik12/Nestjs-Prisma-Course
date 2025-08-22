import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
    constructor(private prisma: PrismaService, private jwtService: JwtService){}

    async register(registerDto: RegisterDto) {
        const { email, password, name } = registerDto;

        // Check if user already exists
        const existingUser = await this.prisma.user.findUnique({
            where: { email },
        });
        if (existingUser) {
            throw new BadRequestException('User already exists with this email');
        }

        // has password hashing logic here if needed
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await this.prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                role: registerDto.role || Role.MEMBER, //
            },
        });
        const { password: _, ...result } = user; // Exclude password from the result
        return result;
    }

    async validateUser(email: string, password: string) {
        const user = await this.prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            return new UnauthorizedException('Invalid email or password');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const { password: _, ...result } = user; // Exclude password from the result
        return result;
    }

  async login(user: {id: string, email: string, role: string}) {
     const payload = {sub: user.id, email: user.email, role: user.role};
     const accessToken = this.jwtService.sign(payload, {
        expiresIn: '1h',
     });
     
     const refreshToken = this.jwtService.sign(payload, {
        expiresIn: '7d',
     });

     return {
        accessToken,
        refreshToken
     }
        
    }

    verifyToken(token: string) {  
        try {
            return this.jwtService.verify(token, { secret: process.env.JWT_SECRET });
        } catch (error) {
            throw new UnauthorizedException('Invalid token');
        }
    }

    findUserById(id: string) {
        return this.prisma.user.findUnique({
            where: { id },
        });
    }   
}
