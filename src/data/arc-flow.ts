/**
 * /arc — how Actions Runner Controller turns a queued job into a pod.
 *
 * The Terraform page is a graph walked once; the Ansible page is a grid of
 * tasks against hosts. ARC is neither. It is a CONVERSATION: four parties
 * (GitHub, the controller, the listener, the runner pod) passing a job
 * between them in eleven hops, two of which are long polls that sit open
 * for hours. So the centrepiece here is a diagram with the hops numbered,
 * and a stepper that lights one hop at a time.
 *
 * The eleven hops are GitHub's own list, from the "How Actions Runner
 * Controller works" section of the ARC concept page, in its order. The
 * scaling arithmetic is the listener's own: `min(minRunners + assigned,
 * maxRunners)`, from cmd/ghalistener/scaler. Durations in the bench are
 * plausible, not measured, and the page says so.
 */

/* ── the diagram ───────────────────────────────────────────────────────── */

export type NodeId =
  | "api"
  | "svc"
  | "wf"
  | "ctrl"
  | "lis"
  | "ars"
  | "ers"
  | "pod";

export type Node = {
  id: NodeId;
  name: string;
  /** one line under the name, in a reader's terms */
  sub: string;
  /** what it is, shown when the box is hovered or tapped */
  about: string;
  /** where it lives, which is half of understanding it */
  zone: "github" | "arc-systems" | "api-server" | "arc-runners";
  x: number;
  y: number;
};

export const NODE_W = 300;
export const NODE_H = 58;

export const NODES: Node[] = [
  {
    id: "api",
    name: "Actions admin API",
    sub: "runner groups, scale sets, JIT configs",
    about:
      "The Actions service's admin endpoints, under `/_apis/runtime`. ARC gets their URL and a token from api.github.com: the GitHub App's installation token, then a registration token, then `POST /actions/runner-registration`. The controller uses them to find the runner group, create the scale set, get JIT configs and remove runners.",
    zone: "github",
    x: 40,
    y: 96,
  },
  {
    id: "svc",
    name: "Actions service",
    sub: "queues jobs, answers long polls",
    about:
      "The part of GitHub that queues workflow jobs and hands them out. The listener holds a long poll on the scale set's message queue here, and each runner holds its own to receive its job.",
    zone: "github",
    x: 40,
    y: 500,
  },
  {
    id: "wf",
    name: "workflow run",
    sub: "runs-on: arc-runner-set",
    about:
      "A workflow run whose job says `runs-on: arc-runner-set`. GitHub, not ARC, matches that name to the scale set.",
    zone: "github",
    x: 40,
    y: 300,
  },
  {
    id: "ctrl",
    name: "controller-manager",
    sub: "reconciles the four resources",
    about:
      "The ARC controller: one Deployment per cluster, in `arc-systems`. It watches the four custom resources and creates what they describe: the scale set on GitHub, the listener, the runners and their pods.",
    zone: "arc-systems",
    x: 450,
    y: 96,
  },
  {
    id: "lis",
    name: "listener pod",
    sub: "one per scale set, decides how many",
    about:
      "One pod per scale set, in the controller's namespace. It keeps a long poll open to GitHub and is the only part of ARC that decides how many runners there should be.",
    zone: "arc-systems",
    x: 450,
    y: 300,
  },
  {
    id: "ars",
    name: "AutoscalingRunnerSet",
    sub: "what helm install wrote",
    about:
      "The scale set as configured in values.yaml: GitHub URL, credentials Secret, min and max runners, pod template. The only resource you create; `helm install` writes it.",
    zone: "api-server",
    x: 860,
    y: 96,
  },
  {
    id: "ers",
    name: "EphemeralRunnerSet",
    sub: "replicas: the number wanted now",
    about:
      "A replica count and a runner template, like a ReplicaSet. The listener sets the count; this set creates or deletes EphemeralRunners to match.",
    zone: "api-server",
    x: 860,
    y: 300,
  },
  {
    id: "pod",
    name: "runner pods",
    sub: "one EphemeralRunner each, one job each",
    about:
      "One pod per EphemeralRunner, built from your template and running `/home/runner/run.sh`. It registers with a one-time JIT config, runs one job and is deleted.",
    zone: "arc-runners",
    x: 860,
    y: 500,
  },
];

export const BY_ID = Object.fromEntries(NODES.map(n => [n.id, n])) as Record<
  NodeId,
  Node
