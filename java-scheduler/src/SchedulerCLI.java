import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Queue;

public final class SchedulerCLI {
  private static final double WAITING_WEIGHT = 1.0;
  private static final double TURNAROUND_WEIGHT = 1.0;
  private static final double CONTEXT_WEIGHT = 0.25;
  private static final double THROUGHPUT_WEIGHT = 1.5;

  private SchedulerCLI() {}

  private static final class Process {
    private final String pid;
    private final int arrival;
    private final int burst;
    private final int priority;
    private final int index;

    private int remaining;
    private int completion;

    private Process(String pid, int arrival, int burst, int priority, int index) {
      this.pid = pid;
      this.arrival = arrival;
      this.burst = burst;
      this.priority = priority;
      this.index = index;
      this.remaining = burst;
      this.completion = arrival;
    }

    private Process copy() {
      return new Process(pid, arrival, burst, priority, index);
    }
  }

  private static final class Segment {
    private final String pid;
    private int start;
    private int end;

    private Segment(String pid, int start, int end) {
      this.pid = pid;
      this.start = start;
      this.end = end;
    }
  }

  private static final class AlgorithmResult {
    private final String algorithm;
    private final double avgWaitingTime;
    private final double avgTurnaroundTime;
    private final double throughput;
    private final int contextSwitches;
    private final double score;
    private final List<Segment> gantt;

    private AlgorithmResult(
        String algorithm,
        double avgWaitingTime,
        double avgTurnaroundTime,
        double throughput,
        int contextSwitches,
        double score,
        List<Segment> gantt) {
      this.algorithm = algorithm;
      this.avgWaitingTime = avgWaitingTime;
      this.avgTurnaroundTime = avgTurnaroundTime;
      this.throughput = throughput;
      this.contextSwitches = contextSwitches;
      this.score = score;
      this.gantt = gantt;
    }
  }

  public static void main(String[] args) {
    try {
      BufferedReader reader =
          new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));

      String quantumLine = reader.readLine();
      if (quantumLine == null || quantumLine.trim().isEmpty()) {
        throw new IllegalArgumentException("Missing round-robin quantum input.");
      }
      int quantum = Math.max(1, Integer.parseInt(quantumLine.trim()));

      String countLine = reader.readLine();
      if (countLine == null || countLine.trim().isEmpty()) {
        throw new IllegalArgumentException("Missing process count input.");
      }
      int processCount = Math.max(0, Integer.parseInt(countLine.trim()));

      List<Process> processes = new ArrayList<>();
      for (int i = 0; i < processCount; i += 1) {
        String line = reader.readLine();
        if (line == null) {
          throw new IllegalArgumentException("Incomplete process input at row " + (i + 1));
        }

        String[] parts = line.split(",", -1);
        if (parts.length < 4) {
          throw new IllegalArgumentException("Invalid process row: " + line);
        }

        String pid = parts[0].trim();
        if (pid.isEmpty()) {
          pid = "P" + (i + 1);
        }

        int arrival = Math.max(0, parseInt(parts[1].trim(), 0));
        int burst = Math.max(1, parseInt(parts[2].trim(), 1));
        int priority = Math.max(1, parseInt(parts[3].trim(), 5));

        processes.add(new Process(pid, arrival, burst, priority, i));
      }

      if (processes.isEmpty()) {
        throw new IllegalArgumentException("No processes provided.");
      }

      Map<String, AlgorithmResult> results = new LinkedHashMap<>();
      results.put("FCFS", runFcfs(processes));
      results.put("SJF", runSjf(processes));
      results.put("SRTF", runSrtf(processes));
      results.put("RR", runRoundRobin(processes, quantum));
      results.put("PRIORITY", runPriority(processes));

