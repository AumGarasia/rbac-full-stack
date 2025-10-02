import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export const AuditActions = [
  'CREATE_TASK',
  'UPDATE_TASK',
  'DELETE_TASK',
  'LOGIN',
  'LOGOUT',
] as const;
export type AuditAction = (typeof AuditActions)[number];

@Entity({ name: 'audit_logs' })
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'text' })
  userId!: string;

  // SQLite doesn't have enums: store as text
  @Index()
  @Column({ type: 'text' })
  action!: AuditAction;

  @Index()
  @Column({ type: 'text', length: 50 })
  resourceType!: string;

  @Index()
  @Column({ type: 'text', length: 50 })
  resourceId!: string;

  // SQLite: use simple-json
  @Column({ type: 'simple-json', nullable: true })
  metadata?: Record<string, any> | null;

  @CreateDateColumn({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  timestamp!: Date;
}
