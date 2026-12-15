import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateWorkoutTemplateTables1733251200000 implements MigrationInterface {
  name = "CreateWorkoutTemplateTables1733251200000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
    CREATE TABLE workout_template (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT fk_workout_template_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

    await queryRunner.query(`
    CREATE UNIQUE INDEX "UQ_workout_template_user_name"
      ON workout_template (user_id, name);
  `);

    await queryRunner.query(`
    CREATE TABLE workout_template_set (
      id SERIAL PRIMARY KEY,
      weight INTEGER NOT NULL,
      reps INTEGER NOT NULL,
      sort_order INTEGER NOT NULL,
      exercise_catalog_id INTEGER NOT NULL,
      workout_template_id INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT fk_workout_template_set_exercise
        FOREIGN KEY (exercise_catalog_id)
        REFERENCES exercise_catalog(id) ON DELETE RESTRICT,
      CONSTRAINT fk_workout_template_set_template
        FOREIGN KEY (workout_template_id)
        REFERENCES workout_template(id) ON DELETE CASCADE
    );
  `);

    await queryRunner.query(`
    CREATE TABLE workout_meta_data (
      id SERIAL PRIMARY KEY,
      workout_date DATE NOT NULL,
      start_time TIMESTAMPTZ NULL,
      sets_snapshot JSONB NOT NULL,
      user_id INTEGER NOT NULL,
      applied_template_id INTEGER NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT fk_workout_meta_data_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_workout_meta_data_template
        FOREIGN KEY (applied_template_id)
        REFERENCES workout_template(id) ON DELETE SET NULL
    );
  `);

    await queryRunner.query(`
    CREATE UNIQUE INDEX "UQ_workout_meta_data_user_workout_date"
      ON workout_meta_data (user_id, workout_date);
  `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS workout_meta_data;`);
    await queryRunner.query(`DROP TABLE IF EXISTS workout_template_set;`);
    await queryRunner.query(`DROP TABLE IF EXISTS workout_template;`);
  }
}
