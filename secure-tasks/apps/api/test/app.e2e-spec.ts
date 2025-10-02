import request from 'supertest';
import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app/app.module';

async function createTestingApp(): Promise<INestApplication> {
  const modRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = modRef.createNestApplication();

  // Mirror main.ts
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  await app.init();
  return app;
}

describe('API e2e', () => {
  let app: INestApplication;
  const base = '/api';
  let adminToken = '';
  let viewerToken = '';
  let orgId = '';

  beforeAll(async () => {
    app = await createTestingApp();

    // login as Admin + Viewer (accept 200 or 201)
    const a = await request(app.getHttpServer())
      .post(`${base}/auth/login`)
      .send({ username: 'Admin', password: 'Admin@123' })
      .expect(res => {
        if (![200, 201].includes(res.status))
          throw new Error(`Unexpected status ${res.status} for Admin login`);
      });
    adminToken = a.body.access_token;

    const v = await request(app.getHttpServer())
      .post(`${base}/auth/login`)
      .send({ username: 'Viewer', password: 'Viewer@123' })
      .expect(res => {
        if (![200, 201].includes(res.status))
          throw new Error(`Unexpected status ${res.status} for Viewer login`);
      });
    viewerToken = v.body.access_token;

    // pick an org id in scope
    const orgs = await request(app.getHttpServer())
      .get(`${base}/orgs`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    orgId = orgs.body[0]?.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health is OK', async () => {
    await request(app.getHttpServer()).get(`${base}/health`).expect(200);
  });

  it('Viewer can list tasks but cannot create', async () => {
    await request(app.getHttpServer())
      .get(`${base}/tasks`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`${base}/tasks`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ title: 'nope' })
      .expect(403);
  });

  it('Admin can create/update/delete within scope', async () => {
    const created = await request(app.getHttpServer())
      .post(`${base}/tasks`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'e2e task', category: 'Work', orgId })
      .expect(res => {
        if (![200, 201].includes(res.status))
          throw new Error(`Unexpected status ${res.status} on create`);
      });

    const id = created.body.id;

    await request(app.getHttpServer())
      .put(`${base}/tasks/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'in-progress' })
      .expect(200)
      .expect(res => expect(res.body.status).toBe('in-progress'));

    await request(app.getHttpServer())
      .delete(`${base}/tasks/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(res => expect(res.body.ok).toBe(true));
  });

  it('Audit log requires Admin/Owner', async () => {
    await request(app.getHttpServer())
      .get(`${base}/audit-log`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);
    
    await request(app.getHttpServer())
      .get(`${base}/audit-log`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('Tasks supports pagination, sorting, and org filter', async () => {
    await request(app.getHttpServer())
      .get(`${base}/tasks?orgId=${orgId}&sortBy=title&sortDir=ASC&skip=0&take=5`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(res => {
        expect(res.body).toHaveProperty('items');
        expect(res.body).toHaveProperty('total');
        expect(Array.isArray(res.body.items)).toBe(true);
      });
  });
});
