import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    discountPercent: { type: Number, required: true, min: 1, max: 90 },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    storeName: { type: String, default: 'S.A Shraddha Enterprises' },
    announcementText: {
      type: String,
      default: 'Complimentary Express Shipping on orders ₹1,999+',
    },
    freeShippingThreshold: { type: Number, default: 1999 },
    coupons: {
      type: [couponSchema],
      default: [
        { code: 'WELCOME10', discountPercent: 10, active: true },
        { code: 'FESTIVE15', discountPercent: 15, active: true },
      ],
    },
  },
  { timestamps: true }
);

export default mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
