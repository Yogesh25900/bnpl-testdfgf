import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateRepaymentInstallmentsTable1717000002000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const repaymentsTableExists = await queryRunner.hasTable('repayments');
    if (repaymentsTableExists) {
      const columns = await queryRunner.getTable('repayments');
      if (columns) {
        const existingColumnNames = columns.columns.map((column) => column.name);

        const addIfMissing = async (name: string, query: string) => {
          if (!existingColumnNames.includes(name)) {
            await queryRunner.query(query);
          }
        };

        await addIfMissing('principal_amount', "ALTER TABLE repayments ADD COLUMN principal_amount decimal(12,2) NOT NULL DEFAULT 0");
        await addIfMissing('interest_amount', "ALTER TABLE repayments ADD COLUMN interest_amount decimal(12,2) NOT NULL DEFAULT 0");
        await addIfMissing('installment_amount', "ALTER TABLE repayments ADD COLUMN installment_amount decimal(12,2) NOT NULL DEFAULT 0");
        await addIfMissing('remaining_amount', "ALTER TABLE repayments ADD COLUMN remaining_amount decimal(12,2) NOT NULL DEFAULT 0");
        await addIfMissing('down_payment_amount', "ALTER TABLE repayments ADD COLUMN down_payment_amount decimal(12,2) NOT NULL DEFAULT 0");
      }
    }

    const installmentsTableExists = await queryRunner.hasTable('repayment_installments');
    if (!installmentsTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'repayment_installments',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'user_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'order_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'repayment_id', type: 'varchar', length: '36', isNullable: false },
            { name: 'installment_number', type: 'int', isNullable: false },
            { name: 'amount', type: 'decimal', precision: 12, scale: 2, isNullable: false },
            { name: 'paid_amount', type: 'decimal', precision: 12, scale: 2, default: 0 },
            { name: 'principal_amount', type: 'decimal', precision: 12, scale: 2, default: 0 },
            { name: 'interest_amount', type: 'decimal', precision: 12, scale: 2, default: 0 },
            { name: 'due_date', type: 'datetime', isNullable: false },
            { name: 'status', type: 'enum', enum: ['pending', 'active', 'paid', 'overdue', 'cancelled'], default: "'pending'" },
            { name: 'paid_at', type: 'datetime', isNullable: true },
            { name: 'transaction_uuid', type: 'varchar', length: '100', isNullable: true },
            { name: 'created_at', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
            { name: 'updated_at', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          ],
        }),
      );

      await queryRunner.createForeignKeys('repayment_installments', [
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
        new TableForeignKey({
          columnNames: ['order_id'],
          referencedTableName: 'orders',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
        new TableForeignKey({
          columnNames: ['repayment_id'],
          referencedTableName: 'repayments',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      ]);

      await queryRunner.createIndex(
        'repayment_installments',
        new TableIndex({ name: 'idx_repayment_installments_repayment_id', columnNames: ['repayment_id'] }),
      );

      await queryRunner.createIndex(
        'repayment_installments',
        new TableIndex({ name: 'idx_repayment_installments_user_id', columnNames: ['user_id'] }),
      );

      await queryRunner.createIndex(
        'repayment_installments',
        new TableIndex({ name: 'idx_repayment_installments_status', columnNames: ['status'] }),
      );

      await queryRunner.createIndex(
        'repayment_installments',
        new TableIndex({ name: 'idx_repayment_installments_unique', columnNames: ['repayment_id', 'installment_number'], isUnique: true }),
      );
    }

    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (paymentTableExists) {
      await queryRunner.query(
        "ALTER TABLE payment_transactions MODIFY COLUMN payment_method enum('esewa','khalti','purchase','installment','withdrawal') NOT NULL DEFAULT 'esewa'",
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const paymentTableExists = await queryRunner.hasTable('payment_transactions');
    if (paymentTableExists) {
      await queryRunner.query(
        "ALTER TABLE payment_transactions MODIFY COLUMN payment_method enum('esewa','khalti','purchase','withdrawal') NOT NULL DEFAULT 'esewa'",
      );
    }

    await queryRunner.dropTable('repayment_installments');
  }
}