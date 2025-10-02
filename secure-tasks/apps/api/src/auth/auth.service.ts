import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(private users: UsersService, private jwt: JwtService, private audit: AuditService) {}

  async validateUser(username: string, password: string) {
    const user = await this.users.findByUsername(username);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await this.users.comparePassword(user, password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    await this.audit.log({
      userId: user.id,
      action: 'LOGIN',
      resourceType: 'Auth',
      resourceId: user.id,
      metadata: { username: user.username },
    });
    
    return user;
  }

  async sign(user: { id: string; username: string; role: string; org: { id: string } }) {
    const payload = { sub: user.id, username: user.username, role: user.role, orgId: user.org.id };
    return { access_token: await this.jwt.signAsync(payload) };
  }
}
