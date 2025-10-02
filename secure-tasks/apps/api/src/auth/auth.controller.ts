import { Body, Controller, Get, Post, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt.guard';
import { LoginDto, LoginResponseDto } from './dto/login.dto';
import { ApiTags, ApiOkResponse, ApiBearerAuth, getSchemaPath, ApiCreatedResponse } from '@nestjs/swagger';
import { UserDto } from '../common/dto/user.dto';
import { CurrentUser } from '../common/common-user.decorator';

@Controller('auth')
@ApiTags('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('login')
  @ApiCreatedResponse({
    type: LoginResponseDto,
    schema: {
      example: { access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  })
  async login(@Body() body: LoginDto) {
    const user = await this.auth.validateUser(body.username, body.password);
    return this.auth.sign(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiBearerAuth('bearer')
  @ApiOkResponse({
    schema: { $ref: getSchemaPath(UserDto) },
  })
  me(@Req() req: any)
  {
    // { userId, username, role, orgId } from JWT claims
    return req.user;
  }

  @Post('refresh')
  @ApiBearerAuth('bearer')
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: LoginResponseDto })
  refresh(@CurrentUser() user: any) {
    // JwtStrategy typically sets req.user = { id/sub, username, role, orgId }
    const id = user.id ?? user.sub ?? user.userId;
    return this.auth.sign({ id, username: user.username, role: user.role, org: { id: user.orgId } });
  }
}
