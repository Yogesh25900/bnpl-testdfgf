import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminUsersController } from '../../src/modules/admin/admin-users.controller';
import { AdminUsersService } from '../../src/modules/admin/admin-users.service';
import { JwtAuthGuard } from '../../src/common/guards/jwt-auth.guard';
import { AdminGuard } from '../../src/common/guards/admin.guard';

/**
 * HTTP-level tests for the admin users routes. Guards are stubbed to "allow" so
 * these exercise routing and DTO validation rather than authentication (guard
 * enforcement is verified against the running server, not here).
 *
 * The service is mocked, so no database is touched.
 */
describe('AdminUsersController (e2e)', () => {
  let app: INestApplication;
  let service: { createUser: jest.Mock; listUsers: jest.Mock; updateUser: jest.Mock; sendOtp: jest.Mock };

  beforeAll(async () => {
    service = {
      createUser: jest.fn().mockResolvedValue({
        data: { id: 'u1', phone: '+9779812345678', full_name: 'Nikita Thapa' },
        otp_sent: true,
      }),
      listUsers: jest.fn().mockResolvedValue({ data: [], total: 0, limit: 25, offset: 0 }),
      updateUser: jest.fn().mockResolvedValue({ data: { id: 'u1', role: 'admin', is_active: true } }),
      sendOtp: jest.fn().mockResolvedValue({ data: { phone: '+9779812345678' }, otp_sent: true }),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminUsersController],
      providers: [{ provide: AdminUsersService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(AdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    // Mirror main.ts exactly, or the DTO rules under test would not run.
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => jest.clearAllMocks());

  it('creates a user and reports that the OTP was sent', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ phone: '9812345678', full_name: 'Nikita Thapa' })
      .expect(201);

    expect(res.body.otp_sent).toBe(true);
    expect(res.body.data.phone).toBe('+9779812345678');
  });

  it('rejects a request with no phone', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ full_name: 'Nikita Thapa' })
      .expect(400);

    expect(service.createUser).not.toHaveBeenCalled();
  });

  it('rejects a full_name shorter than the DTO minimum', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ phone: '9812345678', full_name: 'N' })
      .expect(400);
  });

  it('rejects an invalid email instead of storing it', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ phone: '9812345678', full_name: 'Nikita Thapa', email: 'not-an-email' })
      .expect(400);
  });

  it('strips unknown fields rather than passing them through', async () => {
    // forbidNonWhitelisted means an attempt to set, say, trust_score is a 400 —
    // an admin must not be able to hand-set fields the DTO does not expose.
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ phone: '9812345678', full_name: 'Nikita Thapa', trust_score: 999 })
      .expect(400);
  });

  it('treats an empty-string email as "not provided"', async () => {
    // Regression: @IsOptional() does not skip '', so a form posting every field
    // used to fail @IsEmail and 400 the whole update.
    await request(app.getHttpServer())
      .post('/api/v1/admin/users')
      .send({ phone: '9812345678', full_name: 'Nikita Thapa', email: '' })
      .expect(201);
  });

  it('resends a login OTP for an existing user', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/users/u1/send-otp')
      .expect(201);

    expect(res.body.otp_sent).toBe(true);
    expect(service.sendOtp).toHaveBeenCalledWith('u1', expect.anything());
  });

  it('lists users through the paginated envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/admin/users').expect(200);

    expect(res.body).toEqual({ data: [], total: 0, limit: 25, offset: 0 });
  });

  it('updates a user role', async () => {
    const res = await request(app.getHttpServer())
      .put('/api/v1/admin/users/u1')
      .send({ role: 'admin' })
      .expect(200);

    expect(res.body.data.role).toBe('admin');
  });

  it('rejects an unknown role value', async () => {
    await request(app.getHttpServer())
      .put('/api/v1/admin/users/u1')
      .send({ role: 'superuser' })
      .expect(400);

    expect(service.updateUser).not.toHaveBeenCalled();
  });
});
