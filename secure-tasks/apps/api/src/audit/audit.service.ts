import { Injectable, Logger } from '@nestjs/common';

export interface AuditEntry {
  at: string;
  actor?: string;
  action: string;
  details?: any;
}

@Injectable()
export class AuditService {
  private entries: AuditEntry[] = [];
  log(entry: Omit<AuditEntry, 'at'>) {
    const withTime = { ...entry, at: new Date().toISOString() };
    this.entries.unshift(withTime);
    Logger.log(`[AUDIT] ${withTime.at} ${withTime.actor ?? 'anon'} ${withTime.action}`);
  }
  list() {
    return this.entries.slice(0, 200);
  }
}
