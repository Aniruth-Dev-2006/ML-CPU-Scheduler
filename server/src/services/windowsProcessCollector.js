import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { config } from "../config/env.js";
import { mapLiveProcessToTask } from "../utils/processMapper.js";

const execFileAsync = promisify(execFile);

const buildCollectorScript = (limit) =>
  [
    `$limit = ${limit};`,
    "Get-Process",
    "| Sort-Object -Property CPU -Descending",
    "| Select-Object -First $limit -Property Id,ProcessName,CPU,WorkingSet64,PriorityClass",
    "| ConvertTo-Json -Compress",
  ].join(" ");

export const collectLiveProcesses = async (limit = 12) => {
  if (!config.allowLiveCollector) {
    throw new Error("Live process collector is disabled by configuration.");
  }

  const cappedLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const script = buildCollectorScript(cappedLimit);

  const { stdout } = await execFileAsync(
    "powershell",
    ["-NoProfile", "-Command", script],
    { maxBuffer: 1024 * 1024 },
  );

  if (!stdout || !stdout.trim()) {
    return [];
  }

  const parsed = JSON.parse(stdout);
  const processList = Array.isArray(parsed) ? parsed : [parsed];
  return processList.map((item, index) => mapLiveProcessToTask(item, index));
};
