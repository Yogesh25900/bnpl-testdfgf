import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * payment_method was an enum, which rejected any gateway/flow identifier not
 * baked into the schema. Widen it to a varchar so new payment methods don't
 * require a migration.
 */
export class RelaxPaymentMethodColumn1717000003000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (!paymentTableExists) {
      return;
    }

    await queryRunner.query(
      "ALTER TABLE payment_transactions MODIFY COLUMN payment_method varchar(50) NOT NULL DEFAULT 'esewa'",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (!paymentTableExists) {
      return;
    }

    await queryRunner.query(
      "ALTER TABLE payment_transactions MODIFY COLUMN payment_method enum('esewa','khalti','purchase','installment','withdrawal') NOT NULL DEFAULT 'esewa'",
    );
  }
}
