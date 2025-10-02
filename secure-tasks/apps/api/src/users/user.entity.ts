import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Index } from 'typeorm';
import { Organization } from '../orgs/organization.entity';
import { Role } from '@secure-tasks/auth';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index({ unique: true })
    @Column()
    username: string;

    @Column()
    passwordHash: string;

    @Column({ type: 'text' })
    role!: Role;

    @ManyToOne(() => Organization, { eager: true, nullable: false })
    org!: Organization;
}