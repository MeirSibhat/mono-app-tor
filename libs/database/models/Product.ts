import mongoose, { Document, Schema } from 'mongoose';

export type ProductCategory =
  | 'Fish'
  | 'Meat'
  | 'Grains'
  | 'Dairy'
  | 'Vegetables'
  | 'Fruits'
  | 'Beverages'
  | 'Snacks';

export interface IProduct extends Document {
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  stock: number;
  sku: string;
  imageUrl?: string;
  isActive: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: true,
      enum: ['Fish', 'Meat', 'Grains', 'Dairy', 'Vegetables', 'Fruits', 'Beverages', 'Snacks'],
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    imageUrl: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);
