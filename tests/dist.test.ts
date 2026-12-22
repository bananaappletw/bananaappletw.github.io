import { describe, it, expect, beforeAll } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Assertions about the built site, not about the source.
 *
 * Everything here is a bug that shipped once and could not be seen from the
 * source at all — the font the browser actually fetched, the bundle a post
 * actually loaded, the URL a reader actually landed on. Each was found by
 * measuring `dist/`, so each is checked against `dist/`.
 *
 * This file needs a build, so it is excluded from `npm test` and run by
 * `npm run test:dist` after `npm run build`.
 */

const DIST = "dist";
const POST = join(DIST, "posts/opsec/index.html");

beforeAll(() => {
  if (!existsSync(POST)) {
    throw new Error(
      "dist/ is missing or stale — run `npm run build` before `npm run test:dist`",
    );
  }
});

const page = () => readFileSync(POST, "utf8");

/** the text a reader actually sees, with the markup taken out */
const readable = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");

describe("fonts", () => {
  it("links no TrueType to the browser", () => {
    // Astro emits one @font-face per format. The woff2 blocks carry a
    // unicode-range and the TrueType ones do not, so declared together under
    // the same family the TTF wins every Latin codepoint AND comes last: the
    // page was fetching 378KB of TTF and none of the 15KB woff2. TrueType is
    // for satori at build time and lives under its own --font-og variable.
    const ttf = page().match(/\/_astro\/fonts\/[a-z0-9]+\.ttf/g) ?? [];
    expect(ttf, `TrueType linked from a page: ${ttf.join(", ")}`).toEqual([]);
  });

  it("links woff2", () => {
    expect(page()).toMatch(/\/_astro\/fonts\/[a-z0-9]+\.woff2/);
  });
});

describe("diagrams", () => {
  const withDiagram = join(DIST, "posts/aws-resource-hierarchy/index.html");

  it("does not ship mermaid to a post that has none", () => {
    // Astro bundles page scripts per ROUTE, so a static `import mermaid` in a
    // component put mermaid and d3 — 257KB — into the entry every post loads.
    const srcs = page().match(/src="(\/_astro\/[^"]+\.js)"/g) ?? [];
    for (const tag of srcs) {
      const file = tag.slice(6, -1);
      const js = readFileSync(join(DIST, file), "utf8");
      expect(
        js.includes("flowchart-elk") || js.includes("mermaid version"),
        `${file} carries mermaid`,
      ).toBe(false);
    }
  });

  it("keeps the arrows in a diagram's source", () => {
    // A diagram written as raw <div class="mermaid"> has its contents read as
    // markdown text, and smartypants rewrites every `-->` into an em dash.
    // `graph LR\nA —> B` is not a graph, and all three diagrams rendered
    // mermaid's "Syntax error in text" bomb in production.
    const html = readFileSync(withDiagram, "utf8");
    expect(html).toContain('class="mermaid"');
    const block = html.slice(html.indexOf('class="mermaid"'));
    expect(block.slice(0, 400)).toContain("--&gt;");
    expect(block.slice(0, 400)).not.toContain("—");
  });
});

describe("urls", () => {
  const pairs = [
    ...readFileSync("src/redirects.ts", "utf8").matchAll(
      /"([^"]+)":\s*"([^"]+)"/g,
    ),
  ].map(m => [m[1], m[2]] as const);

  const resolves = (path: string) =>
    existsSync(join(DIST, path)) ||
    existsSync(join(DIST, path, "index.html")) ||
    existsSync(join(DIST, path.replace(/\/$/, ""), "index.html"));

  it("has redirects to check", () => {
    expect(pairs.length).toBeGreaterThan(50);
  });

  it("emits a page for every old URL", () => {
    const missing = pairs.filter(([from]) => !resolves(from));
    expect(missing.map(([f]) => f)).toEqual([]);
  });

  it("points every redirect at something that exists", () => {
    // A redirect to a 404 is not a redirect. Six tag pages failed this on the
    // first pass, because the migration collapsed those tags into `archive`.
    const dangling = pairs.filter(([, to]) => !resolves(to));
    expect(dangling.map(([f, t]) => `${f} -> ${t}`)).toEqual([]);
  });
});