      AlgorithmResult best = pickBest(results.values().stream().toList());
      System.out.println(toJson(best.algorithm, results));
    } catch (Exception error) {
      System.err.println("SchedulerCLI error: " + error.getMessage());
      System.exit(1);
    }
  }

  private static int parseInt(String value, int fallback) {
    try {
      return Integer.parseInt(value);
    } catch (NumberFormatException error) {
      return fallback;
    }
  }

  private static List<Process> copyProcesses(List<Process> processes) {
    List<Process> copy = new ArrayList<>(processes.size());
    for (Process process : processes) {
      copy.add(process.copy());
    }
    return copy;
  }

  private static int firstArrival(List<Process> processes) {
    int minArrival = Integer.MAX_VALUE;
    for (Process process : processes) {
      if (process.arrival < minArrival) {
        minArrival = process.arrival;
      }
    }
    return minArrival == Integer.MAX_VALUE ? 0 : minArrival;
  }

  private static void appendSegment(List<Segment> gantt, String pid, int start, int end) {
    if (end <= start) {
      return;
    }

    if (!gantt.isEmpty()) {
      Segment previous = gantt.get(gantt.size() - 1);
      if (previous.pid.equals(pid) && previous.end == start) {
        previous.end = end;
        return;
      }
    }

    gantt.add(new Segment(pid, start, end));
  }

  private static AlgorithmResult finalizeResult(
      String algorithm,
      List<Process> processes,
      List<Segment> gantt,
      int contextSwitches,
      int firstArrival) {
    double waitingSum = 0;
    double turnaroundSum = 0;
    int finishTime = firstArrival;

    for (Process process : processes) {
      int turnaround = process.completion - process.arrival;
      int waiting = turnaround - process.burst;
      waitingSum += waiting;
      turnaroundSum += turnaround;
      if (process.completion > finishTime) {
        finishTime = process.completion;
      }
    }

    int processCount = processes.size();
    double avgWaitingTime = waitingSum / processCount;
    double avgTurnaroundTime = turnaroundSum / processCount;

    double activeWindow = Math.max(1.0, finishTime - firstArrival);
    double throughput = processCount / activeWindow;

    double score =
        WAITING_WEIGHT * avgWaitingTime
            + TURNAROUND_WEIGHT * avgTurnaroundTime
            + CONTEXT_WEIGHT * contextSwitches
            - THROUGHPUT_WEIGHT * throughput;

    return new AlgorithmResult(
        algorithm,
        avgWaitingTime,
        avgTurnaroundTime,
        throughput,
        contextSwitches,
        score,
        gantt);
  }

  private static AlgorithmResult runFcfs(List<Process> baseProcesses) {
    List<Process> processes = copyProcesses(baseProcesses);
    processes.sort(Comparator.comparingInt((Process p) -> p.arrival).thenComparingInt(p -> p.index));

    int currentTime = firstArrival(processes);
    int contextSwitches = 0;
    String previousPid = null;
    List<Segment> gantt = new ArrayList<>();

    for (Process process : processes) {
      if (currentTime < process.arrival) {
        currentTime = process.arrival;
        previousPid = null;
      }

      if (previousPid != null && !previousPid.equals(process.pid)) {
        contextSwitches += 1;
      }

      int start = currentTime;
      int end = currentTime + process.remaining;
      appendSegment(gantt, process.pid, start, end);
      currentTime = end;
      process.remaining = 0;
      process.completion = end;
      previousPid = process.pid;
    }

    return finalizeResult("FCFS", processes, gantt, contextSwitches, firstArrival(baseProcesses));
  }

  private static AlgorithmResult runSjf(List<Process> baseProcesses) {
    List<Process> processes = copyProcesses(baseProcesses);
    processes.sort(Comparator.comparingInt((Process p) -> p.arrival).thenComparingInt(p -> p.index));

    List<Process> ready = new ArrayList<>();
    List<Segment> gantt = new ArrayList<>();
    int completed = 0;
    int pointer = 0;
    int currentTime = firstArrival(processes);
    int contextSwitches = 0;
    String previousPid = null;

    while (completed < processes.size()) {
      while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
        ready.add(processes.get(pointer));
        pointer += 1;
      }

      if (ready.isEmpty()) {
        if (pointer < processes.size()) {
          currentTime = Math.max(currentTime, processes.get(pointer).arrival);
          previousPid = null;
          continue;
        }
        break;
      }

      ready.sort(
          Comparator.comparingInt((Process p) -> p.burst)
              .thenComparingInt(p -> p.arrival)
              .thenComparingInt(p -> p.index));

      Process current = ready.remove(0);

      if (previousPid != null && !previousPid.equals(current.pid)) {
        contextSwitches += 1;
      }

      int start = currentTime;
      int end = currentTime + current.remaining;
      appendSegment(gantt, current.pid, start, end);
      currentTime = end;
      current.remaining = 0;
      current.completion = end;
      completed += 1;
      previousPid = current.pid;
    }

    return finalizeResult("SJF", processes, gantt, contextSwitches, firstArrival(baseProcesses));
  }

  private static AlgorithmResult runPriority(List<Process> baseProcesses) {
    List<Process> processes = copyProcesses(baseProcesses);
    processes.sort(Comparator.comparingInt((Process p) -> p.arrival).thenComparingInt(p -> p.index));

    List<Process> ready = new ArrayList<>();
    List<Segment> gantt = new ArrayList<>();
    int completed = 0;
    int pointer = 0;
    int currentTime = firstArrival(processes);
    int contextSwitches = 0;
    String previousPid = null;

    while (completed < processes.size()) {
      while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
        ready.add(processes.get(pointer));
        pointer += 1;
      }

      if (ready.isEmpty()) {
        if (pointer < processes.size()) {
          currentTime = Math.max(currentTime, processes.get(pointer).arrival);
          previousPid = null;
          continue;
        }
        break;
      }

      ready.sort(
          Comparator.comparingInt((Process p) -> p.priority)
              .thenComparingInt(p -> p.arrival)
              .thenComparingInt(p -> p.index));

      Process current = ready.remove(0);

      if (previousPid != null && !previousPid.equals(current.pid)) {
        contextSwitches += 1;
      }

      int start = currentTime;
      int end = currentTime + current.remaining;
      appendSegment(gantt, current.pid, start, end);
      currentTime = end;
      current.remaining = 0;
      current.completion = end;
      completed += 1;
      previousPid = current.pid;
    }

    return finalizeResult(
        "PRIORITY", processes, gantt, contextSwitches, firstArrival(baseProcesses));
  }

  private static AlgorithmResult runSrtf(List<Process> baseProcesses) {
    List<Process> processes = copyProcesses(baseProcesses);
    processes.sort(Comparator.comparingInt((Process p) -> p.arrival).thenComparingInt(p -> p.index));

    List<Process> ready = new ArrayList<>();
    List<Segment> gantt = new ArrayList<>();
    int completed = 0;
    int pointer = 0;
    int currentTime = firstArrival(processes);
    int contextSwitches = 0;
    String previousPid = null;

    while (completed < processes.size()) {
      while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
        ready.add(processes.get(pointer));
        pointer += 1;
      }

      if (ready.isEmpty()) {
        if (pointer < processes.size()) {
          currentTime = Math.max(currentTime, processes.get(pointer).arrival);
          previousPid = null;
          continue;
        }
        break;
      }

      ready.sort(
          Comparator.comparingInt((Process p) -> p.remaining)
              .thenComparingInt(p -> p.arrival)
              .thenComparingInt(p -> p.priority)
              .thenComparingInt(p -> p.index));

      Process current = ready.get(0);

      if (previousPid != null && !previousPid.equals(current.pid)) {
        contextSwitches += 1;
      }

      appendSegment(gantt, current.pid, currentTime, currentTime + 1);
      currentTime += 1;
      current.remaining -= 1;
      previousPid = current.pid;

      if (current.remaining == 0) {
        current.completion = currentTime;
        ready.remove(0);
        completed += 1;
      }
    }

    return finalizeResult("SRTF", processes, gantt, contextSwitches, firstArrival(baseProcesses));
  }

  private static AlgorithmResult runRoundRobin(List<Process> baseProcesses, int quantum) {
    List<Process> processes = copyProcesses(baseProcesses);
    processes.sort(Comparator.comparingInt((Process p) -> p.arrival).thenComparingInt(p -> p.index));

    Queue<Process> readyQueue = new ArrayDeque<>();
    List<Segment> gantt = new ArrayList<>();
    int completed = 0;
    int pointer = 0;
    int currentTime = firstArrival(processes);
    int contextSwitches = 0;
    String previousPid = null;

    while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
      readyQueue.offer(processes.get(pointer));
      pointer += 1;
    }

    while (completed < processes.size()) {
      if (readyQueue.isEmpty()) {
        if (pointer < processes.size()) {
          currentTime = Math.max(currentTime, processes.get(pointer).arrival);
          previousPid = null;
          while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
            readyQueue.offer(processes.get(pointer));
            pointer += 1;
          }
          continue;
        }
        break;
      }

      Process current = readyQueue.poll();
      if (current == null) {
        continue;
      }

      if (previousPid != null && !previousPid.equals(current.pid)) {
        contextSwitches += 1;
      }

      int slice = Math.min(quantum, current.remaining);
      for (int step = 0; step < slice; step += 1) {
        appendSegment(gantt, current.pid, currentTime, currentTime + 1);
        currentTime += 1;
        current.remaining -= 1;

        while (pointer < processes.size() && processes.get(pointer).arrival <= currentTime) {
          readyQueue.offer(processes.get(pointer));
          pointer += 1;
        }

        if (current.remaining == 0) {
          break;
        }
      }

      previousPid = current.pid;

      if (current.remaining == 0) {
        current.completion = currentTime;
        completed += 1;
      } else {
        readyQueue.offer(current);
      }
    }

    return finalizeResult("RR", processes, gantt, contextSwitches, firstArrival(baseProcesses));
  }

  private static AlgorithmResult pickBest(List<AlgorithmResult> results) {
    AlgorithmResult best = null;
    for (AlgorithmResult result : results) {
      if (best == null) {
        best = result;
        continue;
      }

      double difference = result.score - best.score;
      if (difference < -0.000001
          || (Math.abs(difference) <= 0.000001
              && result.algorithm.compareTo(best.algorithm) < 0)) {
        best = result;
      }
    }

    if (best == null) {
      throw new IllegalStateException("No algorithm results computed.");
    }
    return best;
  }

  private static String toJson(String bestAlgorithm, Map<String, AlgorithmResult> results) {
    StringBuilder json = new StringBuilder();
    json.append("{\"bestAlgorithm\":\"")
        .append(escapeJson(bestAlgorithm))
        .append("\",\"algorithms\":{");

    boolean firstAlgorithm = true;
    for (Map.Entry<String, AlgorithmResult> entry : results.entrySet()) {
      if (!firstAlgorithm) {
        json.append(",");
      }
      firstAlgorithm = false;

      AlgorithmResult result = entry.getValue();
      json.append("\"")
          .append(escapeJson(entry.getKey()))
          .append("\":{")
          .append("\"avgWaitingTime\":")
          .append(formatDouble(result.avgWaitingTime))
          .append(",\"avgTurnaroundTime\":")
          .append(formatDouble(result.avgTurnaroundTime))
          .append(",\"throughput\":")
          .append(formatDouble(result.throughput))
          .append(",\"contextSwitches\":")
          .append(result.contextSwitches)
          .append(",\"score\":")
          .append(formatDouble(result.score))
          .append(",\"gantt\":[");

      boolean firstSegment = true;
      for (Segment segment : result.gantt) {
        if (!firstSegment) {
          json.append(",");
        }
        firstSegment = false;

        json.append("{\"pid\":\"")
            .append(escapeJson(segment.pid))
            .append("\",\"start\":")
            .append(segment.start)
            .append(",\"end\":")
            .append(segment.end)
            .append("}");
      }

      json.append("]}");
    }

    json.append("}}");
    return json.toString();
  }

  private static String formatDouble(double value) {
    return String.format(Locale.US, "%.4f", value);
  }

  private static String escapeJson(String value) {
    StringBuilder escaped = new StringBuilder();
    for (int i = 0; i < value.length(); i += 1) {
      char ch = value.charAt(i);
      switch (ch) {
        case '"':
          escaped.append("\\\"");
          break;
        case '\\':
          escaped.append("\\\\");
          break;
        case '\b':
          escaped.append("\\b");
          break;
        case '\f':
          escaped.append("\\f");
          break;
        case '\n':
          escaped.append("\\n");
          break;
        case '\r':
          escaped.append("\\r");
          break;
        case '\t':
          escaped.append("\\t");
          break;
        default:
          if (ch < 0x20) {
            escaped.append(String.format(Locale.US, "\\u%04x", (int) ch));
          } else {
            escaped.append(ch);
          }
          break;
      }
    }
    return escaped.toString();
  }
}
