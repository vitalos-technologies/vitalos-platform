import { describe, expect, it } from "vitest";
import { DAILY_JOBS, runDailyJobs } from "./daily-jobs";

describe("the daily jobs", () => {
  it("asks for the unsent emails, then the retention purge", async () => {
    const asked: string[] = [];
    await runDailyJobs(async (path) => {
      asked.push(path);
      return Response.json({ status: "ok" });
    });
    expect(asked).toEqual(["/api/internal/outbox/dispatch", "/api/internal/retention/purge"]);
  });

  it("runs the next job after one fails, and then says what failed", async () => {
    const asked: string[] = [];
    const run = runDailyJobs(async (path) => {
      asked.push(path);
      return path.endsWith("dispatch")
        ? Response.json({ error: "unavailable" }, { status: 503 })
        : Response.json({ status: "ok" });
    });
    await expect(run).rejects.toThrow(
      '/api/internal/outbox/dispatch answered 503: {"error":"unavailable"}',
    );
    expect(asked).toEqual(DAILY_JOBS);
  });

  it("names every job that could not be reached, without the error's own text", async () => {
    const run = runDailyJobs(async () => {
      throw new TypeError("a detail that stays out of the log");
    });
    await expect(run).rejects.toThrow(
      "/api/internal/outbox/dispatch failed: TypeError\n/api/internal/retention/purge failed: TypeError",
    );
  });
});
