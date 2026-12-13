/**
 * /arc Part II — one values.yaml, written in front of the reader.
 *
 * The same shape as the Terraform and Ansible guides: the file starts
 * empty, grows a few lines a step, and ends as the scale set the rest of
 * the page talks about — `minRunners: 2`, `maxRunners: 10`, Docker in
 * Docker, in a runner group. `tests/arc-guide.test.ts` holds the file to
 * only ever growing, and to explaining only what is on screen.
 *
 * Transcripts are the shape kubectl and helm print. Pod names follow the
 * ones in GitHub's own quickstart, so a reader who has run it sees the
 * same strings here.
 */

export type Line = {
  text: string;
  /** the step at which this line appears */
  step: number;
};

const l = (step: number, text: string): Line => ({ step, text });

export const FILE: Line[] = [
  l(3, 'githubConfigUrl: "https://github.com/example-org"'),
  l(3, "githubConfigSecret: arc-github-app"),
  l(3, ""),
  l(7, "minRunners: 2"),
  l(6, "maxRunners: 10"),
  l(6, ""),
  l(10, 'runnerGroup: "arc"'),
  l(10, ""),
  l(9, "containerMode:"),
  l(9, '  type: "dind"'),
  l(9, ""),
  l(8, "template:"),
  l(8, "  spec:"),
  l(8, "    containers:"),
  l(8, "      - name: runner"),
  l(8, "        image: ghcr.io/actions/actions-runner:latest"),
  l(8, '        command: ["/home/runner/run.sh"]'),
  l(8, "        resources:"),
  l(8, "          requests:"),
  l(8, '            cpu: "1"'),
  l(8, "            memory: 2Gi"),
  l(8, "          limits:"),
  l(8, "            memory: 4Gi"),
];

export const LAST_STEP = 12;

/** the file as it stands at the end of a given step */
export const fileAt = (step: number): (Line & { fresh: boolean })[] =>
  FILE.filter(line => line.step <= step).map(line => ({
    ...line,
    fresh: line.step === step,
  }));

/* ── what it prints ────────────────────────────────────────────────────── */

export type OutLine = {
  text: string;
  kind: "plain" | "head" | "ok" | "warn" | "note";
};

const o = (kind: OutLine["kind"], text: string): OutLine => ({ kind, text });