>;

export const ZONES: {
  id: Node["zone"];
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}[] = [
  { id: "github", name: "GitHub", x: 20, y: 40, w: 340, h: 560 },
  {
    id: "arc-systems",
    name: "namespace arc-systems",
    x: 430,
    y: 40,
    w: 340,
    h: 360,
  },
  {
    id: "api-server",
    name: "Kubernetes API objects",
    x: 840,
    y: 40,
    w: 340,
    h: 360,
  },
  {
    id: "arc-runners",
    name: "namespace arc-runners",
    x: 840,
    y: 444,
    w: 340,
    h: 156,
  },
];

export const VIEW_W = 1200;
export const VIEW_H = 620;

export type Edge = {
  from: NodeId;
  to: NodeId;
  /** a few words, drawn nowhere: the stepper's caption carries the sentence */
  label: string;
  /** perpendicular offset, so two hops between the same pair stay apart */
  shift?: number;
  /** a long poll: a connection held open, drawn dashed */
  poll?: boolean;
};

export type Hop = {
  n: number;
  title: string;
  /** what happens, in the page's words; GitHub's list says it in theirs */
  what: string;
  edges: Edge[];
  /** what you would see if you looked, while this hop is happening */
  see?: string[];
  /** the calls this hop makes, as ARC's own client makes them */
  api?: string[];
};

