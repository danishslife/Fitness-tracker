import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { WorkoutSet } from "./WorkoutSet";
import { Exercise } from "./Exercise";
import { WorkoutTemplate } from "./WorkoutTemplate";
import { WorkoutMetaData } from "./WorkoutMetaData";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "first_name", type: "text", nullable: false })
  firstName!: string;

  @Column({ name: "last_name", type: "text", nullable: false })
  lastName!: string;

  @Column({ type: "text", unique: true, nullable: false })
  email!: string;

  @Column({ type: "text", nullable: false })
  password!: string;

  @Column({ name: "weight_unit", type: "text", default: "lb", nullable: false })
  weightUnit!: "lb" | "kg";

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @OneToMany(() => WorkoutSet, (workoutSet) => workoutSet.user)
  workoutSets!: WorkoutSet[];

  @OneToMany(() => Exercise, (exercise) => exercise.user)
  exercises!: Exercise[];

  @OneToMany(() => WorkoutTemplate, (workoutTemplate) => workoutTemplate.user)
  workoutTemplates!: WorkoutTemplate[];

  @OneToMany(() => WorkoutMetaData, (wmd) => wmd.user)
  workoutMetaData!: WorkoutMetaData[];
}
