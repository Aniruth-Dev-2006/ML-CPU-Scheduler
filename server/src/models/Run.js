import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    pid: { type: String, required: true },
    arrivalTime: { type: Number, required: true },
    burstEstimate: { type: Number, required: true },
    priority: { type: Number, required: true },
    ioRatio: { type: Number, required: true },
    queueLength: { type: Number, required: true },
    cpuLoad: { type: Number, required: true },
    predictedBurst: { type: Number, required: true },
  },
  { _id: false },
);

const RunSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ["manual", "live"], default: "manual" },
    predictionSource: { type: String, required: true },
    warning: { type: String },
    inputTasks: { type: [TaskSchema], default: [] },
    scheduler: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("Run", RunSchema);
