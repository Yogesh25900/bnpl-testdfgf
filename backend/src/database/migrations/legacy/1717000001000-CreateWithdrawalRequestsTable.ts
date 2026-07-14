import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateWithdrawalRequestsTable1717000001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const withdrawalTableExists = await queryRunner.hasTable('withdrawal_requests');
    if (!withdrawalTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'withdrawal_requests',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'user_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'wallet_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'withdrawal_uuid', type: 'varchar', length: '100', isUnique: true, isNullable: false },
            { name: 'amount', type: 'decimal', precision: 10, scale: 2, isNullable: false },
            { name: 'fee_amount', type: 'decimal', precision: 10, scale: 2, isNullable: false },
            { name: 'net_amount', type: 'decimal', precision: 10, scale: 2, isNullable: false },
            { name: 'bank_name', type: 'varchar', length: '150', isNullable: false },
            { name: 'bank_account_number', type: 'varchar', length: '100', isNullable: false },
            { name: 'bank_account_holder', type: 'varchar', length: '150', isNullable: false },
            { name: 'bank_account_type', type: 'varchar', length: '50', isNullable: false },
            { name: 'status', type: 'enum', enum: ['pending', 'completed', 'failed', 'cancelled'], default: "'pending'" },
            { name: 'transaction_uuid', type: 'varchar', length: '255', isNullable: true },
            { name: 'processed_at', type: 'datetime', isNullable: true },
            { name: 'failure_reason', type: 'text', isNullable: true },
            { name: 'created_at', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
            { name: 'updated_at', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          ],
        }),
      );

      await queryRunner.createForeignKeys('withdrawal_requests', [
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
        new TableForeignKey({
          columnNames: ['wallet_id'],
          referencedTableName: 'wallets',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      ]);

      await queryRunner.createIndex(
        'withdrawal_requests',
        new TableIndex({ name: 'idx_withdrawal_user_id', columnNames: ['user_id'] }),
      );

      await queryRunner.createIndex(
        'withdrawal_requests',
        new TableIndex({ name: 'idx_withdrawal_status', columnNames: ['status'] }),
      );

      await queryRunner.createIndex(
        'withdrawal_requests',
        new TableIndex({ name: 'idx_withdrawal_uuid', columnNames: ['withdrawal_uuid'] }),
      );
    }

    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (paymentTableExists) {
      await queryRunner.query(
        "ALTER TABLE payment_transactions MODIFY COLUMN payment_method enum('esewa','khalti','purchase','withdrawal') NOT NULL DEFAULT 'esewa'",
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (paymentTableExists) {
      await queryRunner.query(
        "ALTER TABLE payment_transactions MODIFY COLUMN payment_method enum('esewa','khalti','purchase') NOT NULL DEFAULT 'esewa'",
      );
    }

    await queryRunner.dropTable('withdrawal_requests');
  }
}