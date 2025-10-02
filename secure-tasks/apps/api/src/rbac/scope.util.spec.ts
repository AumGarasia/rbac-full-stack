import { computeOrgScope } from './scope.util';

const fakeOrgs = {
  // match what computeOrgScope calls:
  getChildrenOneLevel: async (id: string) =>
    id === 'root' ? [{ id: 'child' }] : [],
};

describe('computeOrgScope', () => {
  it('Owner sees org + subtree', async () => {
    const ids = await computeOrgScope('root', 'Owner' as any, fakeOrgs as any);
    expect(ids).toEqual(expect.arrayContaining(['root', 'child']));
  });

  it('Viewer sees only own org', async () => {
    const ids = await computeOrgScope('root', 'Viewer' as any, fakeOrgs as any);
    expect(ids).toEqual(['root']);
  });
});
