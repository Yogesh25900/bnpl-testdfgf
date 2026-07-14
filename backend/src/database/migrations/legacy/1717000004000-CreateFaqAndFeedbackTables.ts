import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateFaqAndFeedbackTables1717000004000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const faqsTableExists = await queryRunner.hasTable('faqs');
    if (!faqsTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'faqs',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'question', type: 'varchar', length: '255', isNullable: false },
            { name: 'answer', type: 'text', isNullable: false },
            { name: 'category', type: 'varchar', length: '100', isNullable: true },
            { name: 'is_published', type: 'boolean', default: true },
            { name: 'sort_order', type: 'int', default: 0 },
            { name: 'created_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'updated_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'created_at', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
            {
              name: 'updated_at',
              type: 'datetime',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
            },
          ],
          indices: [
            { name: 'idx_faqs_category', columnNames: ['category'] },
            { name: 'idx_faqs_is_published', columnNames: ['is_published'] },
            { name: 'idx_faqs_sort_order', columnNames: ['sort_order'] },
          ],
        }),
      );
    }

    const feedbackTableExists = await queryRunner.hasTable('feedback_submissions');
    if (!feedbackTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'feedback_submissions',
          columns: [
            { name: 'id', type: 'varchar', length: '36', isPrimary: true },
            { name: 'user_id', type: 'varchar', length: '36', isNullable: true },
            { name: 'name', type: 'varchar', length: '150', isNullable: true },
            { name: 'email', type: 'varchar', length: '255', isNullable: true },
            { name: 'subject', type: 'varchar', length: '200', isNullable: false },
            {
              name: 'category',
              type: 'enum',
              enum: ['general', 'payment', 'order', 'kyc', 'technical', 'other'],
              isNullable: false,
            },
            { name: 'message', type: 'text', isNullable: false },
            {
              name: 'status',
              type: 'enum',
              enum: ['new', 'in_review', 'resolved', 'closed'],
              default: "'new'",
            },
            { name: 'admin_reply', type: 'text', isNullable: true },
            { name: 'reviewed_by', type: 'varchar', length: '36', isNullable: true },
            { name: 'reviewed_at', type: 'datetime', isNullable: true },
            { name: 'created_at', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
            {
              name: 'updated_at',
              type: 'datetime',
              default: 'CURRENT_TIMESTAMP',
              onUpdate: 'CURRENT_TIMESTAMP',
            },
          ],
          indices: [
            { name: 'idx_feedback_user_id', columnNames: ['user_id'] },
            { name: 'idx_feedback_status', columnNames: ['status'] },
            { name: 'idx_feedback_category', columnNames: ['category'] },
            { name: 'idx_feedback_created_at', columnNames: ['created_at'] },
          ],
        }),
      );

      await queryRunner.createForeignKeys('feedback_submissions', [
        new TableForeignKey({
          columnNames: ['user_id'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
        }),
        new TableForeignKey({
          columnNames: ['reviewed_by'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
        }),
      ]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const feedbackTableExists = await queryRunner.hasTable('feedback_submissions');
    if (feedbackTableExists) {
      await queryRunner.dropTable('feedback_submissions');
    }

    const faqsTableExists = await queryRunner.hasTable('faqs');
    if (faqsTableExists) {
      await queryRunner.dropTable('faqs');
    }
  }
}
