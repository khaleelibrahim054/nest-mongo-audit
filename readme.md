🧾 NestJS Mongo Audit Plugin

A lightweight NestJS + Mongoose plugin that automatically logs all create, update, and delete operations to a dedicated audit collection.

Perfect for applications that require change tracking, data integrity, or regulatory compliance — with just one line of configuration.

🚀 Features

✅ Tracks Create, Update, and Delete operations automatically

✅ Works with NestJS + Mongoose

✅ Optional snapshots of documents (before & after)

✅ Records actor/user performing the change

✅ Excludes specific models if needed

✅ Minimal setup (plug-and-play module)

📦 Installation
npm install @yourusername/nest-mongo-audit


or

yarn add @yourusername/nest-mongo-audit

🛠️ Quick Start
1. Import the module in your AppModule
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NestAuditModule } from '@yourusername/nest-mongo-audit';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI),
    NestAuditModule.forRoot({
      auditCollectionName: 'audit_logs',
      getActor: (ctx) => ctx?.user?.id || null,
      includeSnapshots: true,
    }),
  ],
})
export class AppModule {}


That’s it 🎉
Now every create, update, or delete on any Mongoose model will be automatically logged.

🧩 Example Audit Log

Each change is stored in your audit_logs (or custom name) collection:

{
  "_id": "673e2b1f8cc8d27b6f234567",
  "collectionName": "users",
  "documentId": "673e2b1e8cc8d27b6f234123",
  "op": "update",
  "actor": "user_102",
  "when": "2025-10-30T06:45:00.000Z",
  "before": { "email": "old@example.com" },
  "after": { "email": "new@example.com" },
  "diff": {
    "changed": {
      "email": {
        "before": "old@example.com",
        "after": "new@example.com"
      }
    }
  }
}

⚙️ Configuration Options
Option	Type	Default	Description
auditCollectionName	string	"audit_logs"	Collection name where audit entries are saved
excludeModels	string[]	[]	List of model names to exclude from logging
getActor	() => Promise<string> | string | null	() => null	Function to capture who performed the operation
includeSnapshots	boolean	false	Include full document snapshots (before & after)
🔧 Advanced Usage
Use the plugin manually on specific models

If you only want to track certain collections:

import mongoose from 'mongoose';
import { auditPlugin } from '@yourusername/nest-mongo-audit';

const UserSchema = new mongoose.Schema({
  name: String,
  email: String,
});

UserSchema.plugin(auditPlugin, {
  includeSnapshots: true,
});

export const User = mongoose.model('User', UserSchema);

🧰 Development & Local Testing

If you’re developing this package locally and want to test it in another project:

# In the plugin folder
npm link

# In your NestJS project
npm link @yourusername/nest-mongo-audit


Then import it as normal.

🧪 Example Log Hooks

The plugin hooks into:

save

findOneAndUpdate

findOneAndDelete

deleteOne

Each hook safely records changes without interfering with your app flow.

🪶 Example Audit Schema

The plugin creates or reuses an audit collection with this schema:

{
  collectionName: String,
  documentId: mongoose.Schema.Types.ObjectId,
  op: String, // create | update | delete
  actor: String,
  when: { type: Date, default: Date.now },
  before: Object,
  after: Object,
  diff: Object
}

🧑‍💻 Contributing

Pull requests are welcome!