const TRANSCRIPT: Record<number, OutLine[]> = {
  1: [
    o("note", "# a GitHub-hosted runner, from inside your network"),
    o("plain", "$ curl -sS https://registry.internal.example:5000/v2/"),
    o("warn", "curl: (6) Could not resolve host: registry.internal.example"),
  ],
  2: [
    o("note", "$ kubectl get pods -n arc-systems"),
    o("head", "NAME                                     READY   STATUS"),
    o("ok", "arc-gha-rs-controller-594cdc976f-m7cjs   1/1     Running"),
    o("plain", ""),
    o("note", "$ kubectl get crd | grep actions.github.com"),
    o("plain", "autoscalinglisteners.actions.github.com"),
    o("plain", "autoscalingrunnersets.actions.github.com"),
    o("plain", "ephemeralrunners.actions.github.com"),
    o("plain", "ephemeralrunnersets.actions.github.com"),
  ],
  3: [
    o("ok", "secret/arc-github-app created"),
    o("plain", ""),
    o("note", "# the private key never goes in values.yaml"),
  ],
  4: [
    o("ok", "Pulled: ghcr.io/actions/actions-runner-controller-charts/"),
    o("ok", "        gha-runner-scale-set:0.15.1"),
    o("ok", "STATUS: deployed"),
    o("plain", ""),
    o("note", "$ kubectl get pods -n arc-systems"),
    o("head", "NAME                                     READY   STATUS"),
    o("ok", "arc-gha-rs-controller-594cdc976f-m7cjs   1/1     Running"),
    o("ok", "arc-runner-set-754b578d-listener         1/1     Running"),
    o("plain", ""),
    o("note", "$ kubectl get pods -n arc-runners"),
    o("plain", "No resources found in arc-runners namespace."),
  ],
  5: [
    o("note", "$ kubectl get pods -n arc-runners -w"),
    o("head", "NAME                                READY   STATUS"),
    o("plain", "arc-runner-set-rmrgw-runner-p9p5n   0/1     Pending"),
    o("plain", "arc-runner-set-rmrgw-runner-p9p5n   0/1     ContainerCreating"),
    o("ok", "arc-runner-set-rmrgw-runner-p9p5n   1/1     Running"),
    o("ok", "arc-runner-set-rmrgw-runner-p9p5n   0/1     Completed"),
    o("plain", "arc-runner-set-rmrgw-runner-p9p5n   0/1     Terminating"),
    o("plain", ""),
    o("note", "# and then nothing: the pod is not reused, it is gone"),
  ],
  6: [
    o("note", "$ helm upgrade arc-runner-set ... -f values.yaml"),
    o("note", "$ kubectl get autoscalingrunnerset -n arc-runners"),
    o(
      "head",
      "NAME             MINIMUM RUNNERS   MAXIMUM RUNNERS   CURRENT RUNNERS",
    ),
    o("ok", "arc-runner-set   0                 10                0"),
    o("plain", ""),
    o("note", "# twelve jobs queued at once:"),
    o("ok", "arc-runner-set   0                 10                10"),
    o("note", "# two stay queued in GitHub until a runner is deleted"),
  ],
  7: [
    o("note", "$ kubectl get autoscalingrunnerset -n arc-runners"),
    o(
      "head",
      "NAME             MINIMUM RUNNERS   MAXIMUM RUNNERS   CURRENT RUNNERS",
    ),
    o("ok", "arc-runner-set   2                 10                2"),
    o("plain", ""),
    o("note", "# three jobs queued: min(2 + 3, 10)"),
    o("ok", "arc-runner-set   2                 10                5"),
  ],
  8: [
    o(
      "note",
      "$ kubectl describe pod arc-runner-set-rmrgw-runner-q7x2c -n arc-runners",
    ),
    o("head", "Containers:"),
    o("plain", "  runner:"),
    o("plain", "    Image:    ghcr.io/actions/actions-runner:latest"),
    o("plain", "    Command:  /home/runner/run.sh"),
    o("plain", "    Limits:   memory: 4Gi"),
    o("plain", "    Requests: cpu: 1, memory: 2Gi"),
    o("plain", "    Environment:"),
    o(
      "plain",
      "      ACTIONS_RUNNER_INPUT_JITCONFIG:  <set to the key in secret ...>",
    ),
  ],
  9: [
    o("note", "$ kubectl get pods -n arc-runners"),
    o("head", "NAME                                READY   STATUS"),
    o("ok", "arc-runner-set-rmrgw-runner-k4wz8   2/2     Running"),
    o("plain", ""),
    o("note", "$ kubectl get pod arc-runner-set-rmrgw-runner-k4wz8 \\"),
    o(
      "note",
      "    -o jsonpath='{.spec.initContainers[*].name} | {.spec.containers[*].name}'",
    ),
    o("plain", "init-dind-externals | runner dind"),
  ],
  10: [
    o("note", "# from a repository outside the group's access policy"),
    o("warn", "Waiting for a runner to pick up this job..."),
    o("plain", ""),
    o("note", "# and nothing in the cluster changes: the listener never"),
    o("note", "# hears about a job it is not allowed to take"),
  ],
  11: [
    o(
      "note",
      "$ curl -s arc-runner-set-754b578d-listener:8080/metrics | grep ^gha_",
    ),
    o("ok", 'gha_assigned_jobs{name="arc-runner-set"} 3'),
    o("ok", 'gha_desired_runners{name="arc-runner-set"} 5'),
    o("ok", 'gha_idle_runners{name="arc-runner-set"} 2'),
    o("ok", 'gha_busy_runners{name="arc-runner-set"} 3'),
  ],
  12: [
    o("note", "$ kubectl get pods -n arc-runners"),
    o("head", "NAME                                READY   STATUS"),
    o("warn", "arc-runner-set-rmrgw-runner-m2d9t   0/2     Pending"),
    o("plain", ""),
    o(
      "note",
      "$ kubectl describe pod arc-runner-set-rmrgw-runner-m2d9t -n arc-runners",
    ),
    o("warn", "  Warning  FailedScheduling  0/3 nodes are available:"),
    o("warn", "           3 Insufficient cpu."),
    o("plain", ""),
    o("note", "$ kubectl get ephemeralrunner -n arc-runners"),
    o("head", "NAME                          STATUS    MESSAGE"),
    o(
      "warn",
      "arc-runner-set-rmrgw-runner-x8f0a   Failed    Pod has failed to start more than 5 times",
    ),
  ],
};

