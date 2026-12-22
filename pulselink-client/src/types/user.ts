export type Role = "donor" | "volunteer" | "admin";
export type AccountStatus = "active" | "blocked";

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role: Role;
  status: AccountStatus;
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PublicDonor = {
  id: string;
  name: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role: Role;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminUsersResponse = {
  users: UserProfile[];
  pagination: Pagination;
};