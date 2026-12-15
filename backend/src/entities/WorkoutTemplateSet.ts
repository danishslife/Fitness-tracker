import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { WorkoutTemplate } from "./WorkoutTemplate";
import { Exercise } from "./Exercise";

@Entity("workout_template_set")
export class WorkoutTemplateSet {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "integer", nullable: false })
  weight!: number;

  @Column({ type: "integer", nullable: false })
  reps!: number;

  @Column({ name: "sort_order", type: "integer", nullable: false })
  sortOrder!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @ManyToOne(() => Exercise, (exercise) => exercise.workoutTemplateSet, {
    onDelete: "RESTRICT",
    nullable: false,
  })
  @JoinColumn({ name: "exercise_catalog_id" })
  exercise!: Exercise;

  @ManyToOne(
    () => WorkoutTemplate,
    (workoutTemplate) => workoutTemplate.workoutTemplateSet,
    {
      onDelete: "CASCADE",
      nullable: false,
    },
  )
  @JoinColumn({ name: "workout_template_id" })
  workoutTemplate!: WorkoutTemplate;
}
