import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Organization } from '../orgs/organization.entity';
import { User } from '../users/user.entity';

@Entity('tasks')
export class Task {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    title!: string;

    @Column({type: 'text', nullable: true})
    description!: string | null;

    @Column({ type: 'text', default: 'todo' })
    status!: 'todo' | 'in-progress' | 'done';

    @Column({ type: 'text', nullable: true})
    category?: 'Work' | 'Personal' | null;

    @ManyToOne(() => User, { eager: true, nullable: false })
    owner!: string;

    @ManyToOne(() => Organization, { eager: true, nullable: false })
    org!: Organization;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}