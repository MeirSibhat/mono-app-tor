import mongoose, { Document, Schema } from 'mongoose';

export interface IAvailability extends Document {
  workerId:    mongoose.Types.ObjectId;
  businessId:  mongoose.Types.ObjectId;
  date:        Date;       // specific calendar date (midnight UTC)
  startTime?:  string;     // "09:00" — null if isAvailable=false
  endTime?:    string;     // "18:00" — null if isAvailable=false
  isAvailable: boolean;    // false = day off
  createdAt:   Date;
  updatedAt:   Date;
}

const availabilitySchema = new Schema<IAvailability>(
  {
    workerId:    { type: Schema.Types.ObjectId, ref: 'User',     required: true },
    businessId:  { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    date:        { type: Date, required: true },
    startTime:   { type: String },
    endTime:     { type: String },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

availabilitySchema.index({ workerId: 1, date: 1 }, { unique: true });

export const Availability = mongoose.model<IAvailability>('Availability', availabilitySchema);
