import { describe, it, expect } from "vitest";
import { parse } from "yaml";
import {
  FILE,
  LAST_STEP,
  STEPS,
  fileAt,
  outputAt,
} from "../src/data/arc-guide";

/**
 * The guide builds a values.yaml in front of the reader. It has to be a
 * values.yaml: valid YAML at every step, with the keys the chart actually
 * reads. And like the other guides, it only ever grows, and explains only
 * what is on screen.
 */

const text = (line: { text: string }) => line.text;
const yamlAt = (step: number) => fileAt(step).map(text).join("\n");

const every = (fn: (step: number) => void) =>
  STEPS.forEach(step => {
    try {
      fn(step.n);
    } catch (e) {
      throw new Error(`step ${step.n} (${step.title}): ${e}`, { cause: e });
    }
  });

describe("the file", () => {
  it("parses as YAML at every step", () => {
    every(step => {
      expect(() => parse(yamlAt(step))).not.toThrow();
    });
  });

  it("ends as the scale set the rest of the page describes", () => {
    const v = parse(yamlAt(LAST_STEP));
    expect(v.githubConfigUrl).toMatch(/^https:\/\/github\.com\//);
    expect(v.githubConfigSecret).toBe("arc-github-app");
    expect(v.minRunners).toBe(2);
    expect(v.maxRunners).toBe(10);
    expect(v.minRunners).toBeLessThanOrEqual(v.maxRunners);
    expect(v.containerMode.type).toBe("dind");
    expect(v.runnerGroup).toBe("arc");
    const runner = v.template.spec.containers[0];
    expect(runner.name).toBe("runner");
    expect(runner.command).toEqual(["/home/runner/run.sh"]);
  });

  it("uses only keys the gha-runner-scale-set chart reads", () => {
    const known = new Set([
      "githubConfigUrl",
      "githubConfigSecret",
      "minRunners",
      "maxRunners",
      "runnerGroup",
      "containerMode",
      "template",
    ]);
    for (const key of Object.keys(parse(yamlAt(LAST_STEP)))) {
      expect(known.has(key), key).toBe(true);
    }
  });

  it("only ever grows, never losing or reordering a line", () => {
    for (let step = 2; step <= LAST_STEP; step++) {
      const before = fileAt(step - 1).map(text);
      const after = fileAt(step).map(text);
      let at = 0;
      for (const line of before) {
        const found = after.indexOf(line, at);
        expect(found, `lost: ${JSON.stringify(line)}`).toBeGreaterThanOrEqual(
          at,
        );
        at = found + 1;
      }
    }
  });

  it("is empty until the credentials step, because the controller needs none", () => {
    expect(fileAt(2)).toEqual([]);
    expect(fileAt(3).length).toBeGreaterThan(0);
    for (const line of FILE) {
      expect(line.step).toBeGreaterThanOrEqual(3);
      expect(line.step).toBeLessThanOrEqual(LAST_STEP);
    }
  });
});

describe("the steps", () => {
  it("are numbered from one, without gaps", () => {
    expect(STEPS.map(s => s.n)).toEqual(
      Array.from({ length: LAST_STEP }, (_, i) => i + 1),
    );
  });

  it("each carry one idea and a transcript, and no closing line that repeats the lead", () => {
    every(n => {
      const step = STEPS[n - 1];
      expect(step.lead.length).toBeGreaterThan(80);
      expect(outputAt(n).length, "nothing printed").toBeGreaterThan(0);
      if (step.takeaway) expect(step.takeaway.length).toBeGreaterThan(25);
    });
  });

  it("explains only keywords that are on screen at that step", () => {
    every(n => {
      const step = STEPS[n - 1];
      const onScreen = [
        yamlAt(n),
        ...(step.shell ?? []).map(s => s.text),
        ...(step.insets ?? []).flatMap(i => i.code),
        ...outputAt(n).map(o => o.text),
      ].join("\n");
      for (const kw of step.keywords ?? []) {
        expect(onScreen, `missing: ${kw.word}`).toContain(kw.word);
      }
    });
  });

  it("agrees with the listener's arithmetic where it shows it", () => {
    /* step 7: two warm, three queued, ceiling ten */
    const seven = outputAt(7)
      .map(o => o.text)
      .join("\n");
    expect(seven).toContain("min(2 + 3, 10)");
    expect(seven).toMatch(/arc-runner-set\s+2\s+10\s+5/);
    /* step 11: the metrics say the same five */
    const eleven = outputAt(11)
      .map(o => o.text)
      .join("\n");
    expect(eleven).toMatch(/gha_desired_runners\{[^}]*\} 5/);
    expect(eleven).toMatch(/gha_assigned_jobs\{[^}]*\} 3/);
  });
});
