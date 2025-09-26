import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { AuthService } from './auth.service';
import { LoginUserDTO } from './dto/login.dto';
import { Throttle } from '@nestjs/throttler';
import { EmailProducerService } from 'src/bullmq/email-producer/email-producer.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailProducerService: EmailProducerService,
  ) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.authService.register(registerDto);
    await this.emailProducerService.sendWelcomeEmail(user.email);
    return user;
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(@Body() loginDto: LoginUserDTO) {
    const user = await this.authService.validateUser(loginDto.email, loginDto.password);
    if (user instanceof UnauthorizedException) {
      throw user; // Re-throw the exception if validation fails
    }

    return this.authService.login({ id: user.id, email: user.email, role: user.role });
  }

  @Post('refresh')
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    const payload = this.authService.verifyToken(refreshToken);
    if (payload instanceof UnauthorizedException) {
      throw payload; // Re-throw the exception if token verification fails
    }
    const user = await this.authService.findUserById(payload.sub);

    if (user instanceof UnauthorizedException) {
      throw user; // Re-throw the exception if user not found
    }
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.authService.login({ id: user.id, email: user.email, role: user.role });
  }
}
