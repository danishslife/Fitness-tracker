import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from "typeorm";
import { User } from "./User";
import { WorkoutTemplate } from "./WorkoutTemplate";

export interface WorkoutSetSnapshotItem {
  exerciseCatalogId: number;
  sortOrder: number;
  weight: number;
  reps: number;
}

@Entity("workout_meta_data")
@Unique("UQ_workout_meta_data_user_workout_date", ["user", "workoutDate"])
export class WorkoutMetaData {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "workout_date", type: "date", nullable: false })
  workoutDate!: string;

  @Column({ name: "start_time", type: "timestamptz", nullable: true })
  startTime!: Date | null;

  @Column({ name: "sets_snapshot", type: "jsonb", nullable: false })
  setsSnapshot!: WorkoutSetSnapshotItem[];

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @ManyToOne(() => User, (user) => user.workoutMetaData, {
    onDelete: "CASCADE",
    nullable: false,
  })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @ManyToOne(() => WorkoutTemplate, (wt) => wt.workoutMetaData, {
    onDelete: "SET NULL",
    nullable: true,
  })
  @JoinColumn({ name: "applied_template_id" })
  appliedTemplate!: WorkoutTemplate | null;
}