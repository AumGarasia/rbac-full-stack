import { Role } from '@secure-tasks/auth';
import { OrgsService } from '../orgs/orgs.service';

export async function computeOrgScope(orgId: string, role: Role, orgs: OrgsService) {
  const ids = [orgId];
  if (role === 'Owner' || role === 'Admin') {
    const kids = await orgs.getChildrenOneLevel(orgId);
    ids.push(...kids.map((o) => o.id));
  }
  return ids;
}
