import mongoose from 'mongoose';
import { AuditOptions } from './types';
import { AuditSchema } from './audit.schema';

const DEFAULT_OPTIONS: AuditOptions = {
  auditCollectionName: 'audit_logs',
  excludeModels: [],
  getActor: () => null,
  includeSnapshots: false,
};

function safeModel(connection: mongoose.Connection, name: string) {
  try {
    return connection.model(name);
  } catch {
    return connection.model(name, AuditSchema, name);
  }
}

function buildDiff(before: any, after: any) {
  if (!before) return { added: after, removed: null, changed: null };
  const added: any = {};
  const removed: any = {};
  const changed: any = {};
  const keys = new Set([...Object.keys(before||{}), ...Object.keys(after||{})]);
  keys.forEach(k => {
    const b = before ? before[k] : undefined;
    const a = after ? after[k] : undefined;
    if (b === undefined && a !== undefined) added[k] = a;
    else if (b !== undefined && a === undefined) removed[k] = b;
    else if (JSON.stringify(b) !== JSON.stringify(a)) changed[k] = { before: b, after: a };
  });
  return { added, removed, changed };
}

export function auditPlugin(schema: mongoose.Schema, opts?: Partial<AuditOptions>) {
  const options: AuditOptions = { ...DEFAULT_OPTIONS, ...(opts || {}) };

  (schema as any).statics.__auditOptions = options;

  let getAuditModel = (connection: mongoose.Connection) => {
    const modelName = options.auditCollectionName || 'audit_logs';
    if ((connection as any).__auditModel) return (connection as any).__auditModel;
    const m = safeModel(connection, modelName);
    (connection as any).__auditModel = m;
    return m;
  };

  // CREATE (document save)
  schema.post('save', async function (doc: any) {
    try {
      const model = this.constructor;
      const modelName = model.modelName || schema.options.collection || 'unknown';
      if (options.excludeModels?.includes(modelName)) return;
      const conn = model.db as mongoose.Connection;
      const AuditModel = getAuditModel(conn);
      const actor = await Promise.resolve(options.getActor?.());
      const after = options.includeSnapshots ? doc.toObject({ depopulate: true }) : null;
      await AuditModel.create({
        collectionName: modelName,
        documentId: doc._id,
        op: 'create',
        actor,
        after,
      });
    } catch (e) { /* swallow to avoid breaking app */ }
  });

  // findOneAndUpdate (capture before in pre)
  schema.pre('findOneAndUpdate', async function (next) {
    try {
      const query = this as any;
      const model = query.model as mongoose.Model<any>;
      const before = await model.findOne(query.getQuery()).lean();
      (this as any).__auditBefore = before;
    } catch {}
    next();
  });

  schema.post('findOneAndUpdate', async function (res: any) {
    try {
      const query = this as any;
      const model = query.model as mongoose.Model<any>;
      const modelName = model.modelName;
      if (options.excludeModels?.includes(modelName)) return;
      const conn = model.db as mongoose.Connection;
      const AuditModel = getAuditModel(conn);
      const before = (this as any).__auditBefore || null;
      const after = options.includeSnapshots ? (res ? res.toObject({ depopulate: true }) : null) : null;
      const diff = buildDiff(before, after);
      const actor = await Promise.resolve(options.getActor?.());
      await AuditModel.create({
        collectionName: modelName,
        documentId: res ? res._id : (this as any).getQuery()?._id || null,
        op: 'update',
        actor,
        before: options.includeSnapshots ? before : null,
        after,
        diff,
      });
    } catch {}
  });

  // findOneAndDelete / delete hooks
  schema.pre('findOneAndDelete', async function (next) {
    try {
      const query = this as any;
      const model = query.model as mongoose.Model<any>;
      const before = await model.findOne(query.getQuery()).lean();
      (this as any).__auditBefore = before;
    } catch {}
    next();
  });

  schema.post('findOneAndDelete', async function (res: any) {
    try {
      const query = this as any;
      const model = query.model as mongoose.Model<any>;
      const modelName = model.modelName;
      if (options.excludeModels?.includes(modelName)) return;
      const conn = model.db as mongoose.Connection;
      const AuditModel = getAuditModel(conn);
      const before = (this as any).__auditBefore || null;
      const actor = await Promise.resolve(options.getActor?.());
      await AuditModel.create({
        collectionName: modelName,
        documentId: before ? before._id : null,
        op: 'delete',
        actor,
        before: options.includeSnapshots ? before : null,
      });
    } catch {}
  });

  // document deleteOne
  schema.post('deleteOne', { document: true, query: false }, async function () {
    try {
      const doc = this as any;
      const model = (doc && doc.constructor) as mongoose.Model<any>;
      const modelName = model.modelName;
      if (options.excludeModels?.includes(modelName)) return;
      const conn = model.db as mongoose.Connection;
      const AuditModel = getAuditModel(conn);
      const actor = await Promise.resolve(options.getActor?.());
      await AuditModel.create({
        collectionName: modelName,
        documentId: doc._id,
        op: 'delete',
        actor,
        before: options.includeSnapshots ? doc.toObject({ depopulate: true }) : null,
      });
    } catch {}
  });
}

export default auditPlugin;
