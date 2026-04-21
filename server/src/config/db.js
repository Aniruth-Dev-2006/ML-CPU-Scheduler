import mongoose from "mongoose";
import { config } from "./env.js";

export const connectDatabase = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log(`MongoDB connected: ${config.mongoUri}`);
    return true;
  } catch (error) {
    console.warn(
      `MongoDB not connected (${error.message}). Server will continue without persistence.`,
    );
    return false;
  }
};
