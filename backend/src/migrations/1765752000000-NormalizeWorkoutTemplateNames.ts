import { MigrationInterface, QueryRunner } from "typeorm";

export class NormalizeWorkoutTemplateNames1765752000000 implements MigrationInterface {
  name = "NormalizeWorkoutTemplateNames1765752000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE workout_template SET name = LOWER(TRIM(name));
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "UQ_workout_template_user_name";
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_workout_template_user_name"
        ON workout_template (user_id, LOWER(TRIM(name)));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "UQ_workout_template_user_name";
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_workout_template_user_name"
        ON workout_template (user_id, name);
    `);
  }
}