export const HOPS: Hop[] = [
  {
    n: 1,
    title: "The controller reads the set",
    what: "`helm install` creates an AutoscalingRunnerSet. The controller sees it and asks GitHub which runner group it belongs to.",
    api: [
      "POST api.github.com/app/installations/{id}/access_tokens",
      "POST api.github.com/orgs/{org}/actions/runners/registration-token",
      "POST api.github.com/actions/runner-registration",
      "GET /_apis/runtime/runnergroups/?groupName=…",
    ],
    edges: [
      { from: "ctrl", to: "ars", label: "watch" },
      { from: "ctrl", to: "api", label: "runner group ID" },
    ],
    see: [
      "$ kubectl get autoscalingrunnerset -n arc-runners",
      "NAME             MINIMUM RUNNERS   MAXIMUM RUNNERS   CURRENT RUNNERS",
      "arc-runner-set   2                 10                0",
    ],
  },
  {
    n: 2,
    title: "The controller creates a listener",
    what: "The controller gets or creates a runner scale set of that name on GitHub, then creates an AutoscalingListener and its pod in the controller's namespace.",
    api: [
      "GET /_apis/runtime/runnerscalesets?runnerGroupId=…&name=…",
      "POST /_apis/runtime/runnerscalesets (if none exists)",
      "Kubernetes: create the AutoscalingListener and its pod",
    ],
    edges: [
      {
        from: "ctrl",
        to: "api",
        label: "fetch or create scale set",
        shift: 16,
      },
      { from: "ctrl", to: "lis", label: "create listener" },
    ],
    see: [
      "$ kubectl get pods -n arc-systems",
      "arc-gha-rs-controller-594cdc976f-m7cjs   1/1   Running",
      "arc-runner-set-754b578d-listener         1/1   Running",
    ],
  },
  {
    n: 3,
    title: "The listener waits",
    what: "The listener opens an HTTPS long poll to the Actions service, which holds the request until there is work. An idle scale set costs one small pod.",
    api: [
      "POST /_apis/runtime/runnerscalesets/{id}/sessions",
      "GET {messageQueueUrl}?lastMessageId=… (held open)",
    ],
    edges: [{ from: "lis", to: "svc", label: "long poll", poll: true }],
  },
  {
    n: 4,
    title: "A workflow starts",
    what: "The Actions service matches the job's `runs-on: arc-runner-set` to this scale set. No runner exists yet, so the job is assigned to the scale set and waits.",
    api: ["No call from ARC: GitHub matches runs-on itself"],
    edges: [{ from: "wf", to: "svc", label: "job queued" }],
    see: ["Waiting for a runner to pick up this job..."],
  },
  {
    n: 5,
    title: "Job Available",
    what: "The long poll returns a `Job Available` message. If the listener can scale up, it acknowledges the message.",
    api: [
      "GET {messageQueueUrl} returns Job Available",
      "POST /_apis/runtime/runnerscalesets/{id}/acquirejobs",
      "DELETE {messageQueueUrl}/{messageId}",
    ],
    edges: [
      { from: "svc", to: "lis", label: "Job Available", shift: 14 },
      { from: "lis", to: "svc", label: "acknowledge", shift: -14 },
    ],
  },
  {
    n: 6,
    title: "The listener sets the replica count",
    what: "The listener does not make pods. It computes `min(minRunners + assigned jobs, maxRunners)` and writes it to the EphemeralRunnerSet's replicas, with a ServiceAccount allowed to change only that.",
    api: ["Kubernetes: PATCH ephemeralrunnersets/{name}, spec.replicas"],
    edges: [{ from: "lis", to: "ers", label: "patch replicas" }],
    see: [
      "$ kubectl get ephemeralrunnerset -n arc-runners",
      "NAME                   DESIREDREPLICAS   CURRENTREPLICAS",
      "arc-runner-set-rmrgw   3                 2",
    ],
  },
  {
    n: 7,
    title: "A runner gets a one-time key",
    what: "The EphemeralRunnerSet creates EphemeralRunners to match. For each, the controller gets a just-in-time (JIT) config from GitHub, a registration that works once, and creates the pod. A failed pod is retried up to five times.",
    api: [
      "Kubernetes: create an EphemeralRunner",
      "POST /_apis/runtime/runnerscalesets/{id}/generatejitconfig",
      "Kubernetes: create a Secret with the JIT config, then the pod",
    ],
    edges: [
      { from: "ers", to: "pod", label: "create runner" },
      { from: "ctrl", to: "api", label: "JIT config", shift: -16 },
    ],
    see: [
      "$ kubectl get pods -n arc-runners -w",
      "arc-runner-set-rmrgw-runner-p9p5n   0/1   Pending             0s",
      "arc-runner-set-rmrgw-runner-p9p5n   0/1   ContainerCreating   1s",
      "arc-runner-set-rmrgw-runner-p9p5n   1/1   Running             9s",
    ],
  },
  {
    n: 8,
    title: "The runner registers",
    what: "`/home/runner/run.sh` starts the runner. It registers with the JIT config and opens its own long poll for work.",
    api: ["No call from ARC: the runner application registers itself"],
    edges: [
      {
        from: "pod",
        to: "svc",
        label: "register, long poll",
        poll: true,
        shift: -20,
      },
    ],
  },
  {
    n: 9,
    title: "The job is assigned",
    what: "The service sends the job: its steps, the secrets it may read, and its token.",
    api: ["No call from ARC: the runner's own long poll receives the job"],
    edges: [{ from: "svc", to: "pod", label: "job details" }],
  },
  {
    n: 10,
    title: "The job runs",
    what: "The runner runs the steps and streams logs and status back. Everything the job writes stays in this pod.",
    api: ["No call from ARC: the runner streams logs to the Actions service"],
    edges: [{ from: "pod", to: "svc", label: "logs, status", shift: 20 }],
    see: [
      "Job is about to start running on the runner: arc-runner-set-rmrgw-runner-p9p5n",
    ],
  },
  {
    n: 11,
    title: "The pod is deleted",
    what: "When the job ends, the controller asks the service whether the runner may be deleted, then deletes it. One pod per job, so the next job starts clean.",
    api: [
      "DELETE /_apis/distributedtask/pools/0/agents/{runnerId} (refused while a job runs)",
      "Kubernetes: delete the EphemeralRunner and its pod",
    ],
    edges: [
      { from: "ctrl", to: "api", label: "may it go?", shift: 32 },
      { from: "ers", to: "pod", label: "delete runner", shift: 18 },
    ],
    see: [
      "arc-runner-set-rmrgw-runner-p9p5n   0/1   Completed           2m14s",
      "arc-runner-set-rmrgw-runner-p9p5n   0/1   Terminating         2m15s",
    ],
  },
];

/* ── the bench: one push, scaled ───────────────────────────────────────── */

export type Job = {
  name: string;
  /** seconds after the first push at which the job is queued */
  at: number;
  /** seconds the job itself runs, once it has a runner */
  run: number;
  /** jobs that must finish first, which is `needs:` */
  needs?: string[];
};

/**
 * Two pushes to one repository. The first fans out a six-way test matrix
 * beside a lint and a build, and ends in a deploy that `needs:` both;
 * the second, two minutes later, is a smaller lint-and-test. Every job
 * names `runs-on: arc-runner-set`.
 */
