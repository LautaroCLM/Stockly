import { describe, expect, it } from 'vitest';
import { parseMyPlatformAccess } from './myAccessApi';

describe('parseMyPlatformAccess', () => {
  it('lee la suspensión y las empresas bloqueadas', () => {
    expect(
      parseMyPlatformAccess({
        is_platform_admin: false,
        user_suspended: true,
        blocked_companies: [{ id: 'c1', name: 'Alpha', state: 'suspended' }, { id: 'c2', name: 'Beta', state: 'unpaid' }],
      })
    ).toEqual({
      isPlatformAdmin: false,
      userSuspended: true,
      blockedCompanies: [
        { id: 'c1', name: 'Alpha', state: 'suspended' },
        { id: 'c2', name: 'Beta', state: 'unpaid' },
      ],
    });
  });

  it('solo reconoce al super-admin con un true explícito', () => {
    expect(parseMyPlatformAccess({ is_platform_admin: 'true' }).isPlatformAdmin).toBe(false);
    expect(parseMyPlatformAccess({ is_platform_admin: true }).isPlatformAdmin).toBe(true);
  });

  it('descarta empresas mal formadas y rechaza respuestas que no son objeto', () => {
    expect(parseMyPlatformAccess({ blocked_companies: [{ id: 1 }, null] }).blockedCompanies).toEqual([]);
    expect(() => parseMyPlatformAccess(null)).toThrow();
    expect(() => parseMyPlatformAccess([])).toThrow();
  });
});
