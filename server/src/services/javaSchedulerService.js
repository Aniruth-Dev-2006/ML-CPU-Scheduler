import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "../config/env.js";

const javaSourcePath = path.resolve(process.cwd(), config.javaSourcePath);
const javaBinDir = path.resolve(process.cwd(), config.javaBinDir);
const compiledClassPath = path.join(javaBinDir, "SchedulerCLI.class");

const runCommand = (command, args, stdinData = "") =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(new Error(`${command} failed to start: ${error.message}`));
    });

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`${command} exited with code ${code}: ${stderr.trim()}`));
        return;
      }
      resolve(stdout.trim());
    });

    if (stdinData) {
      child.stdin.write(stdinData);
    }
    child.stdin.end();
  });

const ensureCompiled = async () => {
  await fs.mkdir(javaBinDir, { recursive: true });

  let compileRequired = false;
  try {
    const [sourceStats, classStats] = await Promise.all([
      fs.stat(javaSourcePath),
      fs.stat(compiledClassPath),
    ]);
    compileRequired = sourceStats.mtimeMs > classStats.mtimeMs;
  } catch {
    compileRequired = true;
  }

  if (compileRequired) {
    await runCommand("javac", ["-d", javaBinDir, javaSourcePath]);
  }
};

const buildInput = (tasks, quantum) => {
  const lines = [String(Math.max(1, Math.round(quantum))), String(tasks.length)];

  for (let index = 0; index < tasks.length; index += 1) {
    const task = tasks[index];
    const pid = String(task.pid ?? `P${index + 1}`).replace(/[\r\n,]/g, "_");
    const arrivalTime = Math.max(0, Math.round(Number(task.arrivalTime) || 0));
    const burst = Math.max(
      1,
      Math.round(Number(task.predictedBurst ?? task.burstEstimate ?? 1)),
    );
    const priority = Math.max(1, Math.round(Number(task.priority) || 5));
    lines.push(`${pid},${arrivalTime},${burst},${priority}`);
  }

  return `${lines.join("\n")}\n`;
};

export const runJavaScheduler = async (tasks, quantum) => {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    throw new Error("Cannot run scheduler without tasks.");
  }

  await ensureCompiled();
  const stdinData = buildInput(tasks, quantum);

  const output = await runCommand(
    "java",
    ["-cp", javaBinDir, "SchedulerCLI"],
    stdinData,
  );

  try {
    return JSON.parse(output);
  } catch (error) {
    throw new Error(`Invalid scheduler output: ${error.message}. Raw: ${output}`);
  }
};
