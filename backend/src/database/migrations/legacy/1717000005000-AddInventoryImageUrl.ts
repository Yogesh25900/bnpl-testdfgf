import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddInventoryImageUrl1717000005000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('inventory_items');
    if (!table || table.findColumnByName('image_url')) {
      return;
    }

    await queryRunner.addColumn(
      'inventory_items',
      new TableColumn({
        name: 'image_url',
        type: 'varchar',
        length: '500',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('inventory_items');
    if (table?.findColumnByName('image_url')) {
      await queryRunner.dropColumn('inventory_items', 'image_url');
    }
  }
}
