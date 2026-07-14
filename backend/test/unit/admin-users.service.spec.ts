import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AdminUsersService } from '../../src/modules/admin/admin-users.service';
import { OtpService } from '../../src/modules/auth/otp.service';
import { User, UserRole } from '../../src/database/entities/user.entity';

/**
 * Fully mocked — these tests never touch MySQL, so they cannot damage the dev
 * database the way an integration suite pointed at the wrong DB_NAME could.
 */
describe('AdminUsersService.createUser', () => {
  let service: AdminUsersService;
  let repo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let otp: { generateAndSendOtp: jest.Mock };

  beforeEach(async () => {
    repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((entity) => entity),
      save: jest.fn(async (entity) => ({ ...entity, created_at: new Date(), kyc_status: 'not_submitted' })),
    };
    otp = { generateAndSendOtp: jest.fn().mockResolvedValue(true) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminUsersService,
        { provide: getRepositoryToken(User), useValue: repo },
        { provide: OtpService, useValue: otp },
      ],
    }).compile();

    service = moduleRef.get(AdminUsersService);
  });

  it('stores the normalized phone and sends an OTP to that same string', async () => {
    const result = await service.createUser(
      { phone: '9812345678', full_name: 'Nikita Thapa', send_otp: true },
      '127.0.0.1',
    );

    expect(result.data.phone).toBe('+9779812345678');
    expect(result.otp_sent).toBe(true);
    // The code must go to the stored phone, not the raw admin input.
    expect(otp.generateAndSendOtp).toHaveBeenCalledWith('+9779812345678', expect.anything(), '127.0.0.1');
  });

  it('leaves onboarding_step null because the admin did not verify the phone', async () => {
    // Regression: 'phone_pending' is not in the column's enum and MySQL rejected
    // the whole insert with "Data truncated for column 'onboarding_step'".
    await service.createUser({ phone: '9812345678', full_name: 'Nikita Thapa' });

    const saved = repo.save.mock.calls[0][0];
    expect(saved.onboarding_step).toBeNull();
    expect(saved.trust_score).toBe(0);
    expect(saved.role).toBe(UserRole.CUSTOMER);
  });

  it('rejects a duplicate phone number', async () => {
    repo.findOne.mockResolvedValueOnce({ id: 'existing' });

    await expect(
      service.createUser({ phone: '9812345678', full_name: 'Nikita Thapa' }),
    ).rejects.toThrow(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('still creates the account when OTP delivery fails, reporting otp_sent=false', async () => {
    otp.generateAndSendOtp.mockRejectedValueOnce(new Error('SMTP down'));

    const result = await service.createUser({ phone: '9812345678', full_name: 'Nikita Thapa' });

    // The user exists and the admin can resend — a delivery hiccup must not
    // roll back a successfully created account.
    expect(repo.save).toHaveBeenCalled();
    expect(result.otp_sent).toBe(false);
  });

  it('skips the OTP entirely when send_otp is false', async () => {
    const result = await service.createUser({
      phone: '9812345678',
      full_name: 'Nikita Thapa',
      send_otp: false,
    });

    expect(otp.generateAndSendOtp).not.toHaveBeenCalled();
    expect(result.otp_sent).toBe(false);
  });
});
