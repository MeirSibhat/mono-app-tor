import mongoose, { Document, Schema } from 'mongoose';

export interface IWorkingHour {
  dayOfWeek: number; // 0=Sun ... 6=Sat
  open: string;      // "09:00"
  close: string;     // "18:00"
  isOpen: boolean;
}

export interface IBusiness extends Document {
  name: string;
  description?: string;
  category: string;
  slug?: string;
  adminId: mongoose.Types.ObjectId;
  address?: {
    street?: string;
    city?: string;
    country?: string;
    zipCode?: string;
  };
  phone?: string;
  workingHours: IWorkingHour[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const workingHourSchema = new Schema<IWorkingHour>(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    open:      { type: String, required: true, default: '09:00' },
    close:     { type: String, required: true, default: '18:00' },
    isOpen:    { type: Boolean, default: true },
  },
  { _id: false }
);

const businessSchema = new Schema<IBusiness>(
  {
    name:        { type: String, required: true, trim: true },
    description: { type: String },
    category:    { type: String, required: true, enum: ['מספרה', 'ביסטרו', 'קוסמטיקה', 'ספא', 'רפואה', 'אחר'] },
    adminId:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
    address: {
      street:  String,
      city:    String,
      country: String,
      zipCode: String,
    },
    phone:        { type: String },
    slug:         { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    workingHours: { type: [workingHourSchema], default: [] },
    isActive:     { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Business = mongoose.model<IBusiness>('Business', businessSchema);
