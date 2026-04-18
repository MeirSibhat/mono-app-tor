import mongoose, { Document, Schema } from 'mongoose';

export interface IPermission extends Document {
  name: string;
  description: string;
  resource: string;
  action: string;
}

const permissionSchema = new Schema<IPermission>({
  name: {
    type: String,
    required: true,
    unique: true,
  },
  description: String,
  resource: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    required: true,
    enum: ['read', 'write', 'delete', 'manage'],
  },
});

export const Permission = mongoose.model<IPermission>(
  'Permission',
  permissionSchema
);
