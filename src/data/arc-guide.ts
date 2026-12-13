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
  /** The step's point, when the lead has not already made it. Steps whose
   *  lead says it all carry none, rather than say it twice. */
  takeaway?: string;
};

const OCI = "oci://ghcr.io/actions/actions-runner-controller-charts";

export const STEPS: Step[] = [
  {
    n: 1,
    title: "The problem",
    lead: "A GitHub-hosted runner is clean but runs on the public internet, so it cannot reach your private registry, staging database or VPN. A self-hosted VM can reach them, but it keeps files and processes from earlier jobs, sits idle overnight, and is one machine when forty jobs arrive.",
    takeaway:
      "ARC runs each job in a new pod inside your cluster, with as many pods as there are jobs.",
  },
  {
    n: 2,
    title: "Install the controller",
    lead: "ARC ships as two Helm charts. The first installs the controller, once per cluster: four custom resource definitions and a Deployment that watches them. It does nothing until a scale set exists.",
    shell: [
      {
        text: `$ helm install arc --namespace arc-systems --create-namespace \\\n    ${OCI}/gha-runner-scale-set-controller`,
        note: "the controller and its CRDs, in a namespace of its own",
      },
    ],
    keywords: [
      {
        word: "gha-runner-scale-set-controller",
        what: "The controller chart. Install it once per cluster; it serves scale sets in every namespace.",
      },
      {
        word: "actions.github.com",
        what: "The API group of the four new kinds. `kubectl get` works on them, which is how you debug ARC.",
      },
      {
        word: "arc-systems",
        what: "The controller's namespace. Listeners run here too, apart from the runners.",
      },
    ],
  },
  {
    n: 3,
    title: "Add a credential",
    lead: "Runners register with GitHub, so ARC needs a credential allowed to register them. Use a GitHub App installed on the organization with Self-hosted runners read and write: it mints tokens that expire and belongs to nobody who might leave. Put its keys in a Kubernetes Secret and name the Secret in values.yaml.",
    shell: [
      {
        text: "$ kubectl create secret generic arc-github-app -n arc-runners \\\n    --from-literal=github_app_id=123456 \\\n    --from-literal=github_app_installation_id=654321 \\\n    --from-file=github_app_private_key=arc.private-key.pem",
        note: "the key names must match exactly",
      },
    ],
    keywords: [
      {
        word: "githubConfigUrl",
        what: "Where runners register. A repository URL serves one repository. An organization URL serves the repositories its runner group allows. An enterprise URL needs a classic PAT; an App cannot register there.",
      },
      {
        word: "githubConfigSecret",
        what: "The Secret's name. The chart also accepts the keys inline, which puts a private key in your Helm values and shell history.",
        without:
          "Without it the install fails: the scale set cannot look up its runner group.",
      },
      {
        word: "github_app_private_key",
        what: "The App's PEM key. For a personal access token, the key is `github_token` instead.",
      },
    ],
  },
  {
    n: 4,
    title: "Install a scale set",
    lead: "The second chart installs a scale set, once per kind of runner. It creates an AutoscalingRunnerSet; the controller registers a scale set with GitHub and starts a listener pod. No runner starts until a job asks for one.",
    shell: [
      {
        text: `$ helm install arc-runner-set --namespace arc-runners --create-namespace \\\n    -f values.yaml ${OCI}/gha-runner-scale-set`,
        note: "the release name becomes the name workflows ask for",
      },
    ],
    keywords: [
      {
        word: "arc-runner-set",
        what: "The release name, and by default the scale set's name in GitHub: the value `runs-on` must match. `runnerScaleSetName` overrides it.",
      },
      {
        word: "arc-runner-set-754b578d-listener",
        what: "The listener: one pod per scale set, holding a long poll open to GitHub. It is the only ARC pod running when there are no jobs.",
      },
      {
        word: "No resources found",
        what: "Scale to zero, the default. An idle scale set costs one listener pod.",
      },
    ],
    takeaway:
      "Two charts: the controller once per cluster, a scale set once per kind of runner. The release name is the label.",
  },
  {
    n: 5,
    title: "Run a job",
    lead: "A workflow asks for the scale set by name. The listener hears about the job and asks for a runner; a pod starts, registers, runs the job and is deleted. The pod list shows each stage.",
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
        note: "No `self-hosted` or `linux` label: the scale set's name is the whole label, unless you set `scaleSetLabels`.",
      },
    ],
    keywords: [
      {
        word: "runs-on: arc-runner-set",
        what: "The match the Actions service makes. A misspelled name leaves the job queued, and nothing in the cluster reports it.",
      },
      {
        word: "Pending",
        what: "The scheduler has not placed the pod yet. This and the image pull are the wait when no runner is warm.",
      },
      {
        word: "Completed",
        what: "The runner ran one job and exited, because its JIT config works once. ARC deletes it.",
      },
    ],
  },
  {
    n: 6,
    title: "Cap the runners",
    lead: "Without a limit, ARC asks for a runner per assigned job, so a 200-job matrix asks for 200 pods. `maxRunners` caps it. Jobs over the cap stay queued in GitHub and start as runners are deleted and replaced.",
    keywords: [
      {
        word: "maxRunners",
        what: "The most runners alive at once, booting or busy. It protects the cluster and sets how long a large burst takes.",
        without:
          "Without it the only limit is what the cluster can schedule; extra pods stay Pending.",
      },
    ],
    takeaway:
      "Jobs over the cap wait in GitHub, not in the cluster, and each pays a pod's boot time when it starts.",
  },
  {
    n: 7,
    title: "Keep runners warm",
    lead: "With no idle runners, every job waits for a pod to be scheduled, pull its image and register. `minRunners` keeps some ready. The listener requests `min(minRunners + assigned, maxRunners)`, so warm runners sit on top of the jobs and refill as jobs take them.",
    keywords: [
      {
        word: "minRunners",
        what: "Idle runners kept on top of assigned jobs: a spare count, not a floor on the total. With 2 set and 3 jobs queued, the listener wants 5.",
        without:
          "At zero, the first job of the morning waits for a pod to boot. Above zero, you pay for that many idle pods all night.",
      },
      {
        word: "min(2 + 3, 10)",
        what: "The listener's whole decision. It is the number written into the EphemeralRunnerSet's replicas; nothing else in ARC sets the runner count.",
      },
    ],
  },
  {
    n: 8,
    title: "Customize the pod",
    lead: "`template` is an ordinary PodSpec, and the runner pod is built from it. Set requests so the scheduler places it where it fits, and a memory limit so one runaway test cannot take down the node. The image is GitHub's; a custom one must keep the runner at `/home/runner` and start it with `run.sh`.",
    keywords: [
      {
        word: "name: runner",
        what: "Required. ARC finds this container by name to pass it the JIT config; under any other name the runner never registers.",
      },
      {
        word: "ghcr.io/actions/actions-runner:latest",
        what: "A small Ubuntu image with only the runner. It is not the hosted runners' image; add the tools your jobs need.",
      },
      {
        word: "resources",
        what: "Requests decide where the pod fits; limits cap what it uses. Without requests the scheduler treats runners as free.",
      },
      {
        word: "ACTIONS_RUNNER_INPUT_JITCONFIG",
        what: "Injected by ARC: the one-time registration, from a Secret made for this runner.",
      },
    ],
    takeaway:
      "You own the pod template, except the container's name and the runner inside it.",
  },
  {
    n: 9,
    title: "Give jobs Docker",
    lead: "A job with `container:` or `services:`, or one that runs `docker build`, needs a Docker daemon, and the runner container has none. `containerMode` decides how to provide one. `dind` adds a privileged Docker-in-Docker sidecar to every runner pod.",
    keywords: [
      {
        word: "dind",
        what: "A `docker:dind` container next to the runner, with DOCKER_HOST pointed at its socket. Jobs use Docker as they would on a VM.",
        without:
          "Leave containerMode unset and any job with `container:` fails before its first step.",
      },
      {
        word: "2/2",
        what: "Two containers in one pod: the runner and the daemon. An init container first copies the runner's externals where both can read them.",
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
        note: "No privileged daemon: runner container hooks turn a job's `container:` and `services:` into pods of their own, sharing a work volume. It needs a PersistentVolumeClaim per runner, and refuses jobs without `container:` unless `ACTIONS_RUNNER_REQUIRE_JOB_CONTAINER` is false. `kubernetes-novolume` copies the work directory instead of sharing a volume.",
      },
    ],
    takeaway:
      "dind is simple but privileged. kubernetes mode drops the privilege and needs more from the cluster.",
  },
  {
    n: 10,
    title: "Restrict access",
    lead: "An organization-level scale set takes jobs from whichever repositories its runner group allows. Put it in a group and set the group's repository access in GitHub. A scale set that reaches your production network should not take jobs from every repository, and never from forks.",
    keywords: [
      {
        word: "runnerGroup",
        what: "An existing runner group, at organization or enterprise level. The group, not ARC, decides which repositories can use this scale set.",
        without:
          "Without it the scale set joins the Default group, which usually every repository in the organization can use.",
      },
      {
        word: "Waiting for a runner to pick up this job...",
        what: "What a job outside the policy shows, until GitHub cancels it after 24 hours.",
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
    takeaway: "The runner group is the access control. ARC only runs the pods.",
  },
  {
    n: 11,
    title: "Add metrics",
    lead: "The listener tracks jobs assigned and runners desired, idle and busy, and can export them to Prometheus. Metrics are enabled in the controller's chart, not the scale set's, because the controller configures each listener.",
    insets: [
      {
        title: "controller values, not the scale set's",
        code: [
          "metrics:",
          '  controllerManagerAddr: ":8080"',
          '  listenerAddr: ":8080"',
          '  listenerEndpoint: "/metrics"',
        ],
        note: "If this block is missing or commented out, there are no metrics. Scrape every listener and the controller-manager.",
      },
    ],
    keywords: [
      {
        word: "gha_desired_runners",
        what: "The listener's `min(minRunners + assigned, maxRunners)` over time. If it sits at maxRunners for long, the cap is your queue.",
      },
      {
        word: "gha_idle_runners",
        what: "Registered runners not running a job. The weekly average is what minRunners costs.",
      },
    ],
    takeaway:
      "gha_job_startup_duration_seconds is the wait your developers notice. Every setting on this page changes it.",
  },
  {
    n: 12,
    title: "Troubleshoot",
    lead: "Most ARC problems are one of three. A job waits and no pod appears: the label is wrong or the runner group refuses it, so the listener never heard. A pod sits Pending: the cluster has no room. A pod starts and fails: the controller retries it up to five times, then marks the runner Failed with the reason.",
    keywords: [
      {
        word: "FailedScheduling",
        what: "The scheduler cannot place the pod: not enough CPU or memory, or a taint nothing tolerates. A cluster autoscaler fixes it, but a node boot adds minutes to the wait.",
      },
      {
        word: "more than 5 times",
        what: "The controller's retry limit for a pod that fails to start. The EphemeralRunner's MESSAGE column says why; the controller log has details.",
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
        note: "Helm will not upgrade or delete CRDs, so a version change is an uninstall and reinstall: scale sets first, then the controller, then the CRDs if they changed. Runners are ephemeral, so only queued jobs wait.",
      },
    ],
    takeaway:
      "No pod: look at GitHub. Pending pod: look at the cluster. Failed pod: look at the controller.",
  },
];
