import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@secure-tasks/auth';
import { ROLES_KEY } from './roles.decorator'; // <-- use local key, NOT from @secure-tasks/auth

const order: Role[] = ['Viewer', 'Admin', 'Owner'];
const dominates = (have: Role, need: Role) => order.indexOf(have) >= order.indexOf(need);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new UnauthorizedException('Missing user');

    const ok = required.some((need) => dominates(user.role, need));
    if (!ok) throw new ForbiddenException('Insufficient role');
    return true;
  }
}
