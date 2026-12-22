import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Schedule } from './schedule.entity';

@Entity('films')
export class Film {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('double precision')
  rating!: number;

  @Column('text')
  director!: string;

  @Column('text', { array: true, default: '{}' })
  tags!: string[];

  @Column('text')
  title!: string;

  @Column('text')
  about!: string;

  @Column('text')
  description!: string;

  @Column('text')
  image!: string;

  @Column('text')
  cover!: string;

  @OneToMany(() => Schedule, (session) => session.film)
  schedule!: Schedule[];
}
