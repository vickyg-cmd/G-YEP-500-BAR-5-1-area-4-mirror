import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Area {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  everySeconds!: number;

  @Column()
  message!: string;
}
