import { describe, expect, it } from "vitest";
import { greedySchedule, makespan, parseJobs, solveSchedule } from "./jobShop";

describe("job-shop", () => {
  it("parse: 'मशीन:समय' ke bahar galat line par error", () => {
    const r = parseJobs("2:5, 1:3\n0:4");
    expect(r.jobs).toHaveLength(1);
    expect(r.errors.length).toBe(1);
  });

  it("do kaam, do machine: sahi makespan 7 (machine 1 ka total 7)", () => {
    const jobs = [
      [{ machine: 1, time: 3 }, { machine: 2, time: 2 }],
      [{ machine: 2, time: 2 }, { machine: 1, time: 4 }],
    ];
    const r = solveSchedule(jobs)!;
    expect(r.makespan).toBe(7);
  });

  it("SA kabhi greedy se bura nahi, aur seed se wahi nateeja", () => {
    const jobs = [
      [{ machine: 1, time: 5 }, { machine: 2, time: 3 }, { machine: 3, time: 2 }],
      [{ machine: 2, time: 4 }, { machine: 3, time: 4 }, { machine: 1, time: 1 }],
      [{ machine: 3, time: 3 }, { machine: 1, time: 2 }, { machine: 2, time: 5 }],
    ];
    const g = makespan(greedySchedule(jobs), jobs);
    const a = solveSchedule(jobs, 7)!;
    const b = solveSchedule(jobs, 7)!;
    expect(a.makespan).toBeLessThanOrEqual(g);
    expect(a.makespan).toBe(b.makespan);
  });
});
