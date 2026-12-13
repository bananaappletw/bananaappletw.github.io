/**
 * The guide behind `/ansible` — Ansible in ten steps, built rather than
 * listed.
 *
 * The page this sits on top of used to open on its own conclusion: a
 * finished playbook, a schedule, and a speed-run over fork counts. All of
 * that is true and none of it is where anyone starts. A reader who has
 * never written a task cannot be taught that `strategy: free` drops a
 * barrier, because they do not yet know what a task is.
 *
 * ── the mechanic ─────────────────────────────────────────────────────────
 *
 * One file is written in front of the reader. Every line of `site.yml`
 * knows which step it arrives at, so descending the page adds lines to a
 * pane that stays in view, and the lines that just arrived are lit. The
 * last step leaves exactly the file the rest of the page simulates —
 * `tests/ansible-guide.test.ts` asserts that, because a guide that ends
 * somewhere other than where the next part begins is a guide to nothing.
 *
 * ── what each step is allowed to be ──────────────────────────────────────
 *
 * One idea, used immediately, with the thing Ansible actually prints when
 * you try it. The terminal output is generated from the same events the
 * simulation runs on, so the `changed` a reader is shown at step 4 is the
 * `changed` they will watch cross a wire at Part II.
 *
 * Two steps add no lines at all. Step 4 runs the same file twice, which is
 * the whole of idempotency and needs no new syntax; step 8 shows `loop`,
 * `register` and `debug` as things you reach for rather than things this
 * file wants. Pretending otherwise would put a `debug` task in a playbook
 * that has no use for one, and a guide that teaches you to write code you
 * would delete is worse than a guide that says "not here".
 */

import {
  EVENTS,
  HOSTS,
  PLAYBOOK,
  PLAYS,
  TASKS,
  type HostId,
  type Part,
  type PlaybookLine,
  type Verdict,
} from "./ansible-run";

/* ── when each piece of the file arrives ───────────────────────────────── */

/**
 * The step at which each task's lines join `site.yml`.
 *
 * Note what is NOT here: a step where a bare task exists without a play.
 * A task cannot be written down on its own — the minimal playbook is a
 * play with one task in it — so the play arrives with the file at step 3,
 * and the fan-out is taught at step 5 by dropping `--limit web1` rather
 * than by editing a line. The file only ever grows.
 */
export const TASK_STEP: Record<number, number> = {
  0: 3, // Gathering Facts — implicit, and printed from the very first run
  1: 3, // Install nginx — the first thing written down
  2: 7, // Write the site config — needs vars and templates first
  3: 7, // Open the port — the conditional arrives with the facts
  4: 6, // Start nginx — the second task, which is what teaches order
  5: 9, // Reload nginx — the handler
  6: 10, // Gathering Facts, play two
  7: 10, // Create the application database
};

/** the step at which each play's scaffolding arrives, by part */
const PART_STEP: Record<number, Partial<Record<Part, number>>> = {
  0: { play: 3, vars: 7, handlers: 9, blank: 3 },
  1: { play: 10, blank: 10 },
};

/** the step at which one line of the finished file first appears */
export const stepOfLine = (line: PlaybookLine): number => {
  if (line.task !== null) return TASK_STEP[line.task] ?? 10;
  return PART_STEP[line.play]?.[line.part] ?? 10;
};

/** The file as it stands at a given step, with the new lines marked. */
export type GuideLine = {
  segs: PlaybookLine["segs"];
  task: number | null;
  /** true when the line arrived at the step being shown */
  fresh: boolean;
};

export const fileAt = (step: number): GuideLine[] =>
  PLAYBOOK.filter(line => stepOfLine(line) <= step).map(line => ({
    segs: line.segs,
    task: line.task,
    fresh: stepOfLine(line) === step,
  }));

/** which tasks are in the file at a given step, in file order */
export const tasksAt = (step: number) =>
  TASKS.filter(t => (TASK_STEP[t.n] ?? 10) <= step);

/**
 * Which hosts the run covers at a given step. The guide starts against one
 * machine on purpose: a reader who has only ever seen a fan-out never finds
 * out that the fan-out is the easy part.
 */
export const HOSTS_AT: Record<number, HostId[]> = {
  1: [],
  2: ["web1"],
  3: ["web1"],
  4: ["web1"],
  5: ["web1", "web2", "web3"],
  6: ["web1", "web2", "web3"],
  7: ["web1", "web2", "web3"],
  8: ["web1", "web2", "web3"],
  9: ["web1", "web2", "web3"],
  10: ["web1", "web2", "web3", "db1"],
  /* The last three steps add nothing to `site.yml` — they are techniques
     the file has no use for — so the run behind them is the finished one. */
  11: ["web1", "web2", "web3", "db1"],
  12: ["web1", "web2", "web3", "db1"],
  13: ["web1", "web2", "web3", "db1"],
  14: ["web1", "web2", "web3", "db1"],
};

/* ── what Ansible prints ───────────────────────────────────────────────── */

/**
 * The output pane, generated from the same events the simulation runs on.
 * This is the thing the page was most conspicuously missing: a reader who
 * has never seen `ok: [web1]` in green and `changed: [web1]` in yellow does
 * not know what they are looking for when they run it themselves.
 */
export type OutLine = {
  text: string;
  kind:
    | "play"
    | "task"
    | "ok"
    | "changed"
    | "skipped"
    | "failed"
    | "recap"
    | "blank";
  host?: HostId;
};

const bar = (label: string, width = 46) => {
  const head = `${label} `;
  return head + "*".repeat(Math.max(3, width - head.length));
};

/**
 * One run of the file as it stands at `step`. `second` renders the rerun —
 * every task that changed the first time reports `ok` instead, which is the
 * single most important thing a beginner can be shown and costs one flag.
 */
