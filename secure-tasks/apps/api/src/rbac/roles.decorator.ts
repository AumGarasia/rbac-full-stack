import { SetMetadata } from '@nestjs/common';
import type { Role } from '@secure-tasks/auth';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