export const JOBS: Job[] = [
  { name: "lint", at: 0, run: 35 },
  { name: "build", at: 0, run: 110 },
  ...[70, 85, 64, 92, 78, 71].map((run, i) => ({
    name: `test (${i + 1})`,
    at: 0,
    run,
  })),
  {
    name: "deploy",
    at: 0,
    run: 28,
    needs: ["build", ...[1, 2, 3, 4, 5, 6].map(i => `test (${i})`)],
  },
  { name: "lint ²", at: 120, run: 35 },
  ...[66, 80, 72].map((run, i) => ({
    name: `test (${i + 1}) ²`,
    at: 120,
    run,
  })),
];

export type BenchOptions = {
  minRunners: number;
  maxRunners: number;
  /** seconds from a pod being created to its runner taking a job */
  boot: number;
};

export const MINS = [0, 1, 3];
export const MAXES = [3, 6, 12];
export const BOOTS = [
  {
    s: 12,
    name: "image cached",
    what: "The runner image is already on the node: schedule, start, register.",
  },
  {
    s: 50,
    name: "image pulled",
    what: "Every pod lands on a node that has to pull the runner image first — what a cluster autoscaler gives you after a quiet night.",
  },
];

export const DEFAULTS: BenchOptions = {
  minRunners: 0,
  maxRunners: 12,
  boot: 12,
};

/** a busy runner reaching the job, once it has one */
const PICKUP_S = 1;
const TICK = 0.5;

export type JobSlot = {
  name: string;
  queued: number;
  start: number;
  end: number;
};

export type PodSlot = {
  id: number;
  created: number;
  ready: number;
  /** when it took a job, or never */
  busy?: number;
  gone: number;
  job?: string;
};

export type Bench = {
  jobs: JobSlot[];
  pods: PodSlot[];
  end: number;
  /** mean seconds a job waited between being queued and starting */
  meanWait: number;
  maxWait: number;
  /** pod-seconds paid for while not running a job: booting, or idle */
  idlePodS: number;
  /** most pods alive at once */
  peak: number;
};

type Pod = {
  id: number;
  created: number;
  ready: number;
  busy?: number;
  doneAt?: number;
  job?: string;
};

/**
 * One run of the listener's arithmetic over the two pushes.
 *
 * Every half-second: jobs whose time (or whose `needs:`) has come are
 * queued; finished runners are deleted, because they are ephemeral and
 * never take a second job; booted pods become idle; idle pods take
 * queued jobs in order; and the listener sets the target to
 * `min(minRunners + assigned, maxRunners)`, where assigned is every job
 * queued or running. Below target, pods are created; above it, idle ones
 * are removed. That is the whole controller, as far as time is concerned.
 */