export const outputAt = (step: number, second = false): OutLine[] => {
  const hosts = HOSTS_AT[step] ?? [];
  const shown = tasksAt(step);
  /* Before step 3 there is no file, so there is no `ansible-playbook` run
     and nothing to print. A PLAY RECAP of zeroes would be a lie about a
     command the reader has not typed yet. */
  if (!hosts.length || !shown.length) return [];
  const lines: OutLine[] = [];

  for (const play of PLAYS) {
    const mine = shown.filter(t => t.play === play.n && !t.handler);
    const playHosts = hosts.filter(h => play.hosts.includes(h));
    if (!mine.length || !playHosts.length) continue;

    lines.push({ text: bar(`PLAY [${play.name}]`), kind: "play" });
    lines.push({ text: "", kind: "blank" });

    for (const task of mine) {
      lines.push({ text: bar(`TASK [${task.name}]`), kind: "task" });
      for (const host of playHosts) {
        if (!task.hosts.includes(host)) continue;
        const e = EVENTS.find(x => x.task === task.n && x.host === host);
        if (!e) continue;
        /* A rerun finds the host already in the state the first run left
           it in, so nothing changes and nothing is skipped differently. */
        const verdict: Verdict =
          second && e.verdict === "changed" ? "ok" : e.verdict;
        lines.push({
          text:
            verdict === "skipped"
              ? `skipping: [${host}]`
              : `${verdict}: [${host}]`,
          kind: verdict === "changed" ? "changed" : verdict,
          host,
        });
      }
      lines.push({ text: "", kind: "blank" });
    }

    /* Handlers print their own banner, and only for the hosts that
       notified them — which the output makes obvious and prose does not. */
    const handlers = shown.filter(t => t.play === play.n && t.handler);
    for (const handler of handlers) {
      const notified = second
        ? []
        : handler.hosts.filter(h => playHosts.includes(h));
      if (!notified.length) continue;
      lines.push({
        text: bar(`RUNNING HANDLER [${handler.name}]`),
        kind: "task",
      });
      for (const host of notified) {
        lines.push({ text: `changed: [${host}]`, kind: "changed", host });
      }
      lines.push({ text: "", kind: "blank" });
    }
  }

  lines.push({ text: bar("PLAY RECAP"), kind: "play" });
  for (const host of hosts) {
    /* A rerun changes nothing, so no task notifies and the handler does not
       run at all — it is absent from the rerun's recap rather than ok. */
    const mine = shown.filter(
      t => t.hosts.includes(host) && !(second && t.handler),
    );
    const verdicts = mine
      .map(t => EVENTS.find(e => e.task === t.n && e.host === host))
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map(e => (second && e.verdict === "changed" ? "ok" : e.verdict));
    const count = (v: string) => verdicts.filter(x => x === v).length;
    /* Ansible counts a changed task in BOTH columns: ok means ran and did
       not fail. Everyone discovers this once, by being confused by it. */
    const ok = count("ok") + count("changed");
    lines.push({
      text:
        /* Seven columns, because that is what Ansible prints. The page
           teaches `rescue:` and `ignore_errors` and used to show a recap
           with no way to report either of them. */
        `${host.padEnd(8)}: ` +
        `ok=${ok}`.padEnd(7) +
        `changed=${count("changed")}`.padEnd(11) +
        "unreachable=0".padEnd(15) +
        "failed=0".padEnd(10) +
        `skipped=${count("skipped")}`.padEnd(11) +
        "rescued=0".padEnd(11) +
        "ignored=0",
      kind: "recap",
      host,
    });
  }
  return lines;
};

/* ── the steps ─────────────────────────────────────────────────────────── */

/** a line of a shell transcript, with what it means */
export type Shell = { text: string; note?: string; out?: boolean };

/** a small worked example that does NOT join site.yml */
export type Inset = {
  title: string;
  yaml: string[];
  out: string[];
  note: string;
};

export type Keyword = {
  word: string;
  what: string;
  /** what happens if you leave it out — usually the clearer half */
  without?: string;
};

export type Step = {
  n: number;
  title: string;
  /** the one idea, in the reader's terms */
  lead: string;
  /** the command, where this step is run rather than written */
  shell?: Shell[];
  /** the keywords this step introduces, explained where they appear */
  keywords?: Keyword[];
  /** worked examples that are techniques rather than file content */
  insets?: Inset[];
  /** show the generated output, and whether to show the rerun beside it */
  output?: "one" | "twice" | false;
  /** show the task-by-host grid */
  grid?: boolean;
  /** the sentence the reader should leave with */
  /** The step\'s point, when the lead has not already made it. */
  takeaway?: string;
};

