// apps/api/src/app.controller.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './app.controller';

describe('HealthController', () => {
  let moduleRef: TestingModule;
  let controller: HealthController;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      // No providers needed: HealthController has no deps
    }).compile();

    controller = moduleRef.get<HealthController>(HealthController);
  });

  it('health() returns a proper HealthDto', () => {
    const dto = controller.health();

    expect(dto).toHaveProperty('ok', true);
    expect(typeof dto.uptime).toBe('number');
    expect(dto.uptime).toBeGreaterThanOrEqual(0);
    expect(typeof dto.timestamp).toBe('string');
    // basic ISO-ish check
    expect(() => new Date(dto.timestamp).toISOString()).not.toThrow();

    // version may be undefined in test env; allow string | undefined
    if (dto.version !== undefined) {
      expect(typeof dto.version).toBe('string');
    }
  });
});