export const runBench = (opt: BenchOptions = DEFAULTS): Bench => {
  const queued: Record<string, number> = {};
  const started: Record<string, number> = {};
  const ended: Record<string, number> = {};
  const waiting: string[] = [];
  const alive: Pod[] = [];
  const history: PodSlot[] = [];
  let nextId = 1;
  let idlePodS = 0;
  let peak = 0;

  /* the warm pool is already up when the first push lands: that is what
     minRunners is for */
  for (let k = 0; k < Math.min(opt.minRunners, opt.maxRunners); k++) {
    alive.push({ id: nextId++, created: 0, ready: 0 });
  }

  const retire = (pod: Pod, at: number) => {
    alive.splice(alive.indexOf(pod), 1);
    history.push({
      id: pod.id,
      created: pod.created,
      ready: pod.ready,
      busy: pod.busy,
      gone: at,
      job: pod.job,
    });
  };

  let t = 0;
  for (; t < 3600; t += TICK) {
    /* 1. jobs arrive */
    for (const job of JOBS) {
      if (queued[job.name] !== undefined) continue;
      const due =
        t >= job.at &&
        (job.needs ?? []).every(
          need => ended[need] !== undefined && ended[need] <= t,
        );
      if (due) {
        queued[job.name] = t;
        waiting.push(job.name);
      }
    }

    /* 2. finished runners go: one pod, one job */
    for (const pod of [...alive]) {
      if (pod.doneAt !== undefined && pod.doneAt <= t) {
        ended[pod.job!] = pod.doneAt;
        retire(pod, pod.doneAt);
      }
    }

    /* 3. idle runners take queued jobs, oldest first */
    for (const pod of alive) {
      if (!waiting.length) break;
      if (pod.busy === undefined && pod.ready <= t) {
        const name = waiting.shift()!;
        const job = JOBS.find(j => j.name === name)!;
        pod.busy = t;
        pod.job = name;
        started[name] = t + PICKUP_S;
        pod.doneAt = started[name] + job.run;
      }
    }

    /* 4. the listener's number */
    const assigned = JOBS.filter(
      j => queued[j.name] !== undefined && ended[j.name] === undefined,
    ).length;
    const target = Math.min(opt.minRunners + assigned, opt.maxRunners);

    if (alive.length < target) {
      for (let k = alive.length; k < target; k++) {
        alive.push({ id: nextId++, created: t, ready: t + opt.boot });
      }
    } else if (alive.length > target) {
      /* only a runner with no job can be taken away; the newest first */
      const spare = alive
        .filter(pod => pod.busy === undefined)
        .sort((a, b) => b.created - a.created)
        .slice(0, alive.length - target);
      for (const pod of spare) retire(pod, t);
    }

    peak = Math.max(peak, alive.length);
    if (JOBS.every(j => ended[j.name] !== undefined)) break;
    idlePodS += alive.filter(pod => pod.busy === undefined).length * TICK;
  }

  const end = t;
  for (const pod of [...alive]) retire(pod, end);

  const jobs = JOBS.map(job => ({
    name: job.name,
    queued: queued[job.name],
    start: started[job.name],
    end: ended[job.name],
  }));
  const waits = jobs.map(j => j.start - j.queued);

  return {
    jobs,
    pods: history.sort((a, b) => a.id - b.id),
    end,
    meanWait: waits.reduce((a, b) => a + b, 0) / waits.length,
    maxWait: Math.max(...waits),
    idlePodS,
    peak,
  };
};

export const ALL_OPTIONS: BenchOptions[] = MINS.flatMap(minRunners =>
  MAXES.flatMap(maxRunners =>
    BOOTS.map(boot => ({ minRunners, maxRunners, boot: boot.s })),
  ),
);

export const optionKey = (opt: BenchOptions) =>
  `${opt.minRunners}|${opt.maxRunners}|${opt.boot}`;

/* ── reference ─────────────────────────────────────────────────────────── */

/** The four custom resources, in the order one makes the next. */
export const KINDS: { kind: string; madeBy: string; what: string }[] = [
  {
    kind: "AutoscalingRunnerSet",
    madeBy: "helm install of gha-runner-scale-set",
    what: "The scale set as configured: GitHub URL, secret, limits, pod template. You write only this one, through values.yaml.",
  },
  {
    kind: "AutoscalingListener",
    madeBy: "the controller",
    what: "Describes the listener pod and the ServiceAccount, Role and binding that let it patch one EphemeralRunnerSet and nothing else.",
  },
  {
    kind: "EphemeralRunnerSet",
    madeBy: "the controller",
    what: "A replica count and a template, like a ReplicaSet for runners. The listener sets the replicas; the set creates or deletes runners to match.",
  },
  {
    kind: "EphemeralRunner",
    madeBy: "the EphemeralRunnerSet",
    what: "One runner: its JIT config, its pod, and its status. Deleted with the pod when the job is done.",
  },
];

/** The values a scale set is mostly made of. */
export const VALUES: { key: string; what: string }[] = [
  {
    key: "githubConfigUrl",
    what: "Where the runners register: a repository, an organization, or an enterprise URL. Its level decides which repositories can use them.",
  },
  {
    key: "githubConfigSecret",
    what: "The name of a Secret holding a GitHub App's keys or a token. The keys can also go inline, which puts them in your Helm values.",
  },
  {
    key: "minRunners",
    what: "Idle runners kept on top of assigned jobs, not a floor on the total: with 2 set and 3 jobs, ARC wants 5.",
  },
  {
    key: "maxRunners",
    what: "The cap on the total. Jobs over it stay queued in GitHub until a runner is deleted and a new one can start.",
  },
  {
    key: "runnerScaleSetName",
    what: "The name `runs-on` uses. Defaults to the Helm release name.",
  },
  {
    key: "scaleSetLabels",
    what: "Extra labels, so a workflow can say `runs-on: [linux, gpu]` instead of a name.",
  },
  {
    key: "runnerGroup",
    what: "The runner group at organization or enterprise level; the group's policy decides which repositories may send jobs here.",
  },
  {
    key: "containerMode.type",
    what: "`dind`, `kubernetes` or `kubernetes-novolume`: how jobs get containers. Unset, jobs run in the runner container with no Docker.",
  },
  {
    key: "template",
    what: "The runner pod's spec, as a PodSpec. The container must be named `runner`.",
  },
  {
    key: "listenerTemplate",
    what: "The listener pod's spec, for its resources, node selector and tolerations.",
  },
  {
    key: "proxy / githubServerTLS",
    what: "For a cluster that reaches GitHub through a proxy, or a GitHub Enterprise Server with its own certificate authority.",
  },
];

