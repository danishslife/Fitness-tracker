import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Unique,
} from "typeorm";
import { User } from "./User";
import { WorkoutTemplateSet } from "./WorkoutTemplateSet";
import { WorkoutMetaData } from "./WorkoutMetaData";

@Entity("workout_template")
@Unique("UQ_workout_template_user_name", ["user", "name"])
export class WorkoutTemplate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "text", nullable: false })
  name!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @ManyToOne(() => User, (user) => user.workoutTemplates, {
    onDelete: "CASCADE",
    nullable: false,
  })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @OneToMany(
    () => WorkoutTemplateSet,
    (workoutTemplateSet) => workoutTemplateSet.workoutTemplate,
  )
  workoutTemplateSet!: WorkoutTemplateSet[];

  @OneToMany(() => WorkoutMetaData, (wmd) => wmd.appliedTemplate)
  workoutMetaData!: WorkoutMetaData[];
}
