import mongoose, { Document, Schema } from 'mongoose';

// Override price & duration per worker per service
export interface IWorkerService extends Document {
  workerId:   mongoose.Types.ObjectId;
  serviceId:  mongoose.Types.ObjectId;
  businessId: mongoose.Types.ObjectId;
  price:      number;
  duration:   number; // minutes
  isActive:   boolean;
  createdAt:  Date;
  updatedAt:  Date;
}

const workerServiceSchema = new Schema<IWorkerService>(
  {
    workerId:   { type: Schema.Types.ObjectId, ref: 'User',     required: true },
    serviceId:  { type: Schema.Types.ObjectId, ref: 'Service',  required: true },
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    price:      { type: Number, required: true, min: 0 },
    duration:   { type: Number, required: true, min: 1 },
    isActive:   { type: Boolean, default: true },
  },
  { timestamps: true }
);

// unique combo: one price record per worker+service
workerServiceSchema.index({ workerId: 1, serviceId: 1 }, { unique: true });

export const WorkerService = mongoose.model<IWorkerService>('WorkerService', workerServiceSchema);
