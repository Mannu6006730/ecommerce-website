import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true },
    brand: { type: String, default: 'S.A Shraddha Enterprises', trim: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 1 },
    originalPrice: { type: Number, min: 1 },
    rating: { type: Number, default: 4.8 },
    reviewsCount: { type: Number, default: 1 },
    badge: { type: String, trim: true },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    swatches: { type: [String], default: [] },
    colorOptions: {
      type: [
        {
          name: { type: String, required: true },
          hex: { type: String, required: true },
          image: { type: String, required: true },
        },
      ],
      default: [],
    },
    variantLabel: { type: String, default: 'Option' },
    variants: { type: [String], default: ['Standard'] },
    description: { type: String, default: '' },
    specs: { type: [String], default: [] },
    inStock: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Product || mongoose.model('Product', productSchema);
