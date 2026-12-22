import { Schema, model, models } from "mongoose";

export type ContactMessage = {
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: Date;
  updatedAt: Date;
};

const contactSchema = new Schema<ContactMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: true },
);

contactSchema.index({ createdAt: -1 });

export const ContactModel = models.Contact || model<ContactMessage>("Contact", contactSchema);