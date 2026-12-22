import mongoose from "mongoose";
import { AppError } from "../../utils/AppError";
import { DonationRequestModel } from "../donation-request/donationRequest.model";
import { fundingService } from "../funding/funding.service";

const getUserCollection = () => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError(500, "Database connection is not available.");
  return db.collection("user");
};

const startOfDay = (date: Date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const dayLabel = (date: Date) => date.toISOString().slice(0, 10);

const monthLabel = (date: Date) =>
  date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

const weekLabel = (date: Date) =>
  date.toLocaleDateString("en-US", { day: "2-digit", month: "short", timeZone: "UTC" });

export const statsService = {
  async dashboard() {
    const users = getUserCollection();
    const start = startOfDay(new Date());
    start.setMonth(start.getMonth() - 12);

    const [totalUsers, totalDonors, totalRequests, pendingRequests, funding] = await Promise.all([
      users.countDocuments({}),
      users.countDocuments({ role: "donor" }),
      DonationRequestModel.countDocuments({}),
      DonationRequestModel.countDocuments({ donationStatus: "pending" }),
      fundingService.totalSuccessful(),
    ]);

    const rows = await DonationRequestModel.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]);

    const counts = new Map<string, number>(rows.map((row) => [String(row._id), Number(row.count)]));

    const daily = [];
    for (let i = 13; i >= 0; i -= 1) {
      const date = startOfDay(new Date());
      date.setDate(date.getDate() - i);
      const label = dayLabel(date);
      daily.push({ label, value: counts.get(label) ?? 0 });
    }

    const weekly = [];
    for (let week = 7; week >= 0; week -= 1) {
      const weekStart = startOfDay(new Date());
      weekStart.setDate(weekStart.getDate() - (week * 7 + 6));
      const label = weekLabel(weekStart);
      let value = 0;
      for (let i = 0; i < 7; i += 1) {
        const date = startOfDay(new Date());
        date.setDate(date.getDate() - (week * 7 + 6) + i);
        value += counts.get(dayLabel(date)) ?? 0;
      }
      weekly.push({ label, value });
    }

    const monthly = [];
    for (let month = 11; month >= 0; month -= 1) {
      const date = startOfDay(new Date());
      date.setDate(1);
      date.setMonth(date.getMonth() - month);
      const label = monthLabel(date);
      let value = 0;
      const cursor = new Date(date);
      while (cursor.getMonth() === date.getMonth() && cursor.getFullYear() === date.getFullYear()) {
        value += counts.get(dayLabel(cursor)) ?? 0;
        cursor.setDate(cursor.getDate() + 1);
      }
      monthly.push({ label, value });
    }

    return {
      totalUsers,
      totalDonors,
      totalRequests,
      pendingRequests,
      totalFunding: funding.total,
      fundingCount: funding.count,
      charts: { daily, weekly, monthly },
    };
  },
};