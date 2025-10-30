export interface AuditOptions {
    auditCollectionName?: string;
    excludeModels?: string[];
    getActor?: (context?: any) => string | null | Promise<string | null>;
    includeSnapshots?: boolean;
  }
  
  export type AuditOp = 'create' | 'update' | 'delete';
  