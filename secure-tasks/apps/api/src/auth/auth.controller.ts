import { Body, Controller, Get, Post, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    const user = await this.auth.validateUser(body.username, body.password);
    return this.auth.sign(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any)
  {
    // { userId, username, role, orgId } from JWT claims
    return req.user;
  }
}
