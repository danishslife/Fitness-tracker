import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserWeightUnit1766952000000 implements MigrationInterface {
  name = "AddUserWeightUnit1766952000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      ADD COLUMN weight_unit TEXT NOT NULL DEFAULT 'lb';
    `);
    await queryRunner.query(`
      ALTER TABLE users
      ADD CONSTRAINT chk_users_weight_unit
      CHECK (weight_unit IN ('lb', 'kg'));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_weight_unit;
    `);
    await queryRunner.query(`
      ALTER TABLE users DROP COLUMN IF EXISTS weight_unit;
    `);
  }
}