/** Who may register runners, by credential and level. */
export const AUTH: { who: string; repo: string; org: string; note?: string }[] =
  [
    {
      who: "GitHub App",
      repo: "Administration: read and write · Metadata: read",
      org: "Self-hosted runners: read and write",
      note: "Recommended: its tokens expire and it belongs to no person. It cannot register enterprise-level runners.",
    },
    {
      who: "PAT (classic)",
      repo: "repo",
      org: "admin:org",
      note: "The only option at enterprise level.",
    },
    {
      who: "PAT (fine-grained)",
      repo: "Administration: read and write",
      org: "Administration: read · Self-hosted runners: read and write",
    },
  ];

/** What a job that wants a container gets, by mode. */
export const MODES: { mode: string; what: string; cost: string }[] = [
  {
    mode: "(unset)",
    what: "Steps run in the runner container. No Docker daemon, so no `container:`, no `services:`, no `docker build`.",
    cost: "The smallest, safest pod.",
  },
  {
    mode: "dind",
    what: "A `docker:dind` sidecar in every runner pod, and DOCKER_HOST pointed at it. Jobs use Docker as they would on a VM.",
    cost: "The sidecar runs privileged, so a job can reach the node.",
  },
  {
    mode: "kubernetes",
    what: "Runner container hooks turn a job's `container:` and `services:` into pods of their own, sharing a work volume.",
    cost: "Needs a PersistentVolumeClaim per runner, and refuses jobs without a container unless ACTIONS_RUNNER_REQUIRE_JOB_CONTAINER is false.",
  },
  {
    mode: "kubernetes-novolume",
    what: "The same hooks, with the work directory copied by container lifecycle hooks instead of shared on a volume.",
    cost: "No PVC to provision, but files are copied.",
  },
];

/** The listener's metrics, which are the bench above as numbers. */
export const METRICS: { name: string; what: string }[] = [
  { name: "gha_assigned_jobs", what: "jobs assigned to the scale set" },
  { name: "gha_running_jobs", what: "jobs a runner is working on" },
  { name: "gha_desired_runners", what: "the listener's number" },
  { name: "gha_idle_runners", what: "registered and not running a job" },
  { name: "gha_busy_runners", what: "registered and running a job" },
  {
    name: "gha_job_startup_duration_seconds",
    what: "queued to started: the wait the bench measures",
  },
  {
    name: "gha_job_execution_duration_seconds",
    what: "started to finished",
  },
  {
    name: "gha_controller_failed_ephemeral_runners",
    what: "from the controller: runners whose pods failed",
  },
];

/** Upgrading, which Helm cannot do for you. */
export const UPGRADE: string[] = [
  "Uninstall every gha-runner-scale-set release.",
  "Wait for their resources to be cleaned up.",
  "Uninstall the controller.",
  "If the CRDs changed, delete every CRD in the actions.github.com group.",
  "Install the new controller, then the scale sets again.",
];

export const COMMANDS: { cmd: string; what: string }[] = [
  {
    cmd: "kubectl get autoscalingrunnerset -A",
    what: "every scale set, with its bounds and how many runners it has",
  },
  {
    cmd: "kubectl get ephemeralrunner -n arc-runners",
    what: "each runner, the job it took, and why it failed if it did",
  },
  {
    cmd: "kubectl logs -n arc-systems arc-runner-set-754b578d-listener",
    what: "the listener's view: messages received, the number it chose",
  },
  {
    cmd: "kubectl logs -n arc-systems deploy/arc-gha-rs-controller",
    what: "the controller: JIT configs, pod creates, retries",
  },
  {
    cmd: "helm uninstall arc-runner-set -n arc-runners",
    what: "removes a scale set; do this before the controller, never after",
  },
];
