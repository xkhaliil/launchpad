import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The GitHub jobs (github-run.ts) with the server calls replaced: order,
 * queueing, stopping, and what a scan keeps.
 */

const calls = vi.hoisted(() => ({
  generateOne: vi.fn(),
  listReposToScan: vi.fn(),
  scanOne: vi.fn(),
  finishScan: vi.fn(),
  applyApproved: vi.fn(),
  notify: vi.fn(),
  state: {
    github: {
      proposals: {} as Record<string, { name: string; status: string }>,
    },
  },
}));

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
vi.mock("./notices", () => ({ notify: calls.notify }));
vi.mock("./store", () => ({ getAppState: () => calls.state }));
vi.mock("./github", () => ({
  generateOne: calls.generateOne,
  listReposToScan: calls.listReposToScan,
  scanOne: calls.scanOne,
  finishScan: calls.finishScan,
  applyApproved: calls.applyApproved,
}));

const run = await import("./github-run");

/** A promise the test settles by hand. */
function later<T>() {
  let settle!: (value: T) => void;
  const promise = new Promise<T>((resolve) => (settle = resolve));
  return { promise, settle };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  run.dismissJob();
});

describe("GitHub jobs", () => {
  it("writes suggestions one at a time and queues repos added meanwhile", async () => {
    const first = later<{ state: "done"; message: string }>();
    calls.generateOne
      .mockReturnValueOnce(first.promise)
      .mockResolvedValue({ state: "skipped", message: "Not enough code" });

    const job = run.suggestFor(["alpha", "beta"]);
    await tick();
    expect(run.getGithubJob()?.steps.map((step) => step.state)).toEqual([
      "working",
      "waiting",
    ]);

    // Asked for again while it runs: joins the queue, no duplicate.
    await run.suggestFor(["beta", "gamma"], "a class project");
    expect(run.getGithubJob()?.steps.map((step) => step.repo)).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);

    first.settle({ state: "done", message: "Ready" });
    await job;
    const done = run.getGithubJob()!;
    expect(run.isRunning(done)).toBe(false);
    expect(done.steps.map((step) => step.state)).toEqual([
      "done",
      "skipped",
      "skipped",
    ]);
    expect(calls.generateOne).toHaveBeenLastCalledWith(
      "gamma",
      "a class project",
    );
    expect(run.summary(done)).toBe("1 suggestion ready to review.");
  });

  it("stops after the repo in progress", async () => {
    const first = later<{ state: "done"; message: string }>();
    calls.generateOne.mockReturnValueOnce(first.promise);

    const job = run.suggestFor(["alpha", "beta", "gamma"]);
    await tick();
    run.stopJob();
    first.settle({ state: "done", message: "Ready" });
    await job;

    expect(calls.generateOne).toHaveBeenCalledTimes(1);
    expect(run.getGithubJob()?.steps.slice(1)).toMatchObject([
      { state: "skipped", message: "Stopped before this one" },
      { state: "skipped", message: "Stopped before this one" },
    ]);
  });

  it("keeps every listed repo when one could not be read", async () => {
    calls.listReposToScan.mockResolvedValue(["alpha", "beta"]);
    calls.scanOne.mockResolvedValueOnce(12).mockResolvedValueOnce(null);

    await run.checkRepos();

    expect(calls.finishScan).toHaveBeenCalledWith(["alpha", "beta"]);
    expect(run.getGithubJob()?.steps).toMatchObject([
      { repo: "alpha", state: "done", message: "12 files" },
      { repo: "beta", state: "failed", message: "Could not be read" },
    ]);
  });

  it("refuses a second job while one runs", async () => {
    const scan = later<string[] | null>();
    calls.listReposToScan.mockReturnValue(scan.promise);

    const job = run.checkRepos();
    await run.suggestFor(["alpha"]);
    expect(calls.notify).toHaveBeenCalledWith(
      "Wait until the check has finished.",
    );
    expect(calls.generateOne).not.toHaveBeenCalled();

    scan.settle(null);
    await job;
    expect(run.getGithubJob()).toBeNull();
  });

  it("reports each repo of a publish", async () => {
    calls.state.github.proposals = {
      alpha: { name: "alpha", status: "approved" },
      beta: { name: "beta", status: "approved" },
    };
    calls.applyApproved.mockResolvedValue({
      run: { repos: ["alpha", "beta"] },
      failures: [{ repo: "beta", message: "GitHub refused the write (403)" }],
    });

    await run.publishApproved();

    expect(calls.applyApproved).toHaveBeenCalledWith(false);
    expect(run.getGithubJob()?.steps).toMatchObject([
      { repo: "alpha", state: "done" },
      {
        repo: "beta",
        state: "failed",
        message: "GitHub refused the write (403)",
      },
    ]);
    expect(run.summary(run.getGithubJob()!)).toBe(
      "Published to 1 repository on GitHub.",
    );
  });
});