export const outputAt = (step: number): OutLine[] => TRANSCRIPT[step] ?? [];

/* ── the steps ─────────────────────────────────────────────────────────── */

export type Keyword = {
  word: string;
  what: string;
  /** the sentence about what happens when you leave it out */
  without?: string;
};

export type Shell = { text: string; note?: string };

export type Inset = {
  title: string;
  code: string[];
  note: string;
};

export type Step = {
  n: number;
  title: string;
  lead: string;
  shell?: Shell[];
  keywords?: Keyword[];
  insets?: Inset[];
  takeaway: string;
};

const OCI = "oci://ghcr.io/actions/actions-runner-controller-charts";

export const STEPS: Step[] = [
  {
    n: 1,
    title: "The problem",
    lead: "A GitHub-hosted runner is a clean machine somebody else pays to keep warm, and it lives on the public internet: it cannot reach your private registry, your staging database, or anything behind your VPN. The old answer is a VM with the runner installed on it, which can reach everything — and keeps every file, cache and stray process the last job left, waits all night for work, and is one machine when forty jobs arrive at once.",
    takeaway:
      "You want your network, a clean machine per job, and as many machines as there are jobs. ARC is a Kubernetes controller that gives you all three.",
  },
  {
    n: 2,
    title: "Install the controller",
    lead: "ARC comes as two Helm charts, and this is the first: the controller, once per cluster. It brings four custom resource definitions and a Deployment that watches them. It does nothing yet, because nothing it watches exists.",
    shell: [
      {
        text: `$ helm install arc --namespace arc-systems --create-namespace \\\n    ${OCI}/gha-runner-scale-set-controller`,
        note: "the controller and its CRDs, in a namespace of its own",
      },
    ],
    keywords: [
      {
        word: "gha-runner-scale-set-controller",
        what: "The chart for the controller. One per cluster is the normal shape; it serves every scale set in every namespace.",
      },
      {
        word: "actions.github.com",
        what: "The API group of the four new kinds. `kubectl get` works on them like on Pods, which is how you will debug this.",
      },
      {
        word: "arc-systems",
        what: "The controller's namespace. The listeners will live here too, beside it, away from the runners.",
      },
    ],
    takeaway:
      "The controller is the half you install once. It does nothing until you give it a scale set.",
  },
  {
    n: 3,
    title: "Give it a way in",
    lead: "Runners register with GitHub, so something has to be allowed to register them. A GitHub App is the right something: installed on the organization, with Self-hosted runners read and write, it mints tokens that expire and belongs to nobody who might leave. Its keys go into a Kubernetes Secret, and values.yaml only names the Secret.",
    shell: [
      {
        text: "$ kubectl create secret generic arc-github-app -n arc-runners \\\n    --from-literal=github_app_id=123456 \\\n    --from-literal=github_app_installation_id=654321 \\\n    --from-file=github_app_private_key=arc.private-key.pem",
        note: "three keys, spelled exactly like this, or ARC cannot find them",
      },
    ],
    keywords: [
      {
        word: "githubConfigUrl",
        what: "Where runners register. A repository URL serves one repository; an organization URL serves every repository its runner group allows; an enterprise URL needs a classic PAT, because an App cannot register there.",
      },
      {
        word: "githubConfigSecret",
        what: "The Secret's name. The chart will also take the keys inline, which puts a private key into your Helm values and your shell history.",
        without:
          "Leave it out and the install fails at once: a scale set with no credentials cannot even ask which runner group it is in.",
      },
      {
        word: "github_app_private_key",
        what: "The App's PEM key, from the file. `github_token` is the key name instead when the credential is a personal access token.",
      },
    ],
    takeaway:
      "The credential lives in a Secret; values.yaml carries only its name.",
  },
  {
    n: 4,
    title: "Install a scale set",
    lead: "The second chart, once per kind of runner you want. Installing it writes an AutoscalingRunnerSet; the controller sees it, registers a runner scale set with GitHub, and starts a listener pod. And then — no runners. Nothing has asked for one.",
    shell: [
      {
        text: `$ helm install arc-runner-set --namespace arc-runners --create-namespace \\\n    -f values.yaml ${OCI}/gha-runner-scale-set`,
        note: "the release name becomes the name workflows ask for",
      },
    ],
    keywords: [
      {
        word: "arc-runner-set",
        what: "The installation name, and by default the scale set's name in GitHub — the string `runs-on` must say. `runnerScaleSetName` overrides it.",
      },
      {
        word: "arc-runner-set-754b578d-listener",
        what: "The listener: one pod per scale set, holding a long poll open to GitHub. It is the only part of ARC that is running when nothing is happening.",
      },
      {
        word: "No resources found",
        what: "Scale to zero, which is the default. A scale set with no jobs costs one listener and no runners.",
      },
    ],
    takeaway:
      "Two charts: the controller once per cluster, a scale set once per kind of runner. The release name is the label.",
  },
  {
    n: 5,
    title: "Send it a job",
    lead: "A workflow asks for the scale set by name. The job queues in GitHub; the listener hears about it, asks for one more runner; a pod appears, registers, takes the job, runs it, and is deleted. Watch the pod list while it happens — it is the whole diagram above, as kubectl sees it.",
    insets: [
      {
        title: ".github/workflows/ci.yml",
        code: [
          "jobs:",
          "  test:",
          "    runs-on: arc-runner-set",
          "    steps:",
          "      - uses: actions/checkout@v5",
          "      - run: make test",
        ],
        note: "No `self-hosted` label, no `linux`: the scale set's name is the whole label, unless you gave it `scaleSetLabels`.",
      },
    ],
    keywords: [
      {
        word: "runs-on: arc-runner-set",
        what: "The match the Actions service makes. Spell it differently and the job waits for a runner that will never come, and nothing in the cluster notices.",
      },
      {
        word: "Pending",
        what: "The pod exists and the scheduler has not placed it yet. The seconds spent here and pulling the image are the wait a job pays when no runner is warm.",
      },
      {
        word: "Completed",
        what: "The runner took one job and exited, because it was registered with a JIT config that works once. ARC deletes it; it never takes a second job.",
      },
    ],
    takeaway:
      "One job, one pod, created for it and deleted after it. Nothing a job leaves behind reaches the next one.",
  },
  {
    n: 6,
    title: "Put a ceiling on it",
    lead: "Unbounded, ARC asks for a runner for every job assigned, and a matrix of two hundred asks for two hundred pods. `maxRunners` is the ceiling. Jobs past it are not refused — they stay queued in GitHub, and each one starts when a runner is deleted and a fresh pod has booted to replace it.",
    keywords: [
      {
        word: "maxRunners",
        what: "The most runners alive at once, booting or busy. The number that protects the cluster, and the one that decides how long a big burst takes.",
        without:
          "Leave it out and the only ceiling is what the cluster can schedule; the rest of the pods sit Pending.",
      },
    ],
    takeaway:
      "A job over the ceiling waits in GitHub, not in the cluster, and pays a pod's boot time when its turn comes.",
  },
  {
    n: 7,
    title: "Keep some warm",
    lead: "With nothing running, every job waits for a pod to be scheduled, pull an image, and register. `minRunners` keeps some ready. But read the listener's arithmetic carefully: it asks for `min(minRunners + assigned, maxRunners)`. The warm runners are kept ON TOP of the jobs, so the pool refills as soon as a job takes one.",
    keywords: [
      {
        word: "minRunners",
        what: "Idle runners kept on top of the jobs assigned — a spare count, not a floor on the total. With two set and three jobs queued, the listener wants five.",
        without:
          "Leave it at zero and the first job of the morning waits for a pod to boot. Raise it and you pay for that many pods all night.",
      },
      {
        word: "min(2 + 3, 10)",
        what: "The listener's whole decision. It is the number written into the EphemeralRunnerSet's replicas, and nothing else in ARC decides how many runners there are.",
      },
    ],
    takeaway:
      "minRunners buys latency with idle pods. The bench in Part III shows the exchange rate.",
  },
  {
    n: 8,
    title: "Shape the pod",
    lead: "`template` is an ordinary PodSpec, and the runner pod is built from it. Give it requests, so the scheduler places it somewhere it fits, and a memory limit, so one runaway test does not take the node. The image is GitHub's own; a custom one must keep the runner at `/home/runner` and start it with `run.sh`.",
    keywords: [
      {
        word: "name: runner",
        what: "Required, exactly. ARC finds this container by name to give it the JIT config; any other name and the runner never registers.",
      },
      {
        word: "ghcr.io/actions/actions-runner:latest",
        what: "A small Ubuntu image with the runner and nothing else. Not the hosted runners' image — the tools your jobs need, you add.",
      },
      {
        word: "resources",
        what: "Requests decide where the pod fits; limits decide what it may take. Without requests the scheduler packs runners onto a node as if they cost nothing.",
      },
      {
        word: "ACTIONS_RUNNER_INPUT_JITCONFIG",
        what: "What ARC injected into your container: the one-time registration, from a Secret it made for this runner alone.",
      },
    ],
    takeaway:
      "The pod template is yours. The container's name, and the runner inside it, are not.",
  },
  {
    n: 9,
    title: "Let jobs use Docker",
    lead: "A job that says `container:` or `services:`, or runs `docker build`, needs a Docker daemon, and the runner container has none. `containerMode` decides how one is provided. `dind` adds a Docker-in-Docker sidecar to every runner pod — familiar, fast, and privileged.",
    keywords: [
      {
        word: "dind",
        what: "A `docker:dind` container beside the runner, and DOCKER_HOST pointed at its socket. Jobs use Docker exactly as they would on a VM.",
        without:
          "Leave containerMode unset and any job with `container:` fails before its first step.",
      },
      {
        word: "2/2",
        what: "Two containers in one pod now: the runner and the daemon. The init container before them copies the runner's externals where both can see them.",
      },
    ],
    insets: [
      {
        title: "or: kubernetes mode",
        code: [
          "containerMode:",
          '  type: "kubernetes"',
          "  kubernetesModeWorkVolumeClaim:",
          '    accessModes: ["ReadWriteOnce"]',
          '    storageClassName: "standard"',
          "    resources:",
          "      requests:",
          "        storage: 1Gi",
        ],
        note: "No privileged daemon: runner container hooks turn a job's `container:` and `services:` into pods of their own, sharing a work volume. The price is a PersistentVolumeClaim per runner, and jobs without a `container:` are refused unless `ACTIONS_RUNNER_REQUIRE_JOB_CONTAINER` is set to false. `kubernetes-novolume` drops the volume and copies the work directory instead.",
      },
    ],
    takeaway:
      "dind is the easy Docker and the privileged one. kubernetes mode is the contained one, and asks more of your cluster.",
  },
  {
    n: 10,
    title: "Decide who may use it",
    lead: "An organization-level scale set is visible to whatever its runner group allows. Put it in a group, and set the group's repository access in GitHub's settings: the scale set that can reach your production network should not take jobs from every repository in the organization, least of all from forks.",
    keywords: [
      {
        word: "runnerGroup",
        what: "An existing runner group at organization or enterprise level. The group, not ARC, decides which repositories' jobs reach this scale set.",
        without:
          "Leave it out and the scale set joins the Default group, which every repository in the organization can usually use.",
      },
      {
        word: "Waiting for a runner to pick up this job...",
        what: "What a job outside the policy shows, forever — or for twenty-four hours, after which GitHub gives up on it.",
      },
    ],
    insets: [
      {
        title: "or: labels instead of a name",
        code: [
          'scaleSetLabels: ["linux", "private-network"]',
          "",
          "# in the workflow",
          "runs-on: [linux, private-network]",
        ],
        note: "`scaleSetLabels` lets a workflow ask for what it needs rather than which scale set provides it.",
      },
    ],
    takeaway:
      "The runner group is the access control. ARC is only the machinery behind it.",
  },
  {
    n: 11,
    title: "Watch it",
    lead: "The listener knows the numbers that matter — jobs assigned, runners desired, idle, busy — and will publish them for Prometheus. Metrics are switched on in the controller's chart, not the scale set's, because the controller is what configures each listener it creates.",
    insets: [
      {
        title: "controller values, not the scale set's",
        code: [
          "metrics:",
          '  controllerManagerAddr: ":8080"',
          '  listenerAddr: ":8080"',
          '  listenerEndpoint: "/metrics"',
        ],
        note: "Absent or commented out, there are no metrics at all. Then scrape every listener and the controller-manager.",
      },
    ],
    keywords: [
      {
        word: "gha_desired_runners",
        what: "The listener's number, `min(minRunners + assigned, maxRunners)`, as it moves. Pinned at maxRunners for long stretches means the ceiling is your queue.",
      },
      {
        word: "gha_idle_runners",
        what: "Runners registered and not running a job. Averaged over a week, it is what minRunners costs you.",
      },
    ],
    takeaway:
      "gha_job_startup_duration_seconds is the number your developers feel. Every knob on this page is a way to move it.",
  },
  {
    n: 12,
    title: "When it goes wrong",
    lead: "Most ARC trouble is one of three shapes. A job waits and no pod appears: the label is wrong or the runner group refuses it, and the listener never heard. A pod appears and sits Pending: the cluster has nowhere to put it. A pod starts and fails: the controller retries it up to five times, then marks the runner Failed with the reason.",
    keywords: [
      {
        word: "FailedScheduling",
        what: "The scheduler cannot place the pod — too little CPU or memory, a taint nobody tolerates. With a cluster autoscaler this resolves itself, slowly; a node boot is minutes added to the job's wait.",
      },
      {
        word: "more than 5 times",
        what: "The controller's retry limit for a pod that fails to start. The EphemeralRunner's MESSAGE column says why; the controller's log says more.",
      },
    ],
    insets: [
      {
        title: "and upgrading, which Helm cannot do",
        code: [
          "$ helm uninstall arc-runner-set -n arc-runners",
          "$ helm uninstall arc -n arc-systems",
          "$ kubectl get crd -o name | grep actions.github.com \\",
          "    | xargs kubectl delete",
          "$ helm install arc ...            # the new version",
          "$ helm install arc-runner-set ... # and the scale sets again",
        ],
        note: "Helm will not upgrade or delete CRDs, so a version change is an uninstall and a reinstall: scale sets first, then the controller, then the CRDs if they changed. Runners are ephemeral, so the only thing lost is the queue's patience.",
      },
    ],
    takeaway:
      "No pod: look at GitHub. Pending pod: look at the cluster. Failed pod: look at the controller.",
  },
];
