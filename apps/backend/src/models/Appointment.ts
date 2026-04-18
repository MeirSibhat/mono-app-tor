import mongoose, { Document, Schema } from 'mongoose';

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface IAppointment extends Document {
  customerId:  mongoose.Types.ObjectId;
  workerId:    mongoose.Types.ObjectId;
  serviceId:   mongoose.Types.ObjectId;
  businessId:  mongoose.Types.ObjectId;
  date:        Date;
  startTime:   string; // "10:00"
  endTime:     string; // "10:30"
  status:      AppointmentStatus;
  totalPrice:  number;
  notes?:      string;
  createdAt:   Date;
  updatedAt:   Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    customerId:  { type: Schema.Types.ObjectId, ref: 'User',     required: true },
    workerId:    { type: Schema.Types.ObjectId, ref: 'User',     required: true },
    serviceId:   { type: Schema.Types.ObjectId, ref: 'Service',  required: true },
    businessId:  { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    date:        { type: Date, required: true },
    startTime:   { type: String, required: true },
    endTime:     { type: String, required: true },
    status:      { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
    totalPrice:  { type: Number, required: true, min: 0 },
    notes:       { type: String },
  },
  { timestamps: true }
);

export const Appointment = mongoose.model<IAppointment>('Appointment', appointmentSchema);