describe("llms.txt", () => {
  it("lists every published post", () => {
    const txt = readFileSync(join(DIST, "llms.txt"), "utf8");
    const listed = (txt.match(/^- \[.+?\]\(https?:\/\/\S+\/posts\//gm) ?? [])
      .length;
    const built = readdirSync(join(DIST, "posts"), {
      withFileTypes: true,
    }).filter(e => e.isDirectory() && !/^\d+$/.test(e.name)).length;
    expect(listed).toBe(built);
  });
});

describe("/ansible covers Ansible's own documented topics", () => {
  /**
   * The page exists to teach Ansible, and "teaches Ansible" is not something
   * the other tests can see: they check the simulation's arithmetic, not its
   * syllabus.
   *
   * The list below is NOT this repository's opinion of what matters. Every
   * entry is a chapter or sub-chapter of Ansible's own documentation, taken
   * from the seven user-facing guides, so the standard is theirs and anyone
   * can re-derive it:
   *
   *   docs.ansible.com/ansible/latest/getting_started/index.html
   *   docs.ansible.com/ansible/latest/playbook_guide/index.html
   *   docs.ansible.com/ansible/latest/inventory_guide/index.html
   *   docs.ansible.com/ansible/latest/command_guide/index.html
   *   docs.ansible.com/ansible/latest/vault_guide/index.html
   *   docs.ansible.com/ansible/latest/collections_guide/index.html
   *   docs.ansible.com/ansible/latest/module_plugin_guide/index.html
   *   docs.ansible.com/ansible/latest/tips_tricks/index.html
   *
   * Every chapter of those guides is in one of the two lists here: COVERED,
   * which is asserted, or OMITTED, which carries the reason beside it. An
   * omission with a reason is a decision; an omission nobody writes down is
   * an oversight, and keeping both lists in one place is what stops the
   * second from being mistaken for the first.
   *
   * Each covered row carries a PHRASE OF THE PAGE'S OWN EXPLANATION, and the
   * optional third column is the literal a reader must also see. That split
   * is the point of the file. A list of keywords proves nothing: `set_fact`,
   * `ignore_errors` and `vars_prompt` once passed a keyword check while
   * being nothing but rows in the precedence table, and `ControlPersist`
   * passed on an `ssh_args` line whose only explanation was inside a panel
   * you had to click. A chapter is covered here when the page says something
   * about it in a sentence, and the first test below refuses any row whose
   * phrase is short enough to be a mention.
   *
   * It reads the BUILT page, because a concept explained in a source comment
   * is explained to nobody. Two readings of it are used: everything the page
   * renders, panels included, and `standing` — what is on screen before the
   * reader clicks anything. CORE is held to the stricter one.
   */
  const html = readFileSync(join(DIST, "ansible", "index.html"), "utf8");
  const text = readable(html);
  const standing = readable(html.replace(/<script[\s\S]*?<\/script>/g, " "));

  /** [the docs' chapter, a phrase of the page's explanation, a literal shown] */
  const COVERED: [string, string, string?][] = [
    [
      "Introduction to Ansible",
      "Ansible runs that list of steps, written in a file, on all four",
      "control node",
    ],
    [
      "Start automating with Ansible",
      "check that SSH works and Python is there",
      "ansible -i inventory",
    ],
    [
      "Building an inventory",
      "The file that lists your machines and their names",
      "inventory/hosts.ini",
    ],
    ["Creating a playbook", "A playbook is a list of plays"],
    [
      "Ansible concepts: managed node",
      "Ansible only needs SSH and Python there",
      "only needs SSH",
    ],
    [
      "Playbook syntax",
      "Most first playbooks fail on YAML, not on Ansible",
      "PLAY [Web tier]",
    ],
    [
      "Playbook execution",
      "Tasks run top to bottom, and every host finishes a task before any",
    ],
    ["Verifying playbooks", "check that the YAML parses", "--syntax-check"],
    ["Templating (Jinja2)", "the host never sees the braces"],
    [
      "Using filters to manipulate data",
      "{{ app_root | default('/srv/app') }} uses the variable if set, and",
      "A Jinja filter",
    ],
    [
      "Tests",
      "A test asks a question; a filter changes a value",
      "A Jinja test",
    ],
    [
      "Lookups",
      "Reads something from your machine while the template renders",
      "lookup(",
    ],
    [
      "Loops",
      "The task reports once per item and counts as changed if any item",
      "item is the loop variable",
    ],
    [
      "Delegation and local actions",
      "Runs this task on another machine, with the current host's variables",
    ],
    ["Conditionals", "If false, the task is skipped without connecting"],
    ["Blocks", "runs rescue instead of dropping the host"],
    [
      "Handlers: running operations on change",
      "Queues the handler by name, only if this task reported changed",
      "Queues the handler by name",
    ],
    ["Error handling in playbooks", "Decides what counts as a failure"],
    ["Setting the remote environment", "Environment variables for the task"],
    ["Reusing Ansible artifacts", "The role name cannot be a variable"],
    [
      "Roles",
      "Each one brings its own tasks, handlers, templates and defaults",
      "Run these roles before",
    ],
    [
      "Module defaults",
      "Sets an argument once for every call of a module in the play",
      "Sets an argument once for every call of a module in the play",
    ],
    [
      "Interactive input: prompts",
      "Asks for a value when the run starts instead of storing it",
    ],
    ["Using variables", "Names you set once and use below"],
    [
      "Variable precedence",
      "When two set the same name, the higher wins",
      "22 levels, lowest first",
    ],
    [
      "Discovering variables: facts",
      "Every play starts by running setup on each host to collect facts",
      "170 top-level keys",
    ],
    [
      "Discovering variables: magic variables",
      "A magic variable, set by Ansible",
      "A magic variable",
    ],
    [
      "Rolling upgrades",
      "Runs the whole play on one host at a time before moving to the next",
    ],
    [
      "Validating tasks: check mode and diff mode",
      "every module is asked what it would do, and nothing changes",
      "A dry run",
    ],
    [
      "Understanding privilege escalation: become",
      "Run the module as root, using sudo",
      "Short for become",
    ],
    [
      "Tags",
      "runs only those; --skip-tags slow runs everything else",
      "Labels on tasks or roles",
    ],
    [
      "Executing playbooks for troubleshooting",
      "The fastest way to see why something reported changed",
      "-vvv adds the SSH commands",
    ],
    [
      "Debugging tasks",
      "debug prints it and runs on your machine, so it costs nothing",
      "ansible.builtin.debug",
    ],
    [
      "Asynchronous actions and polling",
      "This lets an hour-long job survive an SSH timeout",
      "Starts a long task without holding the connection open",
    ],
    [
      "Controlling playbook execution: strategies",
      "linear makes every host wait",
    ],
    [
      "Inventory basics: formats, hosts, and groups",
      "a group whose members are groups",
      "prod:children",
    ],
    [
      "Passing multiple inventory sources",
      "can be given more than once, or pointed at a directory",
      "can be given more than once",
    ],
    [
      "Organizing inventory in a directory",
      "and Ansible merges everything in it, so production and staging can be",
      "or pointed at a",
    ],
    [
      "Defining variables in INI format",
      "the same thing as hosts.yml",
      "[all:vars]",
    ],
    [
      "Assigning a variable to one machine: host variables",
      "A host beats its group, always",
      "host_vars",
    ],
    [
      "Assigning a variable to many machines: group variables",
      "Every group can have a group_vars",
      "group_vars",
    ],
    [
      "Inventory setup examples",
      "settings; found here only because this is where you run from",
      "where the files live",
    ],
    [
      "Working with dynamic inventory",
      "asks the provider what exists and builds the groups from tags",
      "inventory plugin",
    ],
    [
      "Patterns: targeting hosts and groups",
      "take a pattern, not only a group name",
      "webservers:!web3",
    ],
    [
      "Implicit localhost",
      "reachable without appearing in any inventory at all",
      "an implicit",
    ],
    [
      "Connecting to hosts: behavioral parameters",
      "which Python to run modules with",
      "ansible_python_interpreter",
    ],
    [
      "ControlPersist",
      "reuses it, so only one task pays for the handshake",
      "ControlPersist",
    ],
    ["Setting a remote user", "the SSH user to log in as", "ansible_user"],
    [
      "Setting up SSH keys",
      "otherwise your agent and ~/.ssh/config apply as usual",
      "ansible_ssh_private_key_file",
    ],
    [
      "Running against localhost",
      "local runs on your own machine, which is what",
      "delegate_to: localhost",
    ],
    [
      "Managing host key checking",
      "the first run against a new host fails with",
      "Host key verification failed",
    ],
    [
      "Introduction to ad hoc commands",
      "This is an AD HOC command",
      "ansible -i inventory",
    ],
    [
      "ansible-config",
      "settings changed from their defaults, and where each was set",
      "ansible-config",
    ],
    [
      "ansible-doc",
      "every argument a module takes, with examples, offline",
      "ansible-doc",
    ],
    [
      "ansible-galaxy",
      "fetch roles and collections other people wrote",
      "ansible-galaxy install -r",
    ],
    [
      "ansible-inventory",
      "prints whatever it produced, file or plugin",
      "ansible-inventory",
    ],
    ["ansible-playbook", "run the file on one host", "ansible-playbook"],
    [
      "ansible-vault",
      "Ansible decrypts it in memory when loading variables",
      "ansible-vault",
    ],
    ["Ansible Vault", "Encrypts a whole file with a password"],
    [
      "Managing multiple passwords with vault IDs",
      "two passwords at once, each with a label",
      "--vault-id",
    ],
    [
      "Storing and accessing vault passwords",
      "or read it from a file, for CI",
      "--vault-password-file",
    ],
    [
      "Encrypting individual variables",
      "encrypt one value, to paste into an ordinary vars file",
      "encrypt_string",
    ],
    [
      "Encrypting files with Ansible Vault",
      "opens your editor; saves the file encrypted",
      "ansible-vault create",
    ],
    [
      "Passing a single password",
      "ask for the password when the run starts",
      "--ask-vault-pass",
    ],
    [
      "When are encrypted files made visible?",
      "Stops a task printing its arguments",
    ],
    [
      "Format of files encrypted with Ansible Vault",
      "The file stays in git as ciphertext",
      "$ANSIBLE_VAULT;1.1;AES256",
    ],
    [
      "Install multiple collections with a requirements file",
      "roles and collections to fetch",
      "requirements.yml",
    ],
    [
      "Using collections in a playbook",
      "The module's full name: namespace, collection, module",
      "namespace, collection, module",
    ],
    [
      "Simplifying module names with the collections keyword",
      "Lists collections to search, so tasks can say postgresql_db instead",
      "collections:",
    ],
    ["Introduction to modules", "A module is one unit of work"],
    [
      "Working with plugins",
      "A PLUGIN runs on the control node and extends Ansible",
      "A PLUGIN runs on the control node and extends Ansible",
    ],
    [
      "Action plugins",
      "ACTION plugins, such as package and template",
      "A PLUGIN runs on the control node and extends Ansible",
    ],
    [
      "Filter, test and lookup plugins",
      "Filter, test and lookup plugins run in templates",
      "A Jinja filter",
    ],
    [
      "Inventory plugins",
      "so a machine created ten minutes ago is already in",
      "inventory plugin",
    ],
    [
      "Always name plays, tasks, and blocks",
      "looks it up, and --start-at-task matches it, so from step 9 it matters",
      "The output prints it, notify",
    ],
    [
      "Always mention the state",
      "The state the host should end up in, not a command to run",
      "The state the host should end up in, not a command to run",
    ],
    [
      "Use fully qualified collection names",
      "Convenient, but the full name is safer",
      "namespace, collection, module",
    ],
    [
      "Separate production and staging inventory",
      "so staging values can never leak into production",
      "and Ansible merges everything in it, so production and staging can be",
    ],
    [
      "Update in batches",
      "Runs the whole play on one host at a time before moving to the next",
    ],
    [
      "Handling OS and distro differences",
      "it asks the host which package manager it has and uses dnf on Rocky",
      "picks apt instead of dnf",
    ],
    [
      "Sample directory layout",
      "the common case instead: one directory per environment",
      "where the files live",
    ],
    [
      "Keep vaulted variables safely visible",
      "keep the secret in the vault file under a vault_ name",
      "readable in a diff",
    ],
    [
      "Idempotency",
      "Idempotent means running twice has the same effect as once",
    ],
    [
      "ok, changed, skipped, failed, unreachable",
      "could not be reached at all",
    ],
    [
      "Fact caching",
      "only scans a host it has no facts for, so one already in the cache is never contacted",
      "fact_caching = jsonfile",
    ],
    [
      "Pipelining",
      "One SSH operation per task instead of four",
      "pipelining = True",
    ],
    [
      "set_fact",
      "Creates a variable during the run from values you already have",
    ],
    ["until and retries", "Retries a task until a condition holds"],
    ["forks", "How many hosts run at once", "Raising it past the number"],
    ["the playbook/play/task hierarchy", "A playbook is a list of plays"],
    [
      "YAML lists and dictionaries",
      "value is a DICTIONARY entry",
      "A line starting - is a LIST item",
    ],
    [
      "installing Ansible",
      "on your machine only; the hosts get nothing installed",
      "pipx install --include-deps ansible",
    ],
    [
      "the sudo password (-K)",
      "it is the most common first-run failure",
      "Missing sudo password",
    ],
    [
      "reading a failure",
      "stderr_lines is the same split into lines, which is easier to read",
      "stderr_lines",
    ],
    [
      "fail and assert",
      "assert checks a condition and stops with your message",
      "ansible.builtin.assert",
    ],
    [
      "command vs shell",
      "so variables in it risk injection",
      "ansible.builtin.shell",
    ],
    [
      "creates and removes",
      "the command is not run when that path exists, and the task reports",
      "creates:",
    ],
    [
      "loop_control",
      '"{{ item.name }}" prints a short label instead of each item\'s whole',
      "loop_control",
    ],
    [
      "meta: flush_handlers",
      "flush_handlers runs queued handlers at that point instead of at the",
      "flush_handlers",
    ],
    ["the always and never tags", "runs whatever --tags you pass"],
    [
      "pre_tasks and post_tasks",
      "Handlers run three times: after pre_tasks",
      "pre_tasks",
    ],
    [
      "vars_files",
      "Loads variables from files at the start of the play",
      "vars_files",
    ],
    [
      "what is inside a role",
      "the entry point, loaded automatically",
      "roles/webserver/tasks/main.yml",
    ],
    [
      "ansible.cfg discovery order",
      "The first file found wins; settings are not merged",
      "ANSIBLE_CONFIG",
    ],
    [
      "when: takes no braces",
      "is already a Jinja expression, so the braces add a second layer and",
      "is already a Jinja expression, so the braces add a second layer and",
    ],
    [
      "discovering what facts exist",
      "about 170 top-level keys, many nested",
      "-m setup",
    ],
    [
      "setting inventory in ansible.cfg",
      "set the inventory once instead of typing -i every time",
      "inventory = inventory/hosts.ini",
    ],
    [
      "set_fact outlives the play",
      "It lasts for the rest of the run, not only the play",
    ],
    [
      "cacheable facts",
      "true also stores it in the fact cache for the next run",
      "cacheable: true",
    ],
    ["not every state is idempotent", "always act and always report"],
    [
      "rescued and ignored in the recap",
      "the host stays in the play",
      "rescued=0",
    ],
    [
      "check mode needs supports_check_mode",
      "Modules that do not declare supports_check_mode are skipped, and many",
      "supports_check_mode",
    ],
    [
      "become_user",
      "postgres runs as a user other than root",
      "become_user: postgres",
    ],
    ["become_method", "doas or su changes the tool", "become_method"],
    [
      "listen: on handlers",
      "notify that string instead of a task name",
      "Lets one",
    ],
    ["YAML inventory", "the same thing as hosts.yml", "hosts.yml"],
    [
      "import_tasks and include_tasks",
      "Splits a long playbook across files without a role",
      "import_tasks",
    ],
    [
      "with_items is the old loop",
      "it flattens one level of nesting",
      "with_items",
    ],
    ["--diff output shown", "show what would change, with diffs", "listen 80;"],
    [
      "installing a collection",
      "an exact version; they land in",
      "ansible-galaxy collection install",
    ],
    [
      "role defaults are the real floor",
      "the lowest real level. Any vars file you write overrides it",
      "the lowest real level",
    ],
    [
      "the two fact spellings",
      "the flat ansible_* names are kept for compatibility, and",
      "names are kept for compatibility",
    ],
    [
      "ansible_play_hosts_all",
      "inventory_hostname is this host's inventory name, groups holds every",
      "ansible_play_hosts_all",
    ],
    [
      "role argument_specs",
      "which variables are required, their types and defaults",
      "Declares a role's inputs",
    ],
    [
      "role dependencies",
      "roles listed here run first, and are de-duplicated if two roles need the same one",
      "roles listed here run first",
    ],
    [
      "which group wins",
      "Precedence decides which level wins, not which group wins when a host",
    ],
    [
      "ansible_group_priority",
      "ansible_group_priority overrides the tie-break, and only works in the",
      "ansible_group_priority",
    ],
    [
      "hash_behaviour and combine",
      "When two groups set a dictionary, the winner replaces it instead of",
      "hash_behaviour = merge",
    ],
    [
      "YAML boolean coercion",
      "Quote it when you mean the word",
      "All booleans",
    ],
    [
      "import_playbook",
      "one file per tier and one that runs them all",
      "import_playbook",
    ],
    [
      "collections lifecycle",
      "what is installed, and which version",
      "ansible-galaxy collection list",
    ],
    [
      "where collections install",
      "folder beside the playbook is searched first",
      "~/.ansible/collections",
    ],
    [
      "ansible-pull",
      "each host clones the repo and runs it on itself from cron, with no",
      "ansible-pull",
    ],
    [
      "execution environments",
      "run inside a container image that pins Ansible, the collections and",
      "execution environment",
    ],
    [
      "per-environment inventories",
      "one directory per environment production/hosts.yml with its own group_vars",
      "one directory per environment",
    ],
    [
      "child group beats parent",
      "So webservers beats prod because [prod:children] makes prod its",
    ],
    [
      "group priority goes in the inventory",
      "in group_vars/ it is silently ignored",
    ],
    [
      "y and n are not YAML booleans",
      "They work as module arguments only because Ansible converts them",
      "y and n are not YAML booleans",
    ],
    [
      "register with loop gives results",
      "one entry per item, instead of the",
      "holds .results",
    ],
    [
      "callback plugins produce the output",
      "A CALLBACK plugin prints every line of output on this page",
      "A CALLBACK plugin",
    ],
    [
      "stdout_callback can be changed",
      "prints module results as readable YAML instead of one long JSON line",
      "stdout_callback = yaml",
    ],
    // reconciled against the eight guides' toctrees, re-fetched 16 Nov 2026:
    // every chapter and sub-chapter they list is now in one of these lists
    [
      "ansible",
      "This is an AD HOC command",
      "ansible -i inventory/hosts.ini web1",
    ],
    [
      "Adding variables to inventory",
      "A host beats its group, always",
      "[all:vars]",
    ],
    [
      "Organizing host and group variables",
      "level 5 next to a playbook, 4 inside an inventory",
      "group_vars/",
    ],
    [
      "Using inventory directories and multiple inventory sources",
      "can be given more than once, or pointed at a directory",
      "-i inventories/staging",
    ],
    [
      "Patterns and ansible-playbook flags",
      "--limit narrows it from the command line without editing the file, as",
      "--limit",
    ],
    [
      "Patterns and ad-hoc commands",
      "or the shell interprets it first",
      "--list-hosts",
    ],
    [
      "Choosing between a single password and multiple passwords",
      "Developers can hold the dev key without the production one",
      "--vault-id",
    ],
    [
      "Passing vault IDs",
      "two passwords at once, each with a label",
      "dev@prompt",
    ],
    [
      "Play Argument Validation",
      "Ansible validates them before the role's first task, so a missing",
      "argument_specs:",
    ],
    [
      "How variables are merged",
      "When two groups set a dictionary, the winner replaces it instead of",
      "combine",
    ],
    [
      "Boolean variables",
      "They work as module arguments only because Ansible converts them",
      "y and n",
    ],
    ["Become plugins", "doas or su changes the tool", "become_method"],
    [
      "Connection plugins",
      "local runs on your own machine, which is what",
      "ansible_connection",
    ],
    [
      "Strategy plugins",
      "lets each host run its own list as fast as it can",
      "free",
    ],
    [
      "Callback plugins",
      "A CALLBACK plugin prints every line of output on this page",
      "A CALLBACK plugin",
    ],
    ["Modules", "A module is one unit of work", "ansible.builtin.ping"],
    [
      "Lookup plugins",
      "Reads something from your machine while the template renders",
      "lookup(",
    ],
    [
      "Filter plugins",
      "reading a variable nobody set fails the task with undefined variable",
      "| b64encode",
    ],
    [
      "Test plugins",
      "A test asks a question; a filter changes a value",
      "is defined",
    ],
    [
      "Installing collections in containers",
      "run inside a container image that pins Ansible, the collections and",
      "ansible-navigator",
    ],
    [
      "Installing collections adjacent to playbooks",
      "so a repository pins its own versions without touching your home",
      "collections/",
    ],
    [
      "Installing an older version of a collection",
      "an exact version; they land in",
      "community.general:==8.6.0",
    ],
    [
      "Listing collections",
      "what is installed, and which version",
      "ansible-galaxy collection list",
    ],
    [
      "Customize the CLI output",
      "prints module results as readable YAML instead of one long JSON line",
      "stdout_callback = yaml",
    ],
    [
      "Use whitespace",
      "Indentation, in spaces only, sets nesting",
      "a tab is a syntax error",
    ],
    [
      "Use dynamic inventory with clouds",
      "asks the provider what exists and builds the groups from tags",
      "inventory plugin",
    ],
    [
      "Group inventory by function",
      "web1, web2, web3 the first play's target",
      "dbservers",
    ],
    [
      "Sample group and host variables",
      "the one machine that differs",
      "host_vars/",
    ],
    [
      "Sample playbooks organized by function",
      "one file per tier and one that runs them all",
      "import_playbook",
    ],
    [
      "Sample task and handler files in a function-based role",
      "the handlers notify can name",
      "handlers/main.yml",
    ],
    [
      "Using local Ansible modules",
      "your own modules; Ansible looks here on its own",
      "library/",
    ],
    [
      "ControlPersist and paramiko",
      "keeps the first task's socket open and reuses it",
      "ControlMaster=auto",
    ],
  ];

  /**
   * Ansible's own `basic_concepts` page names eleven things, and its
   * `getting_started` guide assumes a few more. These are the ones a reader
   * cannot do without, so they are held to the standing prose: a core
   * concept whose only explanation sits in a panel behind a click is not
   * taught, however correct the panel is.
   */
  const CORE: [string, string][] = [
    ["control node", "filled in on the control node"],
    ["managed node", "Ansible only needs SSH and Python there"],
    ["inventory", "The file that lists your machines and their names"],
    ["playbook", "Now put it in a file, a PLAYBOOK"],
    ["play", "A play is a group of hosts and a list of tasks"],
    ["task", "A task is one module with its arguments"],
    ["module", "A module is one unit of work"],
    ["plugin", "A PLUGIN runs on the control node and extends Ansible"],
    ["collection", "The module's full name: namespace, collection, module"],
    ["role", "A ROLE is a folder with a fixed layout"],
    ["handler", "a task that runs only when another task notifies it"],
    [
      "facts",
      "Every play starts by running setup on each host to collect facts",
    ],
    ["variables", "Facts describe the host"],
    ["templating", "the host never sees the braces"],
    ["conditionals", "If false, the task is skipped without connecting"],
    ["patterns", "take a pattern, not only a group name"],
    ["privilege escalation", "Run the module as root, using sudo"],
    [
      "idempotency",
      "Idempotent means running twice has the same effect as once",
    ],
    ["the verdicts", "A result describes the host, not the task"],
    ["vault", "Encrypts a whole file with a password"],
  ];

  /**
   * Every remaining chapter of those guides, and why it is not here. Four
   * entries left this list when the page grew to cover them — Ansible-Pull,
   * Play Argument Validation, How variables are merged and Execution
   * Environments — which is the direction this list is supposed to move in.
   */
  const OMITTED: [string, string][] = [
    ["Python3 in templates", "version trivia"],
    ["The now function", "version trivia"],
    ["The undef function", "version trivia"],
    [
      "Language-specific version managers",
      "rvm and nvm, not an Ansible concept",
    ],
    ["Search paths (config, task)", "reference material"],
    ["Unsafe or raw strings", "reference material"],
    ["YAML anchors and aliases", "YAML, not Ansible"],
    ["Loops and list comprehensions", "reference material"],
    ["Complex type transformations", "reference material"],
    ["Inventory script example: Cobbler", "superseded by inventory plugins"],
    ["Other inventory scripts", "superseded by inventory plugins"],
    ["Static groups of dynamic groups", "a corner of dynamic inventory"],
    ["Limitations of patterns", "reference material"],
    ["Pattern processing order", "reference material"],
    ["Advanced pattern options", "reference material"],
    ["Other connection methods", "ssh is the one that matters"],
    ["ansible-console", "an interactive REPL, not a concept"],
    ["Using --vault-id without a vault ID", "a compatibility corner"],
    [
      "Setting a default vault ID",
      "an ansible.cfg setting, reference material",
    ],
    [
      "Setting a default password source",
      "an ansible.cfg setting, reference material",
    ],
    ["Verifying and downloading collections", "operational detail"],
    ["Installing collections from git, source, offline", "operational detail"],
    [
      "Installing collections with signature verification",
      "operational detail",
    ],
    ["Removing a collection", "operational detail"],
    ["Configuring the ansible-galaxy client", "operational detail"],
    [
      "Using collections in roles",
      "only matters when writing roles for others",
    ],
    ["Using a playbook from a collection", "rarely met before you ship one"],
    ["Collections index", "an index of content, not a concept"],
    ["Modules and plugins index", "an index of content, not a concept"],
    [
      "Module maintenance, support, issue reporting, rejecting modules",
      "project process, not a concept",
    ],
    [
      "Cache, cliconf, netconf, terminal, shell, vars and httpapi plugins; module utilities; docs fragments",
      "not written or configured to learn Ansible",
    ],
    ["Keep it simple", "advice, with no mechanism behind it"],
    ["Use version control", "git, not Ansible"],
    ["Use comments", "advice, with no mechanism behind it"],
    [
      "Avoid configuration-dependent content",
      "advice, with no mechanism behind it",
    ],
    [
      "Try it in staging first",
      "advice; the page teaches --check and --limit instead",
    ],
    ["Alternative directory layout", "one layout is enough to learn from"],
    ["What the sample setup enables", "a summary of the layout above it"],
    [
      "Organizing for deployment or configuration",
      "a way of working, not a feature",
    ],
    ["Managing Windows, BSD and z/OS hosts", "a platform guide, not a concept"],
  ];

  const words = (s: string) => s.trim().split(/\s+/);
  const prosey = (w: string) => /^[a-zA-Z]{2,}$/.test(w);

  it("holds every row to a sentence rather than a keyword", () => {
    // This is what stops the file degrading back into a keyword search. A
    // row whose phrase is three identifiers long can be satisfied by a
    // mention, and a mention is not an explanation.
    for (const [chapter, prose] of COVERED) {
      const w = words(prose);
      expect(
        w.length,
        `${chapter}: "${prose}" is not a phrase`,
      ).toBeGreaterThanOrEqual(5);
      expect(
        prose.length,
        `${chapter}: "${prose}" is too short`,
      ).toBeGreaterThanOrEqual(24);
      expect(
        w.filter(prosey).length,
        `${chapter}: "${prose}" is all identifiers`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  for (const [chapter, prose, literal] of COVERED) {
    it(`explains "${chapter}"`, () => {
      expect(text.includes(prose), `${chapter} :: ${prose}`).toBe(true);
      if (literal) {
        expect(text.includes(literal), `${chapter} :: ${literal}`).toBe(true);
      }
    });
  }

  for (const [concept, prose] of CORE) {
    it(`teaches "${concept}" without a click`, () => {
      expect(standing.includes(prose), `${concept} :: ${prose}`).toBe(true);
    });
  }

  it("keeps the omission list honest", () => {
    // Every omission carries a reason, and none of them is blank. The list
    // is the record; this only stops it rotting into bare names.
    for (const [chapter, why] of OMITTED) {
      expect(chapter.length, "a chapter with no name").toBeGreaterThan(2);
      expect(why.length, `${chapter} has no stated reason`).toBeGreaterThan(8);
    }
    expect(COVERED.length).toBeGreaterThan(OMITTED.length * 2);
  });

  it("names every chapter once", () => {
    const seen = new Set<string>();
    for (const [chapter] of COVERED) {
      expect(seen.has(chapter), `${chapter} is listed twice`).toBe(false);
      seen.add(chapter);
    }
  });
});

describe("/terraform covers Terraform's own documented topics", () => {
  /**
   * The same standard as the Ansible block above, against the same kind of
   * list: every entry here is a section of HashiCorp's own documentation
   * sidebar, so the syllabus is theirs and anyone can re-derive it.
   *
   *   developer.hashicorp.com/terraform/intro
   *   developer.hashicorp.com/terraform/language
   *   developer.hashicorp.com/terraform/language/state
   *   developer.hashicorp.com/terraform/cli
   *
   * Each row carries a phrase of the page's own explanation and, where
   * there is one, the literal a reader must also see. CORE is held to the
   * standing prose — what is on screen before anybody clicks anything.
   */
  const html = readFileSync(join(DIST, "terraform", "index.html"), "utf8");
  const text = readable(html);
  const standing = readable(html.replace(/<script[\s\S]*?<\/script>/g, " "));

  /** [the docs' section, a phrase of the page's explanation, a literal shown] */
  const COVERED: [string, string, string?][] = [
    [
      "Configuration Language",
      "A resource block says what should exist, not what to do",
      'resource "aws_vpc" "main"',
    ],
    [
      "The Core Terraform Workflow",
      "works out what it would do, and changes nothing",
      "terraform plan",
    ],
    [
      "Initializing Working Directories",
      "downloads the AWS provider into .terraform/",
      "terraform init",
    ],
    [
      "Provisioning Infrastructure",
      "shows the same plan, asks once, then does it",
      "terraform apply",
    ],
    [
      "Configure providers",
      "the region, and credentials from the environment",
      'provider "aws"',
    ],
    [
      "Resources",
      "Type, then name. Together they form the address",
      "aws_vpc.main",
    ],
    [
      "Data sources",
      "A read, not a resource. It asks the provider a question",
      'data "aws_ami" "ubuntu"',
    ],
    [
      "Variables",
      "catches at plan time what would otherwise be a confusing API error",
      'variable "region"',
    ],
    ["Locals", "A name for an expression used more than once", "locals"],
    ["Outputs", "A value the stack publishes", 'output "vpc_id"'],
    [
      "Modules",
      "A module is a folder with inputs and outputs",
      'module "network"',
    ],
    [
      "Meta-arguments: for_each",
      "One object per key of a map or set",
      "for_each",
    ],
    ["Meta-arguments: count", "One object per number, addressed", "count"],
    [
      "Meta-arguments: depends_on",
      "For a dependency you cannot write as a reference, such as an IAM",
      "depends_on",
    ],
    [
      "Meta-arguments: lifecycle",
      "Create the new object before removing the old one",
      "lifecycle",
    ],
    [
      "Meta-arguments: provider version",
      "Without it, a new upstream release can change your infrastructure",
      "version",
    ],
    [
      "Sensitive data",
      "with every attribute of every object, including any database password",
      "terraform.tfstate",
    ],
    [
      "Backends",
      "State in a bucket instead of next to the file",
      'backend "s3"',
    ],
    ["Search and import", "Adopt an existing object into state", "import {"],
    [
      "State",
      "a JSON file mapping every address to an ID at the provider",
      "terraform state list",
    ],
    [
      "State: locking",
      "so only one run holds it at a time",
      "use_lockfile = true",
    ],
    [
      "State: remote state",
      "A data source that reads another stack's outputs",
      "terraform_remote_state",
    ],
    [
      "State: refactor",
      "Rename an address in state as part of an ordinary plan",
      "moved {",
    ],
    [
      "State: remove a resource",
      "Forget an object without destroying it",
      "terraform state rm",
    ],
    [
      "State: workspaces",
      "Workspaces share a backend and configuration, so they suit production",
      "one state per environment",
    ],
    [
      "Expressions",
      "A for expression builds a list from a collection",
      "[for s in aws_subnet.public : s.id]",
    ],
    [
      "Extend CRUD operations",
      "Run a declared action before or after a create, update or destroy",
      "action_trigger",
    ],
    [
      "Internals: the resource graph",
      "Every reference is an edge",
      "the graph",
    ],
    [
      "Files and configuration structure",
      "exact provider versions with checksums",
      ".terraform.lock.hcl",
    ],
    [
      "Inspecting Infrastructure",
      "every attribute it recorded for one object",
      "terraform state show",
    ],
    [
      "Automating Terraform",
      "plan once, review, apply exactly that plan",
      "-out=tfplan",
    ],
    [
      "Managing Plugins",
      "Run it once per directory, and again after changing a provider or",
      "required_providers",
    ],
    [
      "Plan: create",
      "Create. The object is in your file and not in state",
      "+",
    ],
    [
      "Plan: update in place",
      "this argument can be changed without making a new one",
      "~",
    ],
    ["Plan: destroy", "It is in state but no longer in your file", "-"],
    ["Plan: replace", "so Terraform destroys it and creates another", "-/+"],
    [
      "Variable precedence",
      "The lowest precedence. Used only when nothing else sets the value",
      "terraform.tfvars",
    ],
    [
      "parallelism",
      "How many objects may be worked on at once",
      "-parallelism",
    ],
    [
      "drift",
      "The next refresh finds them, and the following plan reverts them to",
      "-refresh-only",
    ],
    [
      "errors and partial applies",
      "Fix the file and run again",
      "Error: creating",
    ],
    [
      "destroy",
      "Everything in state, in reverse dependency order",
      "terraform destroy",
    ],
    [
      "Intro to Terraform",
      "Terraform writes the setup down as a file, which answers all three",
      "Terraform",
    ],
  ];

  /** what a reader cannot do without, and must meet without clicking */
  const CORE: [string, string][] = [
    ["resource", "A resource block says what should exist, not what to do"],
    ["provider", "the region, and credentials from the environment"],
    ["plan", "works out what it would do, and changes nothing"],
    ["apply", "shows the same plan, asks once, then does it"],
    ["state", "a JSON file mapping every address to an ID at the provider"],
    ["the address", "Type, then name. Together they form the address"],
    ["the graph", "A reference is a dependency"],
    [
      "variables",
      "catches at plan time what would otherwise be a confusing API error",
    ],
    ["outputs", "A value the stack publishes"],
    ["modules", "A module is a folder with inputs and outputs"],
    ["remote state and locking", "so only one run holds it at a time"],
    ["replacement", "so Terraform destroys it and creates another"],
    [
      "drift",
      "The next refresh finds them, and the following plan reverts them to",
    ],
    ["convergence", "The file describes an end state, not steps"],
  ];

  /** the sections of those guides that are deliberately not here */
  const OMITTED: [string, string][] = [
    ["Stacks", "an HCP Terraform feature, not the language"],
    ["Test and validate", "a testing framework for module authors"],
    ["Functions", "a reference list; the page uses expressions and names them"],
    ["Style guide", "formatting advice, with fmt and lint behind it"],
    ["Writing and Modifying Code", "fmt and validate: commands, not concepts"],
    ["CLI Configuration", "the CLI's own settings file, reference material"],
    [
      "Managing Workspaces",
      "named workspaces share one configuration; the page teaches a directory per environment instead, and says why",
    ],
    [
      "Using HCP Terraform",
      "a hosted product; only its place in variable precedence is here",
    ],
    ["Terraform Editions", "which product to buy, not how it works"],
    [
      "Phases of Terraform Adoption",
      "an organisational model, not a mechanism",
    ],
    [
      "Terraform vs. Alternatives",
      "a comparison, and this page is not an argument",
    ],
    [
      "Upgrading and compatibility promises",
      "version trivia; required_version is covered where it is written",
    ],
    ["Provisioners", "the escape hatch the docs themselves call a last resort"],
    ["Alphabetical List of Commands", "an index, not a concept"],
    ["Query blocks", "a recent addition for listing existing objects"],
    [
      "Built-in resources",
      "terraform_data; the one that matters here, terraform_remote_state, is covered",
    ],
  ];

  const words = (s: string) => s.trim().split(/\s+/);
  const prosey = (w: string) => /^[a-zA-Z]{2,}$/.test(w);

  it("holds every row to a sentence rather than a keyword", () => {
    for (const [section, prose] of COVERED) {
      const w = words(prose);
      expect(
        w.length,
        `${section}: "${prose}" is not a phrase`,
      ).toBeGreaterThanOrEqual(5);
      expect(
        prose.length,
        `${section}: "${prose}" is too short`,
      ).toBeGreaterThanOrEqual(24);
      expect(
        w.filter(prosey).length,
        `${section}: "${prose}" is all identifiers`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  for (const [section, prose, literal] of COVERED) {
    it(`explains "${section}"`, () => {
      expect(text.includes(prose), `${section} :: ${prose}`).toBe(true);
      if (literal) {
        expect(text.includes(literal), `${section} :: ${literal}`).toBe(true);
      }
    });
  }

  for (const [concept, prose] of CORE) {
    it(`teaches "${concept}" without a click`, () => {
      expect(standing.includes(prose), `${concept} :: ${prose}`).toBe(true);
    });
  }

  it("keeps the omission list honest", () => {
    for (const [section, why] of OMITTED) {
      expect(section.length, "a section with no name").toBeGreaterThan(2);
      expect(why.length, `${section} has no stated reason`).toBeGreaterThan(8);
    }
    expect(COVERED.length).toBeGreaterThan(OMITTED.length * 2);
  });

  it("names every section once", () => {
    const seen = new Set<string>();
    for (const [section] of COVERED) {
      expect(seen.has(section), `${section} is listed twice`).toBe(false);
      seen.add(section);
    }
  });

  it("ends the guide on the stack the simulation applies", () => {
    /* the page's own continuity claim, checked against the built page:
       the last step's file holds the load balancer and the record, which
       are the two objects Part II spends its two minutes on */
    expect(text).toContain('resource "aws_lb" "app"');
    expect(text).toContain('resource "aws_route53_record" "app"');
    expect(text).toContain("127.2");
  });
});

describe("/arc covers ARC's own documented topics", () => {
  /**
   * The same standard as the Terraform block above. Every row is a section
   * of GitHub's own ARC documentation, so the syllabus is theirs:
   *
   *   docs.github.com/en/actions/concepts/runners/actions-runner-controller
   *   docs.github.com/en/actions/tutorials/use-actions-runner-controller
   *     (quickstart, authenticate-to-the-api, deploy-runner-scale-sets,
   *      use-arc-in-a-workflow)
   *
   * CORE is held to the standing prose; the diagram is checked too, because
   * a page whose subject is a picture must ship the picture.
   */
  const html = readFileSync(join(DIST, "arc", "index.html"), "utf8");
  const text = readable(html);
  const standing = readable(html.replace(/<script[\s\S]*?<\/script>/g, " "));

  /** [the docs' section, a phrase of the page's explanation, a literal shown] */
  const COVERED: [string, string, string?][] = [
    [
      "About Actions Runner Controller",
      "a fresh pod for every job, made when the job is queued",
    ],
    [
      "How Actions Runner Controller works",
      "The listener does not make pods",
      "Job Available",
    ],
    [
      "Quickstart: installing the controller",
      "the controller and its CRDs, in a namespace of its own",
      "gha-runner-scale-set-controller",
    ],
    [
      "Quickstart: configuring a runner scale set",
      "the release name becomes the name workflows ask for",
      "helm install arc-runner-set",
    ],
    [
      "Authenticating with a GitHub App",
      "mints tokens that expire and belongs to nobody who might leave",
      "github_app_private_key",
    ],
    [
      "Authenticating with a personal access token",
      "The only option at enterprise level",
      "admin:org",
    ],
    [
      "Using ARC runners in a workflow",
      "the scale set's name is the whole label",
      "runs-on: arc-runner-set",
    ],
    [
      "Using multiple labels",
      "lets a workflow ask for what it needs rather than which scale set provides it",
      "scaleSetLabels",
    ],
    [
      "Configuring the maximum and minimum number of runners",
      "a spare count, not a floor on the total",
      "maxRunners",
    ],
    [
      "Scaling runners",
      "It is the number written into the EphemeralRunnerSet's replicas",
      "min(2 + 3, 10)",
    ],
    [
      "Using runner groups",
      "The runner group is the access control",
      "runnerGroup",
    ],
    [
      "Using Docker-in-Docker mode",
      "needs a Docker daemon, and the runner container has none",
      "docker:dind",
    ],
    [
      "Using Kubernetes mode",
      "runner container hooks turn a job's container: and services: into pods of their own",
      "kubernetesModeWorkVolumeClaim",
    ],
    [
      "Container lifecycle hooks",
      "copied by container lifecycle hooks instead of shared on a volume",
      "kubernetes-novolume",
    ],
    [
      "Configuring the runner image",
      "a custom one must keep the runner at /home/runner",
      "ghcr.io/actions/actions-runner:latest",
    ],
    [
      "Customizing runner pods",
      "is an ordinary PodSpec, and the runner pod is built from it",
      "name: runner",
    ],
    [
      "Enabling metrics",
      "Metrics are enabled in the controller's chart, not the scale set's",
      "listenerEndpoint",
    ],
    [
      "Available metrics",
      "is the wait your developers notice",
      "gha_job_startup_duration_seconds",
    ],
    [
      "Upgrading ARC",
      "Helm will not upgrade or delete CRDs",
      "actions.github.com",
    ],
    [
      "Troubleshooting ARC errors",
      "No pod: look at GitHub. Pending pod: look at the cluster",
      "FailedScheduling",
    ],
  ];

  const CORE: [string, string][] = [
    ["the listener", "holding a long poll open to GitHub"],
    ["the scaling formula", "min(minRunners + assigned, maxRunners)"],
    ["ephemeral runners", "One pod per job, so the next job starts clean"],
    ["JIT configuration", "a registration that works once"],
    ["outbound only", "needs outbound HTTPS and nothing inbound"],
    [
      "two charts",
      "the controller once per cluster, a scale set once per kind of runner",
    ],
    ["the four resources", "EphemeralRunnerSet"],
    ["retries", "retried up to five times"],
  ];

  const OMITTED: [string, string][] = [
    [
      "Legacy ARC (summerwind)",
      "the community-maintained predecessor, deprecated",
    ],
    ["Azure Key Vault secrets", "a public-preview vault integration"],
    ["Proxy and TLS", "named in the reference; site-specific plumbing"],
    [
      "High availability",
      "two controllers in two clusters, an operations pattern",
    ],
    ["About support for ARC", "a support policy, not a mechanism"],
  ];

  const words = (s: string) => s.trim().split(/\s+/);

  it("holds every row to a sentence rather than a keyword", () => {
    for (const [section, prose] of COVERED) {
      expect(
        words(prose).length,
        `${section}: "${prose}"`,
      ).toBeGreaterThanOrEqual(5);
      expect(prose.length, `${section}: "${prose}"`).toBeGreaterThanOrEqual(24);
    }
  });

  for (const [section, prose, literal] of COVERED) {
    it(`explains "${section}"`, () => {
      expect(text.includes(prose), `${section} :: ${prose}`).toBe(true);
      if (literal) {
        expect(text.includes(literal), `${section} :: ${literal}`).toBe(true);
      }
    });
  }

  for (const [concept, prose] of CORE) {
    it(`teaches "${concept}" without a click`, () => {
      expect(standing.includes(prose), `${concept} :: ${prose}`).toBe(true);
    });
  }

  it("keeps the omission list honest", () => {
    for (const [section, why] of OMITTED) {
      expect(section.length).toBeGreaterThan(2);
      expect(why.length, `${section} has no stated reason`).toBeGreaterThan(8);
    }
    expect(COVERED.length).toBeGreaterThan(OMITTED.length * 2);
  });

  it("ships the diagram: eleven numbered hops between eight boxes", () => {
    /* the request diagram only; the four-resources deck has its own */
    const start = html.indexOf('id="arc-diagram"');
    const svg = html.slice(start, html.indexOf("</svg>", start));
    const hops = new Set(
      [...svg.matchAll(/class="edge[^"]*" data-hop="(\d+)"/g)].map(m => m[1]),
    );
    expect(hops.size).toBe(11);
    expect(svg.match(/class="node" data-node=/g)?.length).toBe(8);
  });

  it("ships the four resources as a diagram of seven boxes in four steps", () => {
    const start = html.indexOf('class="kinds-diagram"');
    expect(start).toBeGreaterThan(-1);
    const svg = html.slice(start, html.indexOf("</svg>", start));
    expect(svg.match(/class="node" data-node=/g)?.length).toBe(7);
    const steps = new Set(
      [...svg.matchAll(/class="edge[^"]*" data-hop="(\d+)"/g)].map(m => m[1]),
    );
    expect(steps.size).toBe(4);
  });

  it("gives every box in both decks a note, and each deck a caption and tip", () => {
    const nodes = [...html.matchAll(/<g class="node"(?:[^>"]|"[^"]*")*>/g)].map(
      m => m[0],
    );
    expect(nodes.length).toBe(15);
    for (const node of nodes) {
      expect(node, node).toMatch(/data-about="[^"]{20,}"/);
      expect(node, node).toMatch(/tabindex="0"/);
    }
    expect(html.match(/data-deck-caption/g)?.length).toBe(2);
    expect(html.match(/data-deck-tip/g)?.length).toBe(2);
  });

  it("is not in the navigation; /guides links to it", () => {
    const index = readFileSync(join(DIST, "index.html"), "utf8");
    expect(index).not.toMatch(/href="\/arc\/?"/);
  });
});

describe("/guides", () => {
  /**
   * One list of the four guides, linked from the header. The guides
   * themselves stay out of the navigation and are reached through it.
   */
  const html = readFileSync(join(DIST, "guides", "index.html"), "utf8");

  it("links to every guide", () => {
    for (const page of ["network", "ansible", "terraform", "arc"]) {
      expect(html, page).toMatch(new RegExp(`href="/${page}/?"`));
    }
  });

  it("gives each guide a one-sentence description", () => {
    const items = html.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    const guides = items.filter(li =>
      /href="\/(network|ansible|terraform|arc)\/?"/.test(li),
    );
    expect(guides.length).toBe(4);
    for (const li of guides) {
      expect(readable(li).trim().split(" ").length, li).toBeGreaterThan(12);
    }
  });

  it("is in the header, and the guides are reached only through it", () => {
    for (const page of ["index.html", "list/index.html", "about/index.html"]) {
      const other = readFileSync(join(DIST, page), "utf8");
      expect(other, page).toMatch(/href="\/guides\/?"/);
      for (const guide of ["network", "ansible", "terraform", "arc"]) {
        expect(other, `${page} -> ${guide}`).not.toMatch(
          new RegExp(`href="/${guide}/?"`),
        );
      }
    }
  });
});

describe("/japanese", () => {
  /**
   * The lessons: an overview at /japanese listing every lesson, written or
   * not, and one page a lesson at /japanese/<n>, reached through /guides.
   */
  const index = readFileSync(join(DIST, "japanese", "index.html"), "utf8");
  const days = readdirSync(join(DIST, "japanese"))
    .filter(d => /^\d+$/.test(d))
    .map(Number)
    .sort((a, b) => a - b);
  const lesson = (n: number) =>
    readFileSync(join(DIST, "japanese", String(n), "index.html"), "utf8");

  it("links every written lesson, and has one", () => {
    expect(days.length).toBeGreaterThan(0);
    for (const n of days) {
      expect(index, `day ${n}`).toMatch(new RegExp(`href="/japanese/${n}/?"`));
    }
  });

  it("links each lesson to the next", () => {
    for (const n of days.slice(0, -1)) {
      expect(lesson(n), `day ${n}`).toMatch(
        new RegExp(`href="/japanese/${n + 1}/?" rel="next"`),
      );
    }
  });

  it("brings back earlier lessons for review", () => {
    // lesson 2 reviews lesson 1; lesson 1 has nothing to review
    expect(lesson(1)).not.toContain("複習");
    if (days.includes(2)) expect(lesson(2)).toMatch(/1 課前：第 1 課/);
  });

  it("shows every level and links each to its section", () => {
    for (const level of ["n5", "n4", "n3", "n2", "n1"]) {
      expect(index).toMatch(new RegExp(`href="#${level}"`));
      expect(index).toMatch(new RegExp(`id="${level}"`));
    }
  });

  it("marks the Japanese as Japanese", () => {
    expect(lesson(1)).toMatch(/<div class="passage"[^>]*lang="ja"/);
  });

  it("gives kanji a reading to show on hover, kept out of the search index", () => {
    // lesson 58's example 字が小さくて: 小 reads ちい, with さく left outside
    expect(lesson(58)).toContain(
      "<ruby>小<rt data-pagefind-ignore>ちい</rt></ruby>さく",
    );
  });

  it("is linked from /guides", () => {
    const guides = readFileSync(join(DIST, "guides", "index.html"), "utf8");
    expect(guides).toMatch(/href="\/japanese\/?"/);
  });
});

describe("diagrams as slides", () => {
  /**
   * src/scripts/deck.ts turns these into slides. Each deck needs a caption,
   * a note, one card per step, and a note on every box a reader can point
   * at; without the script the cards are the standing text.
   */
  /* the /ansible decks carry no notes: their slides already say what
     each box and leg is */
  const DECKS: [
    page: string,
    svgClass: string,
    steps: number,
    notes: boolean,
  ][] = [
    ["arc", "arc-diagram", 11, true],
    ["arc", "kinds-diagram", 4, true],
    ["terraform", "graph", 5, true],
    ["ansible", "trips", 5, false],
    ["ansible", "flow", 6, false],
  ];
  /** an opening tag, skipping `>` inside quoted attributes */
  const TAG = (name: string) =>
    new RegExp(`<${name}\\b(?:[^>"]|"[^"]*")*>`, "g");

  for (const [page, svgClass, steps, notes] of DECKS) {
    it(`/${page} ships its ${svgClass} as ${steps} slides`, () => {
      const html = readFileSync(join(DIST, page, "index.html"), "utf8");
      const at = html.search(new RegExp(`<svg\\s+class="${svgClass}"`));
      expect(at, svgClass).toBeGreaterThan(-1);
      const root = html.lastIndexOf("data-deck", at);
      expect(root, `${svgClass} sits in a deck`).toBeGreaterThan(-1);
      const svgEnd = html.indexOf("</svg>", at);
      const svg = html.slice(at, svgEnd);
      const rest = html.slice(svgEnd);

      /* the last step a mark is drawn or lit on is the deck's length */
      const used = [
        ...svg.matchAll(/data-(?:hop|step|lit)="([\d ]+)"/g),
      ].flatMap(m => m[1].split(" ").map(Number));
      expect(Math.max(...used), `${svgClass} steps`).toBe(steps);

      const cardsAt = rest.indexOf("data-deck-cards");
      const cardsEnd = rest.indexOf("</ol>", cardsAt);
      const cards = rest.slice(cardsAt, cardsEnd).match(/data-deck-card\b/g);
      expect(cards?.length, `${svgClass} cards`).toBe(steps);

      expect(rest.slice(0, cardsAt)).toContain("data-deck-caption");
      expect(rest.slice(0, cardsAt)).toContain("data-deck-tip");

      const noted = [...svg.matchAll(TAG("g"))]
        .map(m => m[0])
        .filter(tag => tag.includes("data-about="));
      if (!notes) {
        expect(noted.length, `${svgClass} has no notes`).toBe(0);
        return;
      }
      expect(noted.length, `${svgClass} has notes`).toBeGreaterThan(3);
      for (const tag of noted) {
        expect(tag, tag).toMatch(/data-about="[^"]{20,}"/);
        expect(tag, tag).toMatch(/aria-label="[^"]+"/);
        expect(tag, tag).toMatch(/tabindex="0"/);
      }
    });
  }

  it("gives every box on /terraform a note", () => {
    const tf = readFileSync(join(DIST, "terraform", "index.html"), "utf8");
    const graph = tf.slice(tf.search(/<svg\s+class="graph"/));
    const gnodes = [
      ...graph.slice(0, graph.indexOf("</svg>")).matchAll(TAG("g")),
    ]
      .map(m => m[0])
      .filter(tag => tag.includes('class="gnode'));
    expect(gnodes.length).toBe(13);
    for (const tag of gnodes) expect(tag, tag).toContain("data-about=");
  });
});

describe("/network covers the stack a request crosses", () => {
  /**
   * The same standard as the two blocks above, against a syllabus nobody
   * here chose. There is no single vendor's documentation for "how a
   * request crosses a network", so the list is drawn from three published
   * ones and each row says which:
   *
   *   the seven layers of ISO/IEC 7498-1
   *   MDN's Learn > Web mechanics titles, and its HTTP guide index
   *   the RFC that defines the mechanism, where one does
   *
   * Each row carries a phrase of the page's own explanation and, where
   * there is one, the literal a reader must also see. CORE is held to the
   * standing prose — what is on screen before anybody scrolls or clicks.
   */
  const html = readFileSync(join(DIST, "network", "index.html"), "utf8");
  const text = readable(html);
  const standing = readable(html.replace(/<script[\s\S]*?<\/script>/g, " "));

  /** [the published section, a phrase of the page's explanation, a literal] */
  const COVERED: [string, string, string?][] = [
    [
      "Layer 1 · Physical (ISO/IEC 7498-1)",
      "the bits, and the thing carrying them",
    ],
    ["Layer 2 · Data link", "Ethernet: the address on this cable"],
    ["Layer 3 · Network", "IP: the address at the far end"],
    [
      "Layer 4 · Transport",
      "An address finds the machine. A port finds the program",
    ],
    ["Layer 5 · Session", "the handshake that sets up encryption"],
    ["Layer 6 · Presentation", "TLS: how it is encoded and encrypted"],
    ["Layer 7 · Application", "HTTP, DNS: what the program means"],
    [
      "MDN · What is a URL?",
      "Seven parts, three jobs: find the machine, find the program",
      "https://example.com:443/index.html?q=1#top",
    ],
    [
      "MDN · What is a domain name?",
      "Turning one into the other is a complete request of its own",
    ],
    [
      "MDN · How does the Internet work?",
      "The MACs change at every hop. The IP addresses do not",
    ],
    [
      "MDN · What is a web server?",
      "The whole of HTTP is a line, some headers, a blank line and a body",
    ],
    [
      "ARP · request and reply (RFC 826)",
      "it broadcasts the question to every machine on the segment",
      "who-has 192.168.1.1 tell 192.168.1.42",
    ],
    [
      "ARP · the cache",
      "Without a cache every single packet would begin with a broadcast",
      "REACHABLE",
    ],
    ["ARP · nothing is authenticated", "Whoever answers first is believed"],
    [
      "Ethernet · MAC addressing (IEEE 802.3)",
      "Six bytes. The first three are the OUI",
      "a4:83:e7:1c:9d:40",
    ],
    [
      "Ethernet · EtherType (RFC 894)",
      "Two bytes saying what the next header is",
      "0x0800",
    ],
    [
      "Ethernet · broadcast and learning",
      "A switch learns from source addresses alone",
      "ff:ff:ff:ff:ff:ff",
    ],
    [
      "IPv4 · addressing (RFC 791)",
      "An IP address is handed out, hierarchical, and means the same thing everywhere",
    ],
    [
      "IPv4 · the subnet mask",
      "The address, and how much of it is the network",
      "192.168.1.42/24",
    ],
    [
      "IPv4 · time to live",
      "at zero the packet is dropped and an ICMP message is sent back",
      "TTL",
    ],
    [
      "IPv4 · header checksum (RFC 1071)",
      "It is recomputed at every hop, because the TTL inside it changes",
    ],
    [
      "IPv4 · fragmentation and Don't Fragment",
      "A flag asking routers not to fragment the packet",
      "Don't fragment",
    ],
    [
      "IPv4 · total length",
      "Ethernet has no length field, so the size is written only here",
    ],
    [
      "ICMP · Time Exceeded (RFC 792)",
      "Traceroute sends packets with TTL 1, 2, 3 and so on, and prints each",
      "Time Exceeded",
    ],
    [
      "ICMP · fragmentation needed",
      "it is dropped and an ICMP message says so",
    ],
    [
      "Routing · the default route",
      "Anything that matches no other line goes here",
      "default via 192.168.1.1",
    ],
    [
      "Routing · longest prefix match",
      "When two routes match, the more specific one wins",
    ],
    [
      "DNS · resource records (RFC 1035)",
      "The record type: a name to an IPv4 address",
    ],
    [
      "DNS · caching and the TTL",
      "how long this answer may be cached",
      "86400",
    ],
    [
      "DNS · recursive resolution (RFC 1034)",
      "The server that does the lookups for you",
      "dig +trace",
    ],
    [
      "DNS · UDP, and when TCP",
      "DNS uses it because one question and one answer need no setup",
      "1.1.1.1#53",
    ],
    [
      "DNS · how a resolver is chosen",
      "put there by DHCP, from the router, when the laptop joined",
      "/etc/resolv.conf",
    ],
    [
      "Ports · the well-known range (RFC 6335)",
      "Ports under 1024 are well-known ports that only root may bind",
      "443",
    ],
    [
      "Ports · the ephemeral range",
      "The source port, picked at random from the laptop's ephemeral range",
      "32768-60999",
    ],
    [
      "Ports · the connection four-tuple",
      "the kernel looks up each packet by them, and they keep two downloads",
    ],
    [
      "TCP · the three-way handshake (RFC 9293)",
      "It starts with three packets that carry no data and only agree where",
      "Flags [S.]",
    ],
    [
      "TCP · sequence numbers",
      "Counts bytes, not packets, and starts from a random number, because a",
    ],
    ["TCP · acknowledgement", "The next byte expected, not the last received"],
    [
      "TCP · flow control and the window",
      "How many more bytes this side can accept before it replies",
      "Window",
    ],
    [
      "TCP · maximum segment size",
      "The largest segment this side will accept, offered as a TCP option on",
      "mss 1460",
    ],
    [
      "TCP · the pseudo-header checksum",
      "Covers the TCP header, the data and a pseudo-header holding both IP",
    ],
    [
      "TCP · reset, and a refused connection",
      "The machine answered with RST because nothing listens on that port",
    ],
    [
      "TLS · the ClientHello (RFC 8446)",
      "the versions and ciphers offered, a random number, and in TLS 1.3 a",
      "ClientHello",
    ],
    [
      "TLS · the key exchange",
      "Each combines its own secret with the other's public share",
    ],
    [
      "TLS · certificates and verification",
      "signed by an authority your machine trusts, within its dates, and for",
      "Verify return code: 0",
    ],
    [
      "TLS · server name indication",
      "the hostname, sent in the clear in the first message so a server with",
      "SNI",
    ],
    [
      "TLS · ALPN",
      "The protocol is settled before the first request, saving a round trip",
      "ALPN",
    ],
    [
      "TLS · the record layer",
      "The length is in the clear; the contents are not",
      "application data",
    ],
    [
      "TLS · session resumption and 0-RTT",
      "Resuming an earlier session can take zero round trips, but the first",
    ],
    [
      "HTTP · the request line (RFC 9112)",
      "the path names what you want, for the first time in this whole",
      "GET / HTTP/1.1",
    ],
    [
      "HTTP · the Host header (RFC 9110)",
      "this header says which site on it, so one IP address can serve a",
      "Host: example.com",
    ],
    ["HTTP · status codes", "The first digit is usually enough", "200 OK"],
    [
      "HTTP · message framing",
      "Without it the receiver cannot tell where this response ends and the",
      "Content-Length",
    ],
    [
      "HTTP/2 and HTTP/3 (RFC 9113, RFC 9114)",
      "binary, compressed, with many requests interleaved on one connection",
      "HTTP/3",
    ],
    [
      "NAT · address and port translation (RFC 3022)",
      "At the router it gets new MACs, as at every hop, plus a new source",
      "203.0.113.7",
    ],
    [
      "NAT · the translation table",
      "anything arriving for 61001 is changed back to 54312 and sent to",
      "conntrack",
    ],
    [
      "NAT · why inbound needs a forwarded port",
      "There is no row until a machine inside starts a connection, so an",
    ],
    [
      "Troubleshooting · reading a failure by layer",
      "The error names the layer",
    ],
    [
      "Troubleshooting · refused versus timed out",
      "Refused in milliseconds means you reached the far end",
      "curl: (7)",
    ],
    [
      "Capture · reading the bytes",
      "the bytes themselves, every header, exactly as sent",
      "tcpdump -X",
    ],
    [
      "Performance · round trips and latency",
      "The cost is four exchanges that must complete in sequence before any",
      "time_appconnect",
    ],
    [
      "MTU and header overhead",
      "The frame on the first cable is 75 bytes, 54 of them addressing",
      "mtu 1500",
    ],
    [
      "Performance · connection reuse",
      "A second request on the same connection skips DNS, TCP and TLS and",
    ],
  ];

  /** what a reader must meet in standing prose, without a click */
  const CORE: [string, string][] = [
    ["two addresses, not one", "The MAC address is for this cable"],
    [
      "the next hop is not the destination",
      "In the same frame, the destination MAC is the router's and the",
    ],
    ["ARP comes before anything", "IP cannot send a packet on its own"],
    [
      "DNS is a separate request",
      "DNS is a separate request that must finish before yours starts",
    ],
    [
      "a port names a program",
      "An address finds the machine. A port finds the program",
    ],
    [
      "the handshake costs a round trip",
      "TCP costs one round trip before any data moves",
    ],
    [
      "TLS makes two promises",
      "TLS proves who the server is, then encrypts the traffic",
    ],
    [
      "encryption does not hide the conversation",
      "Encryption hides the content, not who is talking, when, or how much",
    ],
    [
      "HTTP is a line and some headers",
      "The whole of HTTP is a line, some headers, a blank line and a body",
    ],
    [
      "what NAT actually does",
      "Four fields rewritten, two checksums recomputed, one row added to a",
    ],
    [
      "a packet is not a parcel",
      "Every hop rewrites the packet, and the NAT also changes its return",
    ],
    ["the addressing is most of a small packet", "Every layer adds a header"],
    ["an error names its layer", "The error names the layer"],
    ["distance is the cost", "Nearly all of a page load is distance and setup"],
  ];

  /** named by one of those indexes, and deliberately not here */
  const OMITTED: [string, string][] = [
    [
      "Using HTTP cookies",
      "state on top of a finished connection, not part of making one",
    ],
    [
      "HTTP caching",
      "what to do with an answer you already have; the page is about getting the first one",
    ],
    [
      "HTTP conditional requests",
      "the same: a refinement of a request that already works",
    ],
    [
      "HTTP range requests",
      "the same, and it needs a working connection to be interesting",
    ],
    [
      "HTTP authentication",
      "who you are to the application, not how the bytes reached it",
    ],
    [
      "Cross-Origin Resource Sharing (CORS)",
      "a browser rule about what a page may read, enforced after the response arrives",
    ],
    [
      "Content Security Policy (CSP)",
      "a browser policy, not a property of the network",
    ],
    [
      "Permissions Policy",
      "a browser policy too, and about what a page may do rather than how it arrived",
    ],
    [
      "Content negotiation",
      "headers the server reads once the request has arrived",
    ],
    [
      "Compression in HTTP",
      "a transformation of the body; the delivery is unchanged",
    ],
    ["Media types (MIME types)", "what the body is, not how it travelled"],
    ["HTTP Client hints", "more headers, same delivery"],
    [
      "Browser detection using the user agent string",
      "a practice, not a mechanism",
    ],
    [
      "Network Error Logging (NEL)",
      "a reporting system built on top of all of this",
    ],
    [
      "Redirections in HTTP",
      "a second request, which is this page again rather than something new",
    ],
    [
      "Proxy servers and tunneling",
      "a fourth machine in the path; the page's path is already four machines long",
    ],
    [
      "Protocol upgrade mechanism",
      "WebSocket and friends, after everything here has already happened",
    ],
    [
      "IPv6 addressing in full",
      "named where it matters — NAT, and why it exists — but the simulation is IPv4 throughout",
    ],
    [
      "Wi-Fi, 802.11 and the radio layer",
      "layer 1 and part of 2 over the air; the house drawn here is wired",
    ],
    [
      "BGP and how an ISP picks a path",
      "the page stops at the ISP edge on purpose; past it is somebody else's table",
    ],
    [
      "QUIC's own handshake",
      "named beside HTTP/3, not drawn — it would be a second page, not a section",
    ],
  ];

  const words = (s: string) => s.trim().split(/\s+/);
  const prosey = (w: string) => /^[a-zA-Z]{2,}$/.test(w);

  it("holds every row to a sentence rather than a keyword", () => {
    for (const [section, prose] of COVERED) {
      const w = words(prose);
      expect(
        w.length,
        `${section}: "${prose}" is not a phrase`,
      ).toBeGreaterThanOrEqual(5);
      expect(
        prose.length,
        `${section}: "${prose}" is too short`,
      ).toBeGreaterThanOrEqual(24);
      expect(
        w.filter(prosey).length,
        `${section}: "${prose}" is all identifiers`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  for (const [section, prose, literal] of COVERED) {
    it(`explains "${section}"`, () => {
      expect(text.includes(prose), `${section} :: ${prose}`).toBe(true);
      if (literal) {
        expect(text.includes(literal), `${section} :: ${literal}`).toBe(true);
      }
    });
  }

  for (const [concept, prose] of CORE) {
    it(`teaches "${concept}" without a click`, () => {
      expect(standing.includes(prose), `${concept} :: ${prose}`).toBe(true);
    });
  }

  it("keeps the omission list honest", () => {
    for (const [section, why] of OMITTED) {
      expect(section.length, "a section with no name").toBeGreaterThan(2);
      expect(why.length, `${section} has no stated reason`).toBeGreaterThan(8);
    }
    expect(COVERED.length).toBeGreaterThan(OMITTED.length * 2);
  });

  it("names every section once", () => {
    const seen = new Set<string>();
    for (const [section] of COVERED) {
      expect(seen.has(section), `${section} is listed twice`).toBe(false);
      seen.add(section);
    }
  });

  it("ends the guide on the frame the simulation sends", () => {
    /* the page's own continuity claim, checked against the built page: the
       rail's last layer is the request, and the hex the guide dumps is the
       first six bytes of the frame Part II then carries */
    expect(text).toContain("HTTP request");
    expect(text).toContain("f09f c211 aa01");
    expect(text).toContain("of 75 bytes on the wire");
  });
});
