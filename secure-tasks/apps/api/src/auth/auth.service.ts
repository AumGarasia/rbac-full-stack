import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(private users: UsersService, private jwt: JwtService) {}

  async validateUser(username: string, password: string) {
    const user = await this.users.findByUsername(username);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await this.users.comparePassword(user, password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return user;
  }

  async sign(user: { id: string; username: string; role: string; org: { id: string } }) {
    const payload = { sub: user.id, username: user.username, role: user.role, orgId: user.org.id };
    return { access_token: await this.jwt.signAsync(payload) };
  }
}
