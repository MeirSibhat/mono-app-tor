import mongoose, { Document, Schema } from 'mongoose';

export interface IService extends Document {
  name: string;
  description?: string;
  businessId: mongoose.Types.ObjectId;
  basePrice: number;
  baseDuration: number; // minutes
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    name:         { type: String, required: true, trim: true },
    description:  { type: String },
    businessId:   { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    basePrice:    { type: Number, required: true, min: 0 },
    baseDuration: { type: Number, required: true, min: 1 }, // minutes
    isActive:     { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Service = mongoose.model<IService>('Service', serviceSchema);
