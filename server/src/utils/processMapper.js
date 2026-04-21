const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const sanitizePid = (pid, fallback) => {
  const normalized = String(pid ?? fallback).trim();
  const safe = normalized.replace(/[\r\n,]/g, "_");
  return safe.length > 0 ? safe : fallback;
};

export const normalizeTask = (task, index) => ({
  pid: sanitizePid(task.pid, `P${index + 1}`),
  arrivalTime: Math.max(0, Math.round(toNumber(task.arrivalTime, index))),
  burstEstimate: Math.max(1, toNumber(task.burstEstimate, 5)),
  priority: clamp(Math.round(toNumber(task.priority, 5)), 1, 10),
  ioRatio: clamp(toNumber(task.ioRatio, 0.25), 0, 1),
  queueLength: clamp(Math.round(toNumber(task.queueLength, 8)), 0, 120),
  cpuLoad: clamp(toNumber(task.cpuLoad, 0.5), 0, 1),
});

export const normalizeTasks = (tasks) =>
  tasks.map((task, index) => normalizeTask(task, index));

const randomFloat = (min, max) => Math.random() * (max - min) + min;
const randomInt = (min, max) => Math.floor(randomFloat(min, max + 1));

export const generateSyntheticTasks = (count = 8) => {
  const total = clamp(Math.round(toNumber(count, 8)), 1, 40);
  return Array.from({ length: total }, (_, index) =>
    normalizeTask(
      {
        pid: `P${index + 1}`,
        arrivalTime: randomInt(0, 14),
        burstEstimate: randomFloat(1.5, 16),
        priority: randomInt(1, 10),
        ioRatio: randomFloat(0, 1),
        queueLength: randomInt(2, 28),
        cpuLoad: randomFloat(0.2, 0.95),
      },
      index,
    ),
  );
};

const PRIORITY_MAP = {
  RealTime: 1,
  High: 2,
  AboveNormal: 4,
  Normal: 5,
  BelowNormal: 7,
  Idle: 10,
};

export const mapLiveProcessToTask = (processInfo, index) => {
  const cpuSeconds = toNumber(processInfo.CPU, 0);
  const workingSetBytes = toNumber(processInfo.WorkingSet64, 0);
  const workingSetMB = workingSetBytes / (1024 * 1024);
  const priorityClass = String(processInfo.PriorityClass ?? "Normal");

  return normalizeTask(
    {
      pid: processInfo.ProcessName ?? `Live${index + 1}`,
      arrivalTime: 0,
      burstEstimate: Math.max(1, cpuSeconds * 0.3 + 2),
      priority: PRIORITY_MAP[priorityClass] ?? 5,
      ioRatio: clamp(workingSetMB / 2048, 0.05, 1),
      queueLength: Math.min(40, index + 2),
      cpuLoad: clamp(cpuSeconds / 200, 0.1, 1),
    },
    index,
  );
};
