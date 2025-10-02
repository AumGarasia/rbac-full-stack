// Lightweight placeholders; real logic in Step 2
export const RBAC_METADATA_KEY = 'rbac:roles';

export function Roles(...roles: Array<'Owner' | 'Admin' | 'Viewer'>) {
  return (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) => {
    Reflect.defineMetadata(RBAC_METADATA_KEY, roles, descriptor?.value ?? target);
  };
}

// Example org-scope decorator metadata
export const ORG_SCOPE_KEY = 'rbac:org-scope';
export function OrgScope() {
  return (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) => {
    Reflect.defineMetadata(ORG_SCOPE_KEY, true, descriptor?.value ?? target);
  };
}
