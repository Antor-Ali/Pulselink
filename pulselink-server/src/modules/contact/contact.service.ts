import { AppError } from "../../utils/AppError";
import { ContactModel } from "./contact.model";
import type { CreateContactInput } from "./contact.validation";

export const contactService = {
  async create(payload: CreateContactInput) {
    const doc = await ContactModel.create(payload);
    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      subject: doc.subject,
      createdAt: new Date(doc.createdAt).toISOString(),
    };
  },

  async list() {
    const docs = await ContactModel.find({}).sort({ createdAt: -1 }).limit(200).exec();
    return docs.map((doc) => ({
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      subject: doc.subject,
      message: doc.message,
      createdAt: new Date(doc.createdAt).toISOString(),
    }));
  },
};

