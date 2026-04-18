import mongoose, { Document, Schema } from 'mongoose';

export interface IRole extends Document {
  name: 'user' | 'admin' | 'super-admin';
  permissions: string[];
  description: string;
}

const roleSchema = new Schema<IRole>({
  name: {
    type: String,
    enum: ['user', 'admin', 'super-admin'],
    required: true,
    unique: true,
  },
  permissions: {
    type: [String],
    default: [],
  },
  description: String,
});

export const Role = mongoose.model<IRole>('Role', roleSchema);

// Default roles
export const DEFAULT_ROLES = [
  {
    name: 'user',
    permissions: ['read:profile', 'read:public'],
    description: 'Regular user with basic permissions',
  },
  {
    name: 'admin',
    permissions: [
      'read:profile',
      'write:profile',
      'read:users',
      'write:users',
      'delete:users',
      'access:admin',
    ],
    description: 'Admin with administrative access',
  },
  {
    name: 'super-admin',
    permissions: [
      'read:all',
      'write:all',
      'delete:all',
      'access:super-admin',
      'manage:roles',
    ],
    description: 'Super admin with all permissions',
  },
];
