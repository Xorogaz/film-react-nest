import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Film } from './film.entity';

@Entity('schedules')
export class Schedule {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('schedules_film_id_idx')
  @Column('uuid', { name: 'film_id' })
  filmId!: string;

  @ManyToOne(() => Film, (film) => film.schedule, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'film_id' })
  film!: Film;

  @Column('timestamptz')
  daytime!: Date;

  @Column('integer')
  hall!: number;

  @Column('integer')
  rows!: number;

  @Column('integer')
  seats!: number;

  @Column('double precision')
  price!: number;

  @Column('text', { array: true, default: '{}' })
  taken!: string[];
}
