import mongoose from 'mongoose';

export const AuditSchema = new mongoose.Schema({
  collectionName: { type: String, required: true },
  documentId: { type: mongoose.Schema.Types.Mixed, required: true },
  op: { type: String, enum: ['create','update','delete'], required: true },
  actor: { type: String, default: null },
  when: { type: Date, default: () => new Date() },
  before: { type: mongoose.Schema.Types.Mixed, default: null },
  after: { type: mongoose.Schema.Types.Mixed, default: null },
  diff: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: false });
