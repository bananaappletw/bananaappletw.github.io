import { describe, it, expect } from "vitest";
import {
  ALL_OPTIONS,
  BY_ID,
  HOPS,
  JOBS,
  MAXES,
  MINS,
  NODES,
  NODE_H,
  NODE_W,
  VIEW_H,
  VIEW_W,
  ZONES,
  runBench,
} from "../src/data/arc-flow";

/**
 * The diagram is the page's claim about how ARC works, and the bench is
 * its claim about what the two numbers trade. Both are easy to get subtly
 * wrong in a way no reader could catch: an arrow pointing the wrong way,
 * a box outside its namespace, a simulation that quietly lets a sixth pod
 * exist under a ceiling of five. These hold them still.
 */

const inside = (
  n: { x: number; y: number },
  z: { x: number; y: number; w: number; h: number },
) =>
  n.x >= z.x &&
  n.y >= z.y &&
  n.x + NODE_W <= z.x + z.w &&
  n.y + NODE_H <= z.y + z.h;

describe("the diagram", () => {
  it("numbers its hops from one to eleven, as GitHub's list does", () => {
    expect(HOPS.map(h => h.n)).toEqual(
      Array.from({ length: 11 }, (_, i) => i + 1),
    );
  });

  it("draws every hop between boxes that exist", () => {
    for (const hop of HOPS) {
      expect(hop.edges.length, `hop ${hop.n} draws nothing`).toBeGreaterThan(0);
      for (const edge of hop.edges) {
        expect(BY_ID[edge.from], `${hop.n}: ${edge.from}`).toBeDefined();
        expect(BY_ID[edge.to], `${hop.n}: ${edge.to}`).toBeDefined();
        expect(edge.from).not.toBe(edge.to);
      }
    }
  });

  it("uses every box, so nothing on the picture is decoration", () => {
    const used = new Set(
      HOPS.flatMap(h => h.edges.flatMap(e => [e.from, e.to])),
    );
    for (const node of NODES) expect(used.has(node.id), node.id).toBe(true);
  });

  it("puts each box inside the place it lives, and inside the picture", () => {
    for (const node of NODES) {
      const zone = ZONES.find(z => z.id === node.zone)!;
      expect(inside(node, zone), `${node.id} outside ${zone.id}`).toBe(true);
      expect(node.x + NODE_W).toBeLessThanOrEqual(VIEW_W);
      expect(node.y + NODE_H).toBeLessThanOrEqual(VIEW_H);
    }
  });

  it("keeps the facts that are easy to draw backwards", () => {
    const hop = (n: number) => HOPS[n - 1].edges;
    /* the listener opens the poll; GitHub never calls into the cluster */
    expect(hop(3)).toContainEqual(
      expect.objectContaining({ from: "lis", to: "svc", poll: true }),
    );
    expect(hop(8)).toContainEqual(
      expect.objectContaining({ from: "pod", to: "svc", poll: true }),
    );
    /* the listener patches the set; it never touches a pod */
    expect(hop(6)).toEqual([
      expect.objectContaining({ from: "lis", to: "ers" }),
    ]);
    expect(
      HOPS.flatMap(h => h.edges).some(e => e.from === "lis" && e.to === "pod"),
    ).toBe(false);
    /* the JIT config comes from GitHub, asked for by the controller */
    expect(hop(7)).toContainEqual(
      expect.objectContaining({ from: "ctrl", to: "api" }),
    );
  });

  it("only polls outward, from inside the cluster to GitHub", () => {
    for (const edge of HOPS.flatMap(h => h.edges).filter(e => e.poll)) {
      expect(BY_ID[edge.from].zone).not.toBe("github");
      expect(BY_ID[edge.to].zone).toBe("github");
    }
  });
});

describe("the bench", () => {
  const all = ALL_OPTIONS.map(opt => ({ opt, b: runBench(opt) }));

  it("tries every valid pair, and no minRunners above maxRunners", () => {
    expect(ALL_OPTIONS.length).toBe(MINS.length * MAXES.length * 2);
    for (const { opt } of all) {
      expect(opt.minRunners).toBeLessThanOrEqual(opt.maxRunners);
    }
  });

  it("finishes every job, after it was queued", () => {
    for (const { opt, b } of all) {
      expect(b.jobs.length).toBe(JOBS.length);
      for (const job of b.jobs) {
        expect(job.end, `${JSON.stringify(opt)} ${job.name}`).toBeGreaterThan(
          job.start,
        );
        expect(job.start).toBeGreaterThan(job.queued);
      }
    }
  });

  it("never has more pods alive than maxRunners", () => {
    for (const { opt, b } of all) {
      expect(b.peak).toBeLessThanOrEqual(opt.maxRunners);
      for (const at of b.pods.flatMap(p => [p.created, p.ready])) {
        const alive = b.pods.filter(p => p.created <= at && p.gone > at).length;
        expect(alive, JSON.stringify(opt)).toBeLessThanOrEqual(opt.maxRunners);
      }
    }
  });

  it("gives every pod at most one job, which is what ephemeral means", () => {
    for (const { b } of all) {
      const jobs = b.pods.flatMap(p => (p.job ? [p.job] : []));
      expect(new Set(jobs).size).toBe(jobs.length);
      expect(jobs.length).toBe(JOBS.length);
    }
  });

  it("starts the deploy only after everything it needs", () => {
    for (const { b } of all) {
      const byName = Object.fromEntries(b.jobs.map(j => [j.name, j]));
      const deploy = JOBS.find(j => j.needs)!;
      for (const need of deploy.needs!) {
        expect(byName[deploy.name].queued).toBeGreaterThanOrEqual(
          byName[need].end,
        );
      }
    }
  });

  it("makes no job wait less than a boot when nothing is warm", () => {
    for (const { opt, b } of all.filter(x => x.opt.minRunners === 0)) {
      for (const job of b.jobs) {
        expect(job.start - job.queued).toBeGreaterThanOrEqual(opt.boot);
      }
    }
  });

  it("buys shorter waits with idle pods, as minRunners promises", () => {
    for (const max of MAXES) {
      const cold = runBench({ minRunners: 0, maxRunners: max, boot: 12 });
      const warm = runBench({ minRunners: 3, maxRunners: max, boot: 12 });
      expect(warm.meanWait, `max ${max}`).toBeLessThan(cold.meanWait);
    }
    const cold = runBench({ minRunners: 0, maxRunners: 12, boot: 12 });
    const warm = runBench({ minRunners: 3, maxRunners: 12, boot: 12 });
    expect(warm.idlePodS).toBeGreaterThan(cold.idlePodS);
  });

  it("never gets slower with a higher ceiling", () => {
    for (const min of MINS) {
      for (const boot of [12, 50]) {
        const ends = MAXES.filter(m => m >= min).map(
          max => runBench({ minRunners: min, maxRunners: max, boot }).end,
        );
        for (let i = 1; i < ends.length; i++) {
          expect(ends[i]).toBeLessThanOrEqual(ends[i - 1]);
        }
      }
    }
  });
});