export const STEPS: Step[] = [
  {
    n: 1,
    title: "The problem",
    lead: "You have four machines. Three should run nginx on port 8080, with a config file, an open firewall port, and the service enabled at boot. The fourth needs a database. You could log into each and do it by hand, then do it again next month from memory.",
    keywords: [],
    takeaway:
      "Ansible runs that list of steps, written in a file, on all four machines, and running it twice is safe.",
  },
  {
    n: 2,
    title: "One host, one module",
    lead: "Start with no file. Ansible can run one module on one host from the command line. This is an AD HOC command; the rest of this page is the same thing, repeated and written down.",
    shell: [
      {
        text: "pipx install --include-deps ansible",
        note: "on your machine only; the hosts get nothing installed",
      },
      {
        text: "# or apt install ansible / dnf install ansible",
        note: "a plain `pip install` now fails on most Linux (PEP 668)",
        out: true,
      },
      {
        text: "ssh-copy-id deploy@web1.example.net",
        note: "your key on the host, and its key in your known_hosts",
      },
      { text: "", out: true },
      {
        text: "ansible -i inventory/hosts.ini web1 -m ansible.builtin.ping",
        note: "check that SSH works and Python is there",
      },
      { text: 'web1 | SUCCESS => {"ping": "pong"}', out: true },
      { text: "", out: true },
      {
        text: "ansible -i inventory/hosts.ini web1 \\\n    -m ansible.builtin.package -a 'name=nginx state=present' -b -K",
        note: "install nginx, as root, asking for the sudo password",
      },
      { text: "web1 | CHANGED => { … }", out: true },
    ],
    keywords: [
      {
        word: "-i inventory/hosts.ini",
        what: "The file that lists your machines and their names. Without it, Ansible does not know what `web1` means.",
      },
      {
        word: "-m",
        what: "The module. A module is one unit of work: `ping`, `package`, `copy`, `service`. Around seventy ship in `ansible.builtin`, and several thousand more across the collections.",
      },
      {
        word: "-a",
        what: "The module's arguments. Here they are `key=value` pairs. In a file they are YAML.",
      },
      {
        word: "plugins",
        what: "A module runs on the target. A PLUGIN runs on the control node and extends Ansible. This page uses several kinds. ACTION plugins, such as `package` and `template`, work locally before any module is sent. Filter, test and lookup plugins run in templates. Inventory plugins build the host list. Connection and strategy plugins decide how hosts are reached and in what order. A CALLBACK plugin prints every line of output on this page. `ansible-doc -t lookup -l` lists one kind.",
      },
      {
        word: "-b",
        what: "Short for become. Run the module as root, using sudo.",
        without: "Without it you stay the `deploy` user and the install fails.",
      },
      {
        word: "-K",
        what: "Ask for the sudo password once, at the start. If sudo needs a password, every `-b` task fails with `Missing sudo password` until you add this; it is the most common first-run failure.",
        without:
          "`become_user: postgres` runs as a user other than root. PostgreSQL needs it, because its default local auth is `peer` and root is not a role it knows. MySQL and most managed databases take credentials instead. `become_method: doas` or `su` changes the tool. `ansible_become_password` in a vault file replaces `-K` for unattended runs.",
      },
    ],
    takeaway:
      "One module, its arguments and one host is the basic unit. Nothing is installed on web1 first; Ansible only needs SSH and Python there.",
  },
  {
    n: 3,
    title: "Write it down",
    lead: "Now put it in a file, a PLAYBOOK. A playbook is a list of plays. A play is a group of hosts and a list of tasks. A task is one module with its arguments, as on the command line above.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --limit web1",
        note: "run the file on one host",
      },
    ],
    keywords: [
      {
        word: "the YAML itself",
        what: "Two shapes cover nearly all of it. A line starting `- ` is a LIST item; `key: value` is a DICTIONARY entry. Indentation, in spaces only, sets nesting; a tab is a syntax error. Most first playbooks fail on YAML, not on Ansible.",
        without:
          'One more rule: a value that starts with `{{` must be quoted. Unquoted, the `{` opens a YAML mapping and the file will not parse: `name: "{{ pkg }}"`, never `name: {{ pkg }}`. In the middle of a value it is fine. `--syntax-check` catches it before anything connects.',
      },
      {
        word: "yes, no, on, off",
        what: 'All booleans in YAML: `yes`, `on` and `true` are true; `no`, `off` and `false` are false. So the word "no" becomes `False`, and so does Norway\'s country code. Quote it when you mean the word.',
        without:
          "`y` and `n` are not YAML booleans; they stay strings. They work as module arguments only because Ansible converts them. Write `true` and `false`, as `ansible-lint` and the docs do.",
      },
      {
        word: "- name:",
        what: "A label. The output prints it, `notify:` looks it up, and `--start-at-task` matches it, so from step 9 it matters.",
        without:
          "Without it the output shows the module name, which is much harder to read.",
      },
      {
        word: "ansible.builtin.package:",
        what: "The module's full name: namespace, collection, module. `ansible.builtin` ships with Ansible; others come from Galaxy. `package` is the generic one: it asks the host which package manager it has and uses `dnf` on Rocky or `apt` on Ubuntu, so one task covers both. `ansible.builtin.dnf` and `ansible.builtin.apt` are the specific ones; the simulation below shows the choice.",
      },
      {
        word: "state: present",
        what: "The state the host should end up in, not a command to run. That is what makes the next step work.",
      },
      {
        word: "hosts:",
        what: "Which machines to run on. A task cannot sit alone, so it goes in a play, and the play picks the targets.",
      },
      {
        word: "become:",
        what: "The same as `-b` in step 2. Set it once here and it applies to every task in the play.",
      },
      {
        word: "tasks:",
        what: "Everything below this runs in order, on every host the play picked.",
      },
      {
        word: "Gathering Facts",
        what: "A task you did not write. Every play starts by running `setup` on each host to collect facts: about 170 top-level keys, many nested. Step 7 uses one. To see them: `ansible -i inventory/hosts.ini web1 -m setup`, or `-a 'filter=ansible_os*'` to narrow it.",
        without:
          "That command prints `ansible_os_family`, while this page writes `ansible_facts.os_family`. Same fact: the flat `ansible_*` names are kept for compatibility, and `ansible_facts.*` is the current form. Prefer it. `gather_facts: false` turns gathering off, and anything that reads a fact then breaks.",
      },
    ],
    output: "one",
    takeaway:
      "A task is a module call with a label, inside a play. The file says what the command line said.",
  },
  {
    n: 4,
    title: "Run it twice",
    lead: "Run the same file again. Nginx is not installed twice: the module checks the host, finds nginx present, and reports `ok` instead of `changed`. This is idempotence, and it is why Ansible can run on a schedule or from CI safely.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --limit web1",
        note: "the same command, a second time",
      },
    ],
    output: "twice",
    keywords: [
      {
        word: "changed",
        what: "The module changed the host.",
      },
      {
        word: "ok",
        what: "The module ran, checked, and found nothing to do.",
      },
    ],
    takeaway:
      "Idempotent means running twice has the same effect as once. Most `state:` values are idempotent, but `state: reloaded` and `restarted` always act and always report `changed`, and `command` and `shell` are never idempotent on their own.",
  },
  {
    n: 5,
    title: "More than one machine",
    lead: "Remove `--limit`. The file already says `hosts: webservers`, so the same task now runs on three hosts and returns three different results.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml",
        note: "no --limit: every host in the group",
      },
    ],
    keywords: [
      {
        word: "hosts: webservers",
        what: "A group from the inventory. Ansible expands it to web1, web2 and web3, and runs every task on all of them.",
        without:
          "`--limit` narrows it from the command line without editing the file, as the last two steps did.",
      },
      {
        word: "web2 says ok",
        what: "Same task, different result: web2 already had nginx. A result describes the host, not the task.",
      },
      {
        word: "patterns",
        what: "`hosts:` and `--limit` both take a pattern, not only a group name: a wildcard, a union, a difference, an intersection.",
      },
    ],
    insets: [
      {
        title: "patterns for naming hosts",
        yaml: [
          "all                   every host in the inventory",
          "webservers            one group",
          "web1,db1              a list",
          "web*                  a wildcard",
          "webservers:dbservers  both groups, a union",
          "webservers:!web3      the group, except web3",
          "webservers:&prod      only those in both",
          "~web[1-2]             a regular expression",
        ],
        out: [
          "$ ansible-playbook site.yml --limit 'webservers:!web3'",
          "",
          "PLAY [Web tier] *************************",
          "ok: [web1]",
          "ok: [web2]",
        ],
        note: "Quote any pattern containing `!` or `&`, or the shell interprets it first. `--list-hosts` shows which hosts a pattern matches without running anything.",
      },
    ],
    output: "one",
    grid: true,
    takeaway:
      "One line picks the machines. Results differ because the machines differ.",
  },
  {
    n: 6,
    title: "More than one task",
    lead: "Add a second task. Tasks run top to bottom, and every host finishes a task before any host starts the next.",
    keywords: [
      {
        word: "state: started",
        what: "Running now.",
      },
      {
        word: "enabled: true",
        what: "Started again after a reboot. These are two separate checks, and one `changed` covers both.",
      },
    ],
    output: "one",
    grid: true,
    takeaway: "Tasks run in file order, each on every host.",
  },
  {
    n: 7,
    title: "Hosts differ",
    lead: "web3 runs Debian; the other two run Red Hat. Ansible knows from the gathered facts, so a task can have a condition, and the file can use a variable instead of a fixed number.",
    keywords: [
      {
        word: "vars:",
        what: "Names you set once and use below. Here, `nginx_port: 8080`.",
      },
      {
        word: "{{ nginx_port }}",
        what: "Jinja2. It is filled in on your machine before anything is sent; the host never sees the braces.",
      },
      {
        word: "| default",
        what: "A Jinja filter. `{{ app_root | default('/srv/app') }}` uses the variable if set, and the fallback if not. Others include `| length`, `| join`, `| to_json`, `| b64encode`.",
        without:
          "Without it, reading a variable nobody set fails the task with `undefined variable`.",
      },
      {
        word: "is defined",
        what: "A Jinja test, used in `when:`. `when: cert is defined`, `when: result is succeeded`, `when: path is file`. A test asks a question; a filter changes a value.",
      },
      {
        word: "inventory_hostname",
        what: "A magic variable, set by Ansible. `inventory_hostname` is this host's inventory name, `groups` holds every group and its members, `hostvars` reaches another host's variables, and `ansible_play_hosts_all` lists every host the play targets, so `ansible_play_hosts_all[0]` is the first one.",
      },
      {
        word: "lookup()",
        what: "Reads something from your machine while the template renders: `lookup('file', 'tls.key')`, `lookup('env', 'HOME')`, `lookup('password', ...)`.",
      },
      {
        word: 'mode: "0644"',
        what: "Always quote it. YAML reads a bare `0644` as octal, which happens to work, but a bare `644` as decimal 644, which is `0o1204`, a different mode with the sticky bit set. Only the quoted form is unambiguous.",
      },
      {
        word: "when:",
        what: "A condition, tested on your machine against the facts. If false, the task is skipped without connecting.",
        without:
          "Do not write `when: \"{{ x }} == 'y'\"`. `when:` is already a Jinja expression, so the braces add a second layer and break the comparison. Write bare names: `when: x == 'y'`. This is the most common mistake with conditionals.",
      },
      {
        word: "template:",
        what: "Renders a `.j2` file on your machine, compares it with the file on the host, and sends it only if they differ.",
      },
    ],
    insets: [
      {
        title: "inside site.conf.j2",
        yaml: [
          "server {",
          "    listen {{ nginx_port }};",
          "    server_name {{ inventory_hostname }};",
          "    root {{ app_root | default('/srv/app') }};",
          "",
          "{% if ansible_facts.os_family == 'Debian' %}",
          "    include /etc/nginx/mime.types;",
          "{% endif %}",
          "",
          "{% for host in groups['webservers'] %}",
          "    # peer {{ hostvars[host].ansible_facts.default_ipv4.address }}",
          "{% endfor %}",
          "}",
        ],
        out: [
          "# rendered for web3, which is Debian",
          "server {",
          "    listen 8080;",
          "    server_name web3;",
          "    root /srv/app;",
          "",
          "    include /etc/nginx/mime.types;",
          "",
          "    # peer 10.4.0.11",
          "    # peer 10.4.0.12",
          "    # peer 10.4.0.13",
          "}",
        ],
        note: "`{{ }}` inserts a value. `{% %}` is logic: the tag prints nothing, but its contents can. The three peer lines come from one `{% for %}`, and the `include` appears only because web3 is Debian. `| default(...)` is the most-used filter: `app_root` is set nowhere on this page, so without it the task would fail with `undefined variable`.",
      },
    ],
    output: "one",
    grid: true,
    takeaway:
      "Facts describe the host; variables describe what you want; `when:` connects them. One file, three different runs.",
  },
  {
    n: 8,
    title: "Repeat, capture, look",
    lead: "Things you will use often. This file does not need them, so they are shown separately rather than added to `site.yml`.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --limit web1 -v",
        note: "the same run, with every module's reply printed",
      },
      {
        text: 'changed: [web1] => {"changed": true, "rc": 0, "results": [...]}',
        out: true,
      },
    ],
    keywords: [
      {
        word: "stdout_callback",
        what: "Every `ok:`, `changed:` and `PLAY RECAP` is printed by a callback plugin, and you can change it. `stdout_callback = yaml` in `ansible.cfg` prints module results as readable YAML instead of one long JSON line, which makes failures much easier to read.",
        without:
          "`ANSIBLE_STDOUT_CALLBACK=yaml` does it for one run. `ansible-doc -t callback -l` lists the others: `minimal`, `oneline`, `json`, and the timing ones.",
      },
      {
        word: "-v",
        what: "Verbosity. `-v` prints each module's JSON reply, `-vv` adds the task's file and line, `-vvv` adds the SSH commands. The fastest way to see why something reported `changed`.",
      },
      {
        word: "environment:",
        what: "Environment variables for the task's process on the target, such as `http_proxy`, `PATH`, `JAVA_HOME`. Only this command sees them.",
      },
      {
        word: "creates:",
        what: "The simplest way to make `command` and `shell` idempotent. With `creates: /path` the command is not run when that path exists, and the task reports `ok`, not `skipped`. `removes:` is the reverse. `changed_when:` is another option; a command that is safe to repeat is better still.",
      },
      {
        word: "loop_control:",
        what: 'Tidies a loop. `label: "{{ item.name }}"` prints a short label instead of each item\'s whole dictionary, and `loop_var:` renames `item` so nested loops do not collide.',
      },
      {
        word: "set_fact",
        what: "Creates a variable during the run from values you already have. `register` captures a module's result; `set_fact` computes a value.",
        without:
          "It lasts for the rest of the run, not only the play: it is stored in the host's facts, so later plays see it. `cacheable: true` also stores it in the fact cache for the next run. It ranks near the top of precedence, above almost anything set in a file.",
      },
    ],
    insets: [
      {
        title: "loop: one task, many items",
        yaml: [
          "- name: Install the tools",
          "  ansible.builtin.package:",
          '    name: "{{ item }}"',
          "    state: present",
          "  loop:",
          "    - nginx",
          "    - curl",
          "    - jq",
          "",
          "- name: Add the users",
          "  ansible.builtin.user:",
          '    name: "{{ item.name }}"',
          '    groups: "{{ item.groups }}"',
          '  loop: "{{ app_users }}"',
          "  loop_control:",
          '    label: "{{ item.name }}"',
        ],
        out: [
          "TASK [Install the tools] ****************",
          "changed: [web1] => (item=nginx)",
          "ok: [web1] => (item=curl)",
          "changed: [web1] => (item=jq)",
        ],
        note: '`item` is the loop variable. The task reports once per item and counts as `changed` if any item changed. A registered loop holds `.results`, one entry per item, instead of the `.stdout` and `.rc` of a single task. Older playbooks use `with_items:`, which is nearly the same except that it flattens one level of nesting; with `loop`, a list of lists needs `loop: "{{ x | flatten(levels=1) }}"`.',
      },
      {
        title: "register and debug: see what came back",
        yaml: [
          "- name: Check the config",
          "  ansible.builtin.command: nginx -t",
          "  environment:",
          '    PATH: "/usr/local/sbin:{{ ansible_env.PATH }}"',
          "  register: result",
          "  changed_when: false",
          "",
          "- name: Show it",
          "  ansible.builtin.debug:",
          "    var: result.stdout",
        ],
        out: [
          "TASK [Show it] **************************",
          "ok: [web1] => {",
          '    "result.stdout": "syntax is ok"',
          "}",
        ],
        note: "`register` saves a module's full JSON reply in a variable. `debug` prints it and runs on your machine, so it costs nothing. `changed_when: false` stops a read-only command reporting `changed` every time.",
      },
      {
        title: "set_fact: compute a value",
        yaml: [
          "- name: Decide where the app lives",
          "  ansible.builtin.set_fact:",
          '    app_root: "/srv/{{ app_name }}-{{ release }}"',
          "    is_rhel: \"{{ ansible_facts.os_family == 'RedHat' }}\"",
          "",
          "- name: Use it",
          "  ansible.builtin.file:",
          '    path: "{{ app_root }}"',
          "    state: directory",
        ],
        out: [
          "TASK [Decide where the app lives] *******",
          "ok: [web1]",
          "",
          "TASK [Use it] ***************************",
          "changed: [web1]",
        ],
        note: "`set_fact` never reports `changed`, because it does nothing to the host. The variable lasts for the rest of the run on that host, so later plays see it, unlike `vars:`.",
      },
      {
        title: "command and shell: arbitrary commands",
        yaml: [
          "- name: command, with no shell or pipes (safest)",
          "  ansible.builtin.command: /srv/app/migrate --once",
          "  args:",
          "    creates: /srv/app/.migrated",
          "",
          "- name: shell, only for a pipe or a redirect",
          "  ansible.builtin.shell: >",
          "    pg_dump app | gzip > /backup/app-{{ today }}.sql.gz",
          "  args:",
          "    creates: /backup/app-{{ today }}.sql.gz",
          "",
          "- name: or decide for yourself what changed means",
          "  ansible.builtin.command: /usr/sbin/nginx -s reload",
          "  register: out",
          "  changed_when: out.rc == 0",
          "  failed_when: out.rc not in [0, 1]",
        ],
        out: [
          "# first run",
          "TASK [command, with no shell or pipes (safest)] *",
          "changed: [web1]",
          "",
          "# second run: the file exists, so it does not run",
          "TASK [command, with no shell or pipes (safest)] *",
          "ok: [web1]",
          "  msg: \"Did not run command since '/srv/app/.migrated' exists\"",
        ],
        note: "Neither module knows what your command does, so both report `changed` every time. `creates:` fixes that: the command is skipped when the path exists and the task reports `ok`. `removes:` is the reverse. `changed_when:` takes any Jinja expression, not only `false`. Prefer `command`: `shell` runs through `/bin/sh`, so variables in it risk injection.",
      },
      {
        title: "block: group and recover",
        yaml: [
          "- name: Try the fast path",
          "  block:",
          "    - ansible.builtin.command: /usr/local/bin/fastpath",
          "  rescue:",
          "    - ansible.builtin.command: /usr/local/bin/slowpath",
          "  always:",
          "    - ansible.builtin.file:",
          "        path: /tmp/lock",
          "        state: absent",
        ],
        out: [
          "TASK [command] **************************",
          "fatal: [web1]: FAILED! => { … }",
          "",
          "TASK [command] **************************",
          "changed: [web1]",
        ],
        note: "If a task inside `block` fails, Ansible runs `rescue` instead of dropping the host from the play. `always` runs either way.",
      },
    ],
    takeaway:
      "`loop` repeats, `register` saves, `debug` prints, `block` recovers. With `-v`, that is enough to debug most runs.",
  },
  {
    n: 9,
    title: "React to a change",
    lead: "Nginx needs a reload when its config changes, and only then. A handler is a task that runs only when another task notifies it, once, at the end of the play.",
    keywords: [
      {
        word: "handlers:",
        what: "Tasks that run only when notified. They sit next to `tasks:` in the play.",
      },
      {
        word: "force_handlers",
        what: "A failure before handlers run discards the queue: the config changed, the reload never ran, and nginx still serves the old config. `force_handlers: true` on the play, or `--force-handlers`, runs them anyway.",
      },
      {
        word: "listen:",
        what: "Lets one `notify:` trigger several handlers. Give each handler `listen: restart web stack` and notify that string instead of a task name. Roles use this to expose handlers without exposing their names.",
      },
      {
        word: "notify: Reload nginx",
        what: "Queues the handler by name, only if this task reported `changed`.",
        without:
          "A task that reports `ok` notifies nothing. web3's config already matched, so web3 does not reload.",
      },
    ],
    output: "one",
    grid: true,
    insets: [
      {
        title: "when the end of the play is too late",
        yaml: [
          "- name: Write the site config",
          "  ansible.builtin.template:",
          "    src: site.conf.j2",
          "    dest: /etc/nginx/conf.d/site.conf",
          "  notify: Reload nginx",
          "",
          "- name: Apply the queued handlers now",
          "  ansible.builtin.meta: flush_handlers",
          "",
          "",
          "# one notify, two handlers: notify the TOPIC, not a name",
          "tasks:",
          "  - name: Write the site config",
          "    ansible.builtin.template:",
          "      src: site.conf.j2",
          "      dest: /etc/nginx/conf.d/site.conf",
          "    notify: restart web stack",
          "",
          "handlers:",
          "  - name: Reload nginx",
          "    ansible.builtin.service:",
          "      name: nginx",
          "      state: reloaded",
          "    listen: restart web stack",
          "  - name: Reload the cache",
          "    ansible.builtin.service:",
          "      name: varnish",
          "      state: restarted",
          "    listen: restart web stack",
          "",
          "- name: Check the site answers on the new port",
          "  ansible.builtin.uri:",
          "    url: http://localhost:8080/health",
        ],
        out: [
          "RUNNING HANDLER [Reload nginx] *********",
          "changed: [web1]",
          "",
          "TASK [Check the site answers on the new port] *",
          "ok: [web1]",
          "",
          "# and from the topic, both of them:",
          "RUNNING HANDLER [Reload nginx] *********",
          "changed: [web1]",
          "RUNNING HANDLER [Reload the cache] *****",
          "changed: [web1]",
        ],
        note: "`meta: flush_handlers` runs queued handlers at that point instead of at the end of the play. Without it, the health check below runs against the old config and passes for the wrong reason. `serial` also runs handlers at the end of each batch, which is what makes a rolling restart work.",
      },
    ],
    takeaway:
      "A handler runs only when something changed, once per host, at the end of the play or at `meta: flush_handlers`.",
  },
  {
    n: 10,
    title: "A second play, and running it for real",
    lead: "The database is a different group with different work, so it gets its own play. Plays run in order. That completes the file; these are the commands to run it.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml",
        note: "run the whole file",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --check --diff",
        note: "change nothing; show what would change, with diffs",
      },
      {
        text: "--- before: /etc/nginx/conf.d/site.conf\n+++ after: /etc/nginx/conf.d/site.conf\n@@ -1,4 +1,4 @@\n-    listen 80;\n+    listen 8080;",
        out: true,
      },
      {
        text: "ansible-galaxy collection install community.postgresql ansible.posix",
        note: "only needed if you installed `ansible-core`; the `ansible` package from step 2 already bundles both",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --limit web1",
        note: "run on one host out of the group",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --tags nginx",
        note: "only tasks tagged nginx; nothing here is tagged until step 13",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --start-at-task 'Open the port'",
        note: "resume after a failure without redoing the slow part",
      },
      {
        text: "ansible-playbook site.yml --syntax-check",
        note: "check that the YAML parses; runs nothing",
      },
      {
        text: "ansible-playbook site.yml --list-tasks --list-hosts",
        note: "list what would run, and where, without running it",
      },
      {
        text: "ansible-lint site.yml",
        note: "a separate tool that flags legal but risky code",
      },
      {
        text: "ansible-config dump --only-changed",
        note: "settings changed from their defaults, and where each was set",
      },
      {
        text: "# put `inventory = inventory/hosts.ini` in ansible.cfg",
        note: "set the inventory once instead of typing -i every time",
        out: true,
      },
      {
        text: "ansible-pull -U https://git.example.net/cfg.git site.yml",
        note: "the reverse: each host clones the repo and runs it on itself from cron, with no control node. This scales to thousands of hosts",
      },
      {
        text: "ansible-navigator run site.yml --execution-environment-image …",
        note: "run inside a container image that pins Ansible, the collections and Python (an execution environment), so CI and your laptop match",
      },
      {
        text: "ansible-doc ansible.builtin.service",
        note: "every argument a module takes, with examples, offline",
      },
    ],
    keywords: [
      {
        word: "--check",
        what: "A dry run. Modules that do not declare `supports_check_mode` are skipped, and many collection modules do not. `command` and `shell` declare it, but skip themselves unless `creates:` or `removes:` gives them something to check.",
      },
      {
        word: "--limit",
        what: "Runs on fewer hosts without editing the inventory. Try this first when something goes wrong.",
      },
    ],
    output: "one",
    grid: true,
  },
  {
    n: 11,
    title: "Secrets",
    lead: "A real playbook needs passwords, API tokens and private keys, which cannot go in a committed file. Ansible Vault encrypts a file in place, and playbooks read it as usual.",
    shell: [
      {
        text: "ansible-vault create group_vars/prod/vault.yml",
        note: "opens your editor; saves the file encrypted",
      },
      {
        text: "ansible-vault edit group_vars/prod/vault.yml",
        note: "decrypt, edit, re-encrypt, in one step",
      },
      {
        text: "ansible-vault encrypt_string 's3cret' --name db_password",
        note: "encrypt one value, to paste into an ordinary vars file",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --ask-vault-pass",
        note: "ask for the password when the run starts",
      },
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml \\\n    --vault-password-file ~/.vault-pass",
        note: "or read it from a file, for CI",
      },
      {
        text: "ansible-playbook site.yml \\\n    --vault-id dev@prompt --vault-id prod@~/.prod-pass",
        note: "two passwords at once, each with a label",
      },
    ],
    keywords: [
      {
        word: "ansible-vault",
        what: "Encrypts a whole file with a password. The file stays in git as ciphertext; Ansible decrypts it in memory when loading variables.",
      },
      {
        word: "vars_files:",
        what: "Loads variables from files at the start of the play. Files under `group_vars/` and `host_vars/` are already loaded for you, so this is for vault files kept anywhere else.",
        without:
          "Do not point it at a `group_vars/` file: it would load twice, apply to every host in the play instead of the group, and move from precedence level 7 to 14, above `host_vars/`.",
      },
      {
        word: "encrypt_string",
        what: "Encrypts a single value instead of a whole file. The output pastes into a normal vars file, so the rest of the file stays readable in a diff.",
      },
      {
        word: "--vault-id",
        what: "Several vault passwords at once, each labelled: `--vault-id dev@prompt --vault-id prod@~/.prod-pass`. Developers can hold the dev key without the production one.",
      },
      {
        word: "vars_prompt:",
        what: "Asks for a value when the run starts instead of storing it. Fine for a one-off password; useless in CI, where nobody can type.",
      },
      {
        word: "no_log: true",
        what: "Stops a task printing its arguments and result. Otherwise a password passed to a module appears in the output and in anything that captures it.",
        without:
          "Without it, `-v` and most CI logs will show the secret in full.",
      },
    ],
    insets: [
      {
        title: "the encrypted file, and how it is used",
        yaml: [
          "# group_vars/prod/vault.yml, on disk",
          "$ANSIBLE_VAULT;1.1;AES256",
          "66383439383437643533...",
          "",
          "# group_vars/prod/vars.yml, in the clear",
          'db_password: "{{ vault_db_password }}"',
          "",
          "# a vault file OUTSIDE group_vars needs loading by hand",
          "vars_files:",
          "  - secrets/db.yml",
          "",
          "# or ask for it, once, at the start of the run",
          "vars_prompt:",
          "  - name: db_password",
          "    prompt: Database password",
          "    private: true",
          "",
          "# and in a task",
          "- name: Set the database password",
          "  community.postgresql.postgresql_user:",
          "    name: app",
          '    password: "{{ db_password }}"',
          "  no_log: true",
        ],
        out: [
          "TASK [Set the database password] ********",
          'ok: [db1] => {"censored": "the output has been hidden',
          '  due to the fact that no_log is set for this task"}',
        ],
        note: "The usual pattern: keep the secret in the vault file under a `vault_` name, and point a plain variable at it. Then `vars.yml` shows what is set without decrypting anything.",
      },
    ],
  },
  {
    n: 12,
    title: "Reuse: roles",
    lead: "Copying tasks between playbooks does not scale. A ROLE is a folder with a fixed layout, and Ansible loads its parts by name. The folder layout is drawn further down; this step covers what goes in it and how a play uses it.",
    shell: [
      {
        text: "ansible-galaxy init roles/webserver",
        note: "create the folder layout",
      },
      {
        text: "ansible-galaxy install -r requirements.yml",
        note: "fetch roles and collections other people wrote",
      },
      {
        text: "ansible-galaxy collection list",
        note: "what is installed, and which version",
      },
      {
        text: "ansible-galaxy collection install community.general:==8.6.0",
        note: "an exact version; they land in ~/.ansible/collections",
      },
      {
        text: "# a collections/ folder beside the playbook is searched first",
        note: "so a repository pins its own versions without touching your home directory",
        out: true,
      },
    ],
    keywords: [
      {
        word: "roles:",
        what: "Run these roles before the play's own tasks. Each one brings its own tasks, handlers, templates and defaults.",
      },
      {
        word: "import_playbook",
        what: "Combines whole playbooks: a `site.yml` containing only `- import_playbook: webservers.yml` and `- import_playbook: dbservers.yml`. Most repositories use this layout: one file per tier and one that runs them all.",
      },
      {
        word: "import_tasks / include_tasks",
        what: "Splits a long playbook across files without a role. `import_tasks: web.yml` is read when the playbook is parsed; `include_tasks:` is read when the play reaches it, so its filename can be a variable. The same static/dynamic split as the role pair below.",
      },
      {
        word: "import_role",
        what: "Static. The tasks are read when the playbook is parsed, so `--tags` and `--list-tasks` can see them. The role name cannot be a variable.",
      },
      {
        word: "meta/argument_specs.yml",
        what: "Declares a role's inputs: which variables are required, their types and defaults. Ansible validates them before the role's first task, so a missing variable fails at once with a clear message instead of midway as `undefined`.",
        without:
          "`meta/main.yml` accepts a spec too, and `argument_specs.yml` wins when both exist. Use the separate file: the `meta/main.yml` form does not work before ansible-core 2.11.",
      },
      {
        word: "two groups, one variable",
        what: "Precedence decides which level wins, not which group wins when a host is in several. Groups have their own order: `all` lowest, then parent groups, then child groups, then the host. So `webservers` beats `prod` because `[prod:children]` makes `prod` its parent, not because of alphabetical order.",
        without:
          "Alphabetical order only breaks ties between groups at the same level. `ansible_group_priority` overrides the tie-break, and only works in the inventory itself; in `group_vars/` it is silently ignored. When two groups set a dictionary, the winner replaces it instead of merging. Use the `combine` filter for that variable, not the discouraged global `hash_behaviour = merge`.",
      },
      {
        word: "pre_tasks / post_tasks",
        what: "Roles run between them: `pre_tasks`, then `roles:`, then `tasks:`, then `post_tasks`. Handlers run three times: after `pre_tasks`, after roles and tasks together, and after `post_tasks`. Not between roles and tasks.",
      },
      {
        word: "collections:",
        what: "Lists collections to search, so tasks can say `postgresql_db` instead of `community.postgresql.postgresql_db`. Convenient, but the full name is safer.",
      },
      {
        word: "module_defaults:",
        what: "Sets an argument once for every call of a module in the play, typically cloud credentials, instead of repeating them on twenty tasks.",
      },
      {
        word: "include_role",
        what: "Dynamic. The tasks are read when the play reaches that line, so the role name can be a variable or sit in a loop. Tags do not reach inside.",
        without:
          "The same static/dynamic split applies to `import_tasks` and `include_tasks`.",
      },
    ],
    insets: [
      {
        title: "what is actually inside one",
        yaml: [
          "# roles/webserver/defaults/main.yml",
          "nginx_port: 80          # the knob, overridable",
          "",
          "# roles/webserver/tasks/main.yml",
          "- name: Install nginx",
          "  ansible.builtin.package:",
          "    name: nginx",
          "    state: present",
          "",
          "- name: Write the site config",
          "  ansible.builtin.template:",
          "    src: site.conf.j2   # found without a path",
          "    dest: /etc/nginx/conf.d/site.conf",
          "  notify: Reload nginx",
          "",
          "# roles/webserver/handlers/main.yml",
          "- name: Reload nginx",
          "  ansible.builtin.service:",
          "    name: nginx",
          "    state: reloaded",
          "",
          "# roles/webserver/meta/argument_specs.yml",
          "argument_specs:",
          "  main:",
          "    options:",
          "      nginx_port:",
          "        type: int",
          "        required: true",
          "",
          "# site.yml: one file per tier, and one to run them all",
          "- import_playbook: webservers.yml",
          "- import_playbook: dbservers.yml",
          "",
          "# requirements.yml: roles and collections from Galaxy",
          "roles:",
          "  - name: geerlingguy.postgresql",
          "    version: 3.5.2",
          "collections:",
          "  - name: community.postgresql",
          '    version: ">=3.4.0,<4.0.0"',
        ],
        out: [
          "TASK [webserver : Install nginx] ********",
          "changed: [web1]",
          "",
          "RUNNING HANDLER [webserver : Reload nginx] *",
          "changed: [web1]",
        ],
        note: "The same tasks you already wrote, moved into files with names Ansible knows. `src: site.conf.j2` needs no path because `templates/` is searched automatically, and the handler is found because it is in `handlers/main.yml`.",
      },
      {
        title: "three ways to use the same role",
        yaml: [
          "- name: Web tier",
          "  hosts: webservers",
          "  collections:",
          "    - community.postgresql",
          "  module_defaults:",
          "    ansible.builtin.uri:",
          "      timeout: 30",
          "  roles:",
          "    - webserver",
          "",
          "    - role: webserver",
          "      nginx_port: 8080",
          "",
          "  tasks:",
          "    - ansible.builtin.import_role:",
          "        name: webserver",
          "",
          "    - ansible.builtin.include_role:",
          '        name: "{{ tier }}_role"',
        ],
        out: [
          "TASK [webserver : Install nginx] ********",
          "changed: [web1]",
          "",
          "TASK [webserver : Write the site config] *",
          "changed: [web1]",
        ],
        note: "Task names are prefixed with the role, which shows where a task came from. A value passed next to `role:` is a role parameter, which ranks near the top of precedence.",
      },
    ],
  },
  {
    n: 13,
    title: "Rolling it out safely",
    lead: "Three hosts are fine. With three hundred behind a load balancer, you do not want all of them restarting nginx at once. These settings control that, and what counts as a failure.",
    keywords: [
      {
        word: "serial: 1",
        what: 'Runs the whole play on one host at a time before moving to the next: a rolling deploy. `serial: "25%"` also works, and a list like `[1, 5, 10]` ramps up.',
      },
      {
        word: "tags:",
        what: "Labels on tasks or roles. `--tags nginx` runs only those; `--skip-tags slow` runs everything else.",
      },
      {
        word: "always / never",
        what: "Two tag names with special meaning. A task tagged `always` runs whatever `--tags` you pass, which suits a task that sets variables others need. A task tagged `never` runs only when its tag is requested.",
        without:
          "`--list-tags` prints every tag in the playbook, and `apply:` pushes tags down into an `include_role` that would not otherwise inherit them.",
      },
      {
        word: "failed_when:",
        what: "Decides what counts as a failure. An exit code of 2 is not always an error, and 0 is not always success.",
      },
      {
        word: "any_errors_fatal: true",
        what: "If any host fails, stop the play on every host. Otherwise the failed host drops out and the rest continue.",
      },
      {
        word: "run_once: true",
        what: "Runs this task on one host per batch. With `serial: 1` every host is its own batch, so a `run_once` task runs on every host.",
        without:
          "To run something exactly once regardless of `serial`, use a condition instead: `when: inventory_hostname == ansible_play_hosts_all[0]`.",
      },
      {
        word: "delegate_to:",
        what: "Runs this task on another machine, with the current host's variables. Usually used to take a host out of a load balancer.",
      },
      {
        word: "ignore_errors: true",
        what: "Continue even if this task fails. The task still shows `failed`; the host stays in the play.",
        without:
          "Use `failed_when` first. `ignore_errors` hides every failure, including ones you need to see.",
      },
      {
        word: "until:",
        what: "Retries a task until a condition holds. With `retries` and `delay`, this waits for a service to come up instead of guessing with a sleep.",
      },
      {
        word: "async:",
        what: "Starts a long task without holding the connection open. `poll: 0` returns immediately, and a later `async_status` task collects the result. This lets an hour-long job survive an SSH timeout.",
      },
    ],
    insets: [
      {
        title: "a rolling deploy, one host at a time",
        yaml: [
          "- name: Web tier",
          "  hosts: webservers",
          "  serial: 1",
          "  any_errors_fatal: true",
          "  tasks:",
          "    - name: Take it out of the pool",
          "      ansible.builtin.uri:",
          "        url: http://lb/drain/{{ inventory_hostname }}",
          "      delegate_to: localhost",
          "      tags: [deploy]",
          "",
          "    - name: Work out the release path",
          "      ansible.builtin.set_fact:",
          '        release_dir: "/srv/app/{{ build_sha }}"',
          "      tags: [always]",
          "",
          "    - name: Migrate the database",
          "      ansible.builtin.command: /srv/app/migrate",
          "      when: inventory_hostname == ansible_play_hosts_all[0]",
          "      register: out",
          "      failed_when: out.rc not in [0, 2]",
        ],
        out: [
          "PLAY [Web tier] *************************",
          "TASK [Take it out of the pool] **********",
          "changed: [web1]",
          "",
          "PLAY [Web tier] *************************",
          "TASK [Take it out of the pool] **********",
          "changed: [web2]",
        ],
        note: "With `serial: 1` the whole play repeats once per batch, so the PLAY banner appears for each host; the banner does not name the host, only the task lines do. The migration does not use `run_once`: under `serial: 1` every host is a batch, so it would have migrated the database once per machine. The `when:` condition works with `serial`.",
      },
      {
        title: "waiting, and deciding what counts as broken",
        yaml: [
          "- name: Wait for the port to answer",
          "  ansible.builtin.uri:",
          "    url: http://localhost:8080/health",
          "  register: health",
          "  until: health.status == 200",
          "  retries: 10",
          "  delay: 3",
          "",
          "- name: Tidy up, and never mind if it fails",
          "  ansible.builtin.command: /srv/app/cleanup",
          "  ignore_errors: true",
          "",
          "- name: Reindex, which takes an hour",
          "  ansible.builtin.command: /srv/app/reindex",
          "  async: 3600",
          "  poll: 0",
        ],
        out: [
          "TASK [Wait for the port to answer] ******",
          "FAILED - RETRYING: [web1]: Wait for the port to answer (9 retries left).",
          "FAILED - RETRYING: [web1]: Wait for the port to answer (8 retries left).",
          "ok: [web1]",
          "",
          "TASK [Tidy up, and never mind if it fails] *",
          "fatal: [web1]: FAILED! => {...}",
          "...ignoring",
        ],
        note: "`until` needs `register`, because the condition reads the variable the task just set. Ten retries three seconds apart wait up to thirty seconds, unlike `sleep 30`, which always waits the full time even when it is not enough.",
      },
    ],
    takeaway:
      "`serial` sets how many hosts at once, `tags` which tasks run, and `failed_when` and `any_errors_fatal` what stops the run.",
  },
  {
    n: 14,
    title: "When it fails",
    lead: "So far everything worked. When a task fails, Ansible prints one JSON object, and three of its keys answer most questions.",
    shell: [
      {
        text: "ansible-playbook -i inventory/hosts.ini site.yml --limit web1",
        note: "the same run, on a host where nginx is not in the repositories",
      },
    ],
    keywords: [
      {
        word: "msg",
        what: "Ansible's summary of what went wrong. Read it first.",
      },
      {
        word: "stderr / stdout",
        what: "What the command printed. `command` and `shell` failures appear here, not in `msg`; `stderr_lines` is the same split into lines, which is easier to read.",
      },
      {
        word: "rc",
        what: "The exit status. `rc: 0` with a failure means Ansible decided it failed, so look at your own `failed_when`.",
      },
      {
        word: "ansible.builtin.assert",
        what: "Fails on purpose before damage is done. `assert` checks a condition and stops with your message; `fail` stops unconditionally. Better than finding out halfway through a rolling deploy.",
      },
    ],
    insets: [
      {
        title: "what a failure actually looks like",
        yaml: [
          "TASK [Install nginx] ********************",
          "fatal: [web1]: FAILED! => {",
          '    "changed": false,',
          '    "msg": "No package nginx available.",',
          '    "rc": 1,',
          '    "results": []',
          "}",
          "",
          "PLAY RECAP ******************************",
          "web1    : ok=1  changed=0  unreachable=0  failed=1",
          "          skipped=0  rescued=0  ignored=0",
        ],
        out: [
          "# the same task, with a shell command instead",
          "fatal: [web1]: FAILED! => {",
          '    "changed": true,',
          '    "cmd": "/srv/app/migrate",',
          '    "rc": 2,',
          '    "stderr_lines": [',
          '        "could not connect to database"',
          "    ],",
          '    "stdout_lines": []',
          "}",
        ],
        note: "A module failure puts its reason in `msg`. A `command` or `shell` failure puts it in `stderr_lines`, and `msg` only says the command returned non-zero, which is why Ansible errors often look empty. Note `changed: true` on the second: it ran, changed something, then failed.",
      },
      {
        title: "fail before you break something",
        yaml: [
          "- name: Refuse to deploy a dirty build",
          "  ansible.builtin.assert:",
          "    that:",
          "      - build_sha is defined",
          "      - app_env in ['staging', 'prod']",
          '    fail_msg: "build_sha and a known app_env are required"',
          "",
          "- name: Not on a Friday",
          "  ansible.builtin.fail:",
          '    msg: "deploys are blocked today"',
          "  when: ansible_facts.date_time.weekday == 'Friday'",
        ],
        out: [
          "TASK [Refuse to deploy a dirty build] ***",
          "fatal: [web1]: FAILED! => {",
          '    "assertion": "build_sha is defined",',
          '    "msg": "build_sha and a known app_env are required"',
          "}",
        ],
        note: "`assert` prints which condition failed, unlike a `when:` that silently skips. A failing host leaves the play; the others continue unless `any_errors_fatal` is set.",
      },
    ],
    takeaway:
      "`msg` for module failures, `stderr_lines` for command failures, `rc` for the exit status. `assert` stops a run before it does damage.",
  },
];

/** the last step, so the page and the tests agree on where the guide ends */
export const LAST_STEP = STEPS[STEPS.length - 1].n;

/** every host the guide ever names, in the order it meets them */
export const GUIDE_HOSTS = HOSTS.filter(h => h.id !== "control").map(h => h.id);
