export type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

export type DonationRequest = {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PublicDonationRequest = {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  bloodGroup: DonationRequest["bloodGroup"];
  donationDate: string;
  donationTime: string;
  donationStatus: DonationStatus;
  createdAt?: string;
};

export type CreateDonationRequestPayload = {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: DonationRequest["bloodGroup"];
  donationDate: string;
  donationTime: string;
  requestMessage: string;
};

export type UpdateDonationRequestPayload = Partial<CreateDonationRequestPayload>;
