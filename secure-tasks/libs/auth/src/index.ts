import { SetMetadata } from '@nestjs/common';

export type Role = 'Owner' | 'Admin' | 'Viewer';

export const ROLES_KEY = 'rbac:roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const ORG_SCOPE_KEY = 'rbac:org-scope';
export const OrgScope = () => SetMetadata(ORG_SCOPE_KEY, true);