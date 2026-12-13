/**
 * /network Part I — one request, built in front of the reader.
 *
 * The same shape as the Terraform and Ansible guides, for the same reason:
 * a page that opens on a running simulation teaches the machinery to
 * someone who already knows it. So this one starts with a name typed into
 * a browser bar and nothing else, and adds one layer at a time until the
 * rail holds a whole frame.
 *
 * ── the rail is not a mock-up ────────────────────────────────────────────
 *
 * The growing pane on the left is THE SIMULATION'S OWN FRAME: the outbound
 * `GET /` as it leaves the laptop, taken straight out of `network-flow.ts`
 * and laid out field by field. Each field is tagged with the step that
 * earns it, so by step 10 the reader has watched the exact bytes Part II
 * then sends across eight devices. `tests/network-guide.test.ts` asserts
 * that — every field of the real frame appears once, in wire order, and
 * the byte count of the finished rail equals the frame's own length.
 *
 * Nothing here is invented hex. If the rail and the simulation ever
 * disagree, the tests fail rather than the reader being misled.
 *
 * ── wire order, not stack order ──────────────────────────────────────────
 *
 * A stack encapsulates inside-out: HTTP exists first, and each layer below
 * wraps it. The wire carries the result outside-in, and so does a capture,
 * and so does this rail — Ethernet at the top, the request at the bottom.
 * That is also the order in which the questions arise ("which cable?",
 * "which machine?", "which program?", "which conversation?"), which is why
 * the fourteen steps read down the frame rather than up it.
 */

import { STEPS as FLOW_STEPS, frameLength, type Frame } from "./network-flow";

/* ── the frame the rail builds ─────────────────────────────────────────── */

const requestStep = FLOW_STEPS.find(step => step.id === "request");
if (!requestStep) throw new Error("network-flow has no `request` step");

/** the outbound GET, as it leaves the laptop on the first cable */
export const REQUEST: Frame = requestStep.hops[0].frame;

export const LAST_STEP = 14;

/**
 * Which step earns each field, keyed `<layer> · <field>`.
 *
 * The split inside a layer is deliberate. A reader meets the two TCP ports
 * when the question is "which program gets this?", and the sequence and
 * window numbers only once there is a stream to count — so TCP arrives in
 * two instalments rather than as a ten-field wall nobody reads.
 */
const FIELD_STEP: Record<string, number> = {
  /* step 3 · there are two addresses, and this is the near one */
  "Ethernet II · Destination MAC": 3,
  "Ethernet II · Source MAC": 3,
  "Ethernet II · EtherType": 3,

  /* step 5 · the name has become an address, so the far one can be written */
  "IPv4 · Version · IHL": 5,
  "IPv4 · Source address": 5,
  "IPv4 · Destination address": 5,
  "IPv4 · Protocol": 5,

  /* step 6 · the fields that exist because there are hops in between */
  "IPv4 · DSCP · ECN": 6,
  "IPv4 · Total length": 6,
  "IPv4 · Identification": 6,
  "IPv4 · Flags · Fragment offset": 6,
  "IPv4 · TTL": 6,
  "IPv4 · Header checksum": 6,

  /* step 7 · which program */
  "TCP · Source port": 7,
  "TCP · Destination port": 7,

  /* step 8 · which conversation, and how much of it has arrived */
  "TCP · Sequence number": 8,
  "TCP · Acknowledgement": 8,
  "TCP · Data offset": 8,
  "TCP · Flags": 8,
  "TCP · Window": 8,
  "TCP · Checksum": 8,
  "TCP · Urgent pointer": 8,
  /* a GET carries no TCP options; the SYN that opened the stream did, and
     step 8 shows that one in an inset rather than pretending otherwise */

  /* step 9 · the seal */
  "TLS application data · Record type": 9,
  "TLS application data · Record version": 9,
  "TLS application data · Record length": 9,
  "TLS application data · Ciphertext": 9,

  /* step 10 · the thing the reader came for */
  "HTTP request · Request line": 10,
  "HTTP request · Host": 10,
  "HTTP request · User-Agent": 10,
  "HTTP request · Accept": 10,
  "HTTP request · End of headers": 10,
};

export type RailLine = {
  step: number;
  kind: "layer" | "field";
  /** the name in the left column */
  text: string;
  /** the meaning in the right column, for a field */
  value?: string;
  /** how many bytes it puts on the wire; zero for a layer heading */
  bytes: number;
  /** OSI number, for a layer heading */
  osi?: number;
  /** what this header is for, for a layer heading */
  summary?: string;
  /** the sentence worth knowing, where the frame carries one */
  note?: string;
  /** true for the plaintext the wire never carried */
  offWire?: boolean;
};

/**
 * The rail: the request frame, flattened to lines, each tagged with the step
 * at which it arrives. A layer heading arrives with the first of its fields,
 * because a heading over nothing is a promise rather than a fact.
 */
export const RAIL: RailLine[] = REQUEST.blocks.flatMap(block => {
  const fields = block.fields.map(field => {
    const key = `${block.name} · ${field.name}`;
    const step = FIELD_STEP[key];
    if (step === undefined) throw new Error(`no step for rail field: ${key}`);
    return {
      step,
      kind: "field" as const,
      text: field.name,
      value: field.value,
      bytes: block.offWire ? 0 : field.bytes.length,
      note: field.note,
      offWire: block.offWire,
    };
  });
  const head: RailLine = {
    step: Math.min(...fields.map(field => field.step)),
    kind: "layer",
    text: block.name,
    bytes: 0,
    osi: block.osi,
    summary: block.summary,
    offWire: block.offWire,
  };
  return [head, ...fields];
});

/** the rail as it stands at the end of a given step */
export const railAt = (step: number): (RailLine & { fresh: boolean })[] =>
  RAIL.filter(line => line.step <= step).map(line => ({
    ...line,
    fresh: line.step === step,
  }));

/** how many bytes of real wire the rail accounts for at a given step */
export const bytesAt = (step: number) =>
  railAt(step).reduce((n, line) => n + line.bytes, 0);

/** the finished frame's length on the wire, for the rail's own header */
export const WIRE_BYTES = frameLength(REQUEST);

/* ── what it prints ────────────────────────────────────────────────────── */

export type OutLine = {
  text: string;
  kind: "plain" | "head" | "note" | "ok" | "bad" | "sent" | "recv";
};

const o = (kind: OutLine["kind"], text: string): OutLine => ({ kind, text });

/**
 * The output pane, per step. Written out rather than generated, because the
 * thing being taught IS the shape of what these tools print — the column
 * nobody explains in `ip neigh`, the `;; ANSWER SECTION:` header, the dot
 * that means "no flags but ACK" in tcpdump. A generator would tidy exactly
 * those away.
 */
const TRANSCRIPT: Record<number, OutLine[]> = {
  3: [
    o("sent", "$ ip -br link show eth0"),
    o("plain", "eth0  UP  a4:83:e7:1c:9d:40 <BROADCAST,MULTICAST,UP,LOWER_UP>"),
    o("plain", ""),
    o("sent", "$ ip -br addr show eth0"),
    o("plain", "eth0  UP  192.168.1.42/24 fe80::a683:e7ff:fe1c:9d40/64"),
    o(
      "note",
      "one interface, two addresses, and neither can do the other's job",
    ),
  ],
  4: [
    o("sent", "$ ip neigh"),
    o("plain", "192.168.1.1 dev eth0 lladdr f0:9f:c2:11:aa:01 REACHABLE"),
    o("plain", "192.168.1.17 dev eth0 lladdr 3c:22:fb:0d:41:9e STALE"),
    o(
      "note",
      "REACHABLE was confirmed recently; STALE will be checked before it is trusted again",
    ),
    o("plain", ""),
    o("sent", "$ tcpdump -ni eth0 -e arp"),
    o(
      "plain",
      "a4:83:e7:1c:9d:40 > ff:ff:ff:ff:ff:ff, ARP, Request who-has 192.168.1.1 tell 192.168.1.42, length 28",
    ),
    o(
      "recv",
      "f0:9f:c2:11:aa:01 > a4:83:e7:1c:9d:40, ARP, Reply 192.168.1.1 is-at f0:9f:c2:11:aa:01, length 28",
    ),
    o(
      "note",
      "-e prints the Ethernet addresses. the question went to everyone; the answer came back to one machine",
    ),
  ],
  5: [
    o("sent", "$ cat /etc/resolv.conf"),
    o("plain", "nameserver 1.1.1.1"),
    o("note", "put there by DHCP, from the router, when the laptop joined"),
    o("plain", ""),
    o("sent", "$ dig +short example.com"),
    o("plain", "93.184.216.34"),
    o("plain", ""),
    o("sent", "$ dig example.com"),
    o("head", ";; QUESTION SECTION:"),
    o("plain", ";example.com.            IN      A"),
    o("plain", ""),
    o("head", ";; ANSWER SECTION:"),
    o("ok", "example.com.     86400   IN      A       93.184.216.34"),
    o("plain", ""),
    o("note", ";; Query time: 14 msec"),
    o("note", ";; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)"),
  ],
  6: [
    o("sent", "$ ip route"),
    o("ok", "default via 192.168.1.1 dev eth0 proto dhcp metric 100"),
    o(
      "plain",
      "192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.42",
    ),
    o(
      "note",
      "two rules. 93.184.216.34 matches neither prefix, so it takes the default",
    ),
    o("plain", ""),
    o("sent", "$ traceroute -n example.com"),
    o("plain", " 1  192.168.1.1      0.9 ms"),
    o("plain", " 2  203.0.113.1      8.4 ms"),
    o("plain", " 3  62.115.49.165   11.2 ms"),
    o("plain", " 4  * * *"),
    o("plain", " 5  93.184.216.34   23.7 ms"),
    o(
      "note",
      "hop 4 answers nothing and forwards fine; a router may decline to speak for itself",
    ),
  ],
  7: [
    o("sent", "$ ss -tnp"),
    o(
      "head",
      "State   Recv-Q  Send-Q      Local Address:Port      Peer Address:Port",
    ),
    o(
      "ok",
      'ESTAB   0       0           192.168.1.42:54312      93.184.216.34:443   users:(("curl",pid=4412,fd=5))',
    ),
    o(
      "plain",
      'ESTAB   0       0           192.168.1.42:54318      93.184.216.34:443   users:(("curl",pid=4417,fd=5))',
    ),
    o(
      "note",
      "same machine, same server, same port 443 — only the source port tells them apart",
    ),
  ],
  8: [
    o("sent", "$ tcpdump -ni eth0 'tcp port 443'"),
    o(
      "plain",
      "192.168.1.42.54312 > 93.184.216.34.443: Flags [S], seq 1829301, win 64240, options [mss 1460,sackOK,TS val 91 ecr 0,nop,wscale 7], length 0",
    ),
    o(
      "recv",
      "93.184.216.34.443 > 192.168.1.42.54312: Flags [S.], seq 3901772, ack 1829302, win 65160, options [mss 1460,sackOK,TS val 55 ecr 91,nop,wscale 7], length 0",
    ),
    o(
      "sent",
      "192.168.1.42.54312 > 93.184.216.34.443: Flags [.], ack 3901773, win 502, length 0",
    ),
    o(
      "note",
      "three packets, zero bytes of data, and now both sides agree where the counting starts",
    ),
  ],
  9: [
    o(
      "sent",
      "$ openssl s_client -connect example.com:443 -servername example.com",
    ),
    o(
      "plain",
      "depth=2 C = US, O = DigiCert Inc, CN = DigiCert Global Root G2",
    ),
    o("plain", "verify return:1"),
    o("head", "SSL-Session:"),
    o("ok", "    Protocol  : TLSv1.3"),
    o("ok", "    Cipher    : TLS_AES_128_GCM_SHA256"),
    o("plain", "    ALPN protocol: h2"),
    o("plain", "    Verify return code: 0 (ok)"),
    o(
      "note",
      "the certificate proves the name. the key exchange keeps the bytes private. they are two different promises",
    ),
  ],
  10: [
    o("sent", "$ curl -v --http1.1 https://example.com/"),
    o("sent", "> GET / HTTP/1.1"),
    o("sent", "> Host: example.com"),
    o("sent", "> User-Agent: curl/8.7.1"),
    o("sent", "> Accept: */*"),
    o("sent", ">"),
    o("recv", "< HTTP/1.1 200 OK"),
    o("recv", "< Content-Type: text/html; charset=UTF-8"),
    o("recv", "< Content-Length: 1256"),
    o("recv", "<"),
    o("plain", "<!doctype html>"),
    o(
      "note",
      "a line, some headers, a blank line, a body. that is the whole protocol",
    ),
    o(
      "note",
      "drop --http1.1 and curl negotiates HTTP/2: same method, same headers, binary on the wire",
    ),
  ],
  11: [
    o("note", "# on the router, not the laptop"),
    o("sent", "$ conntrack -L -p tcp --dport 443"),
    o(
      "plain",
      "tcp 6 431999 ESTABLISHED src=192.168.1.42 dst=93.184.216.34 sport=54312 dport=443",
    ),
    o(
      "ok",
      "              [REPLY] src=93.184.216.34 dst=203.0.113.7 sport=443 dport=61001",
    ),
    o(
      "plain",
      "tcp 6 431988 ESTABLISHED src=192.168.1.31 dst=17.253.144.10 sport=51904 dport=443",
    ),
    o(
      "plain",
      "              [REPLY] src=17.253.144.10 dst=203.0.113.7 sport=443 dport=61004",
    ),
    o(
      "note",
      "two machines, one public address, two rows. the port number is the whole of the difference",
    ),
    o(
      "note",
      "with IPv6 there is no table at all: every machine has its own address and the reply finds it",
    ),
  ],
  12: [
    o("sent", "$ tcpdump -ni eth0 -X -c1 'tcp port 443'"),
    o("plain", "0x0000:  f09f c211 aa01 a483 e71c 9d40 0800 4500"),
    o("plain", "0x0010:  003d 2b20 4000 4006 17ee c0a8 012a 5db8"),
    o("plain", "0x0020:  d822 d428 01bb 0000 0002 0000 0002 5018"),
    o("plain", "0x0030:  faf0 1e4a 0000 1703 0300 62"),
    o(
      "note",
      "bytes 0-13 Ethernet, 14-33 IPv4, 34-53 TCP. fifty-four bytes of addressing, then the record",
    ),
    o("plain", ""),
    o("sent", "$ ip link show eth0 | head -1"),
    o(
      "plain",
      "2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel",
    ),
  ],
  13: [
    o("sent", "$ curl https://nope.example.com/"),
    o("bad", "curl: (6) Could not resolve host: nope.example.com"),
    o("plain", ""),
    o("sent", "$ curl https://example.com:8443/"),
    o(
      "bad",
      "curl: (7) Failed to connect to example.com port 8443: Connection refused",
    ),
    o("plain", ""),
    o("sent", "$ curl --max-time 5 https://192.0.2.9/"),
    o("bad", "curl: (28) Connection timed out after 5001 milliseconds"),
    o("plain", ""),
    o("sent", "$ curl https://expired.example.com/"),
    o("bad", "curl: (60) SSL certificate problem: certificate has expired"),
    o("plain", ""),
    o(
      "sent",
      "$ curl -s -o /dev/null -w '%{http_code}\\n' https://example.com/",
    ),
    o("recv", "502"),
    o(
      "note",
      "the last one is not a network failure at all. everything worked, and the far end said so",
    ),
  ],
  14: [
    o(
      "sent",
      "$ curl -o /dev/null -s -w 'dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}  total %{time_total}\\n' https://example.com/",
    ),
    o("ok", "dns 0.021  tcp 0.068  tls 0.119  first byte 0.192  total 0.195"),
    o("note", "each number is the clock at that moment, not a duration"),
    o("plain", ""),
    o("plain", "  dns          21 ms   one round trip to the resolver"),
    o("plain", "  tcp          47 ms   one round trip to the server"),
    o("plain", "  tls          51 ms   one more, for TLS 1.3"),
    o("plain", "  first byte   73 ms   the request out, the answer back"),
    o("plain", "  the page      3 ms   actually moving the bytes"),
    o(
      "note",
      "four round trips before one byte of HTML. the simulation below draws them",
    ),
  ],
};

export const outputAt = (step: number): OutLine[] => TRANSCRIPT[step] ?? [];

/* ── the steps ─────────────────────────────────────────────────────────── */

export type Keyword = {
  word: string;
  what: string;
  /** the sentence about what happens when it is missing or wrong */
  without?: string;
  /**
   * True for a gloss on an idea rather than a literal to find on screen —
   * "encapsulation", "a broadcast domain". Everything else must be visible
   * at its own step, and `tests/network-guide.test.ts` holds it to that.
   */
  idea?: true;
};

export type Shell = { text: string; note?: string };

export type Inset = {
  title: string;
  /** the figure itself: a capture, a table, a worked sum */
  body: string[];
  note: string;
};

export type Step = {
  n: number;
  title: string;
  lead: string;
  shell?: Shell[];
  keywords?: Keyword[];
  insets?: Inset[];
  /** The step\'s point, when the lead has not already made it. */
  takeaway?: string;
};

export const STEPS: Step[] = [
  {
    n: 1,
    title: "One name",
    lead: "You type `example.com` and press return. That is not an address: it does not say which cable, which machine or which program. The server has never heard of you. This page covers how that gap is closed, and nearly all of it happens before the first byte of the page comes back.",
    keywords: [
      {
        word: "the stack",
        idea: true,
        what: "Four or five layers, each solving one problem and passing the rest down. It grew piece by piece rather than being designed at once.",
      },
      {
        word: "encapsulation",
        idea: true,
        what: "Each layer wraps what the layer above gave it in its own header and does not look inside. That is why a router can forward a packet it cannot read.",
      },
    ],
    takeaway:
      "A URL names what you want. The stack turns it into bytes on one specific wire.",
  },
  {
    n: 2,
    title: "The URL, taken apart",
    lead: "Before anything is sent, the browser splits the URL into parts, and a different layer handles each. Two parts never leave the laptop. Knowing which is which turns a failure from a guess into a reading.",
    keywords: [
      {
        word: "https",
        what: "The scheme. It sets the default port (443) and means a TLS handshake comes before any HTTP.",
      },
      {
        word: "example.com",
        what: "The host, the only part that needs DNS. It is also sent to the server in the `Host:` header, because one address may serve hundreds of names.",
      },
      {
        word: ":443",
        what: "The port. Usually left out, because the scheme implies it. With `:8443` the browser connects there and still uses TLS: the scheme sets the protocol, not the port.",
      },
      {
        word: "/index.html",
        what: "The path. It is the first line of the request, not part of the addressing.",
        without:
          "A path is not a file. The server may return a file, a database row or nothing, and the URL cannot tell you which.",
      },
      {
        word: "#top",
        what: "The fragment. It is never sent: the browser fetches the whole document and then scrolls. A server log cannot show which section someone read.",
      },
    ],
    insets: [
      {
        title: "the line, labelled",
        body: [
          "  https://example.com:443/index.html?q=1#top",
          "  └─┬─┘   └────┬────┘ └┬┘└────┬────┘└─┬─┘└┬┘",
          "    │          │       │      │       │   └ fragment · never sent",
          "    │          │       │      │       └ query · sent, part of the path",
          "    │          │       │      └ path · the first line of the request",
          "    │          │       └ port · which program on that machine",
          "    │          └ host · the only part DNS is asked about",
          "    └ scheme · which protocol, and therefore which default port",
        ],
        note: "Two of the seven parts never cross a wire: the fragment stays in the browser, and the port is usually implied.",
      },
    ],
    takeaway:
      "Seven parts, three jobs: find the machine, find the program, ask for the thing.",
  },
  {
    n: 3,
    title: "Two addresses",
    lead: "Every interface has two addresses, and both are needed. A MAC address is fixed in the card, flat, and means nothing beyond its own cable. An IP address is handed out, hierarchical, and means the same thing everywhere. The frame's first three fields are the MAC part, so the rail starts there.",
    shell: [
      { text: "$ ip -br link show eth0", note: "the address of the card" },
      { text: "$ ip -br addr show eth0", note: "the address of the machine" },
    ],
    keywords: [
      {
        word: "a4:83:e7:1c:9d:40",
        what: "Six bytes. The first three are the OUI, bought from the IEEE by the card's maker; the maker assigns the last three. There is no structure to route on, so MACs stay on their cable.",
      },
      {
        word: "Destination MAC",
        what: "The next device on this wire: the router, not the server. The server's address is not in this header; it appears in the IP header.",
        without:
          "A common mistake: the destination MAC and the destination IP almost never name the same machine.",
      },
      {
        word: "EtherType",
        what: "Two bytes saying what the next header is: `0x0800` for IPv4, `0x0806` for ARP, `0x86dd` for IPv6. Without it the receiver cannot parse the rest.",
      },
      {
        word: "192.168.1.42/24",
        what: "The address, and how much of it is the network. `/24` means the first 24 bits, so 192.168.1.anything is on this wire and everything else is not.",
      },
      {
        word: "a broadcast domain",
        idea: true,
        what: "Everything one frame can reach without a router. A switch extends it; a router ends it. Diagrams that draw the house as a cloud hide this boundary.",
      },
    ],
    insets: [
      {
        title: "same wire or not",
        body: [
          "  address   192.168.1.42    11000000 10101000 00000001 00101010",
          "  mask /24                  ████████ ████████ ████████",
          "  network   192.168.1.0     11000000 10101000 00000001",
          "",
          "  192.168.1.1     first 24 bits match  → same wire, speak directly",
          "  93.184.216.34   they do not          → give it to the router",
        ],
        note: "The laptop does this check for every packet. The result decides whether the destination MAC is the server's or the router's; nothing else in the frame changes.",
      },
    ],
    takeaway:
      "The MAC address is for this cable; the IP address is for the machine. A frame carries both.",
  },
  {
    n: 4,
    title: "ARP · who has 192.168.1.1?",
    lead: "The frame must go to the router, but the laptop only knows the router's IP address, and Ethernet carries MACs. So it shouts the question at every machine on the segment and waits for the owner to answer.",
    shell: [
      {
        text: "$ ip neigh",
        note: "the ARP cache, which is where the answer is kept",
      },
      {
        text: "$ tcpdump -ni eth0 -e arp",
        note: "the question and the answer, two frames",
      },
    ],
    keywords: [
      {
        word: "ff:ff:ff:ff:ff:ff",
        what: "The broadcast address. A switch does not look it up; it floods it out of every port, which costs every machine on the segment.",
      },
      {
        word: "who-has 192.168.1.1 tell 192.168.1.42",
        what: "The whole ARP request: my IP and MAC are these, whoever holds that IP please answer. Opcode 1 is the question, opcode 2 the reply.",
      },
      {
        word: "REACHABLE",
        what: "The cache state. Confirmed recently, so it is used without asking. `STALE` means it will be checked again before use.",
        without:
          "Without a cache every single packet would begin with a broadcast, and a busy segment would be mostly broadcasts.",
      },
      {
        word: "ip neigh",
        what: "The modern Linux form of `arp -a`. IPv6 fills the same table with Neighbour Discovery.",
      },
      {
        word: "trust",
        idea: true,
        what: "Nothing here is authenticated. Whoever answers first is believed, so a machine that answers for an address it does not hold receives that traffic. That is ARP spoofing, and the protocol cannot prevent it.",
      },
    ],
    insets: [
      {
        title: "what the switch learned while that happened",
        body: [
          "  port  MAC                 learned from",
          "  1     a4:83:e7:1c:9d:40   the laptop's ARP request",
          "  3     f0:9f:c2:11:aa:01   the router's reply",
          "  4     —                   the printer has never spoken",
        ],
        note: "A switch learns from source addresses alone, so it never learns a machine that stays silent. Frames for the printer are flooded out of every port until it sends something.",
      },
    ],
    takeaway:
      "IP cannot send a packet on its own. Each one needs a MAC address first, and ARP finds it.",
  },
  {
    n: 5,
    title: "DNS · the name becomes an address",
    lead: "Now the other address. `example.com` is not routable; 93.184.216.34 is. Turning one into the other is a complete request of its own, with its own packets, server and round trip, and it must finish before the real request starts. A slow resolver makes every site slow.",
    shell: [
      {
        text: "$ cat /etc/resolv.conf",
        note: "which resolver, and who said so",
      },
      { text: "$ dig +short example.com", note: "the answer alone" },
      { text: "$ dig example.com", note: "the answer, and where it came from" },
    ],
    keywords: [
      {
        word: "A",
        what: "The record type: a name to an IPv4 address. `AAAA` is the same for IPv6, `CNAME` points to another name, `MX` says where mail goes.",
      },
      {
        word: "86400",
        what: "The TTL in seconds: how long this answer may be cached. One day here. This is why a DNS change spreads slowly, and why the TTL is lowered before a planned move.",
      },
      {
        word: "1.1.1.1#53",
        what: "The resolver that was asked, and its port: 53, over UDP, because one question and one answer each fit in a packet.",
        without:
          "An answer too big for one datagram sets the truncated bit, and the resolver retries over TCP.",
      },
      {
        word: "a recursive resolver",
        idea: true,
        what: "The server that does the lookups for you. Your laptop asks one question; the resolver may ask three, and caches the answers for the next client.",
      },
      {
        word: "/etc/resolv.conf",
        what: "Where the laptop's resolver is set, usually by the router's DHCP when the laptop joined the network.",
      },
      {
        word: "Source address",
        what: "With the server's address known, the IP header can be written: source, destination, and which protocol is inside. These stay the same all the way to the server, unlike the MACs, which change at every hop.",
      },
    ],
    insets: [
      {
        title: "the three questions behind one answer",
        body: [
          "  $ dig +trace example.com",
          "",
          "  .            NS   a.root-servers.net.      who handles .com?",
          "  com.         NS   a.gtld-servers.net.      who handles example.com?",
          "  example.com. A    93.184.216.34            and the answer",
        ],
        note: "Three questions, from most general to most specific; none of the three servers knows the whole answer. The TTL means the resolver does this once a day.",
      },
    ],
    takeaway:
      "DNS is a separate request that must finish before yours starts, and the most common thing to fail.",
  },
  {
    n: 6,
    title: "The next hop is not the destination",
    lead: "In the same frame, the destination MAC is the router's and the destination IP is the server's. The IP addresses say where the packet is going; the MACs say who handles it next. Only the MACs are rewritten at every hop.",
    shell: [
      { text: "$ ip route", note: "the whole decision, two lines long" },
      { text: "$ traceroute -n example.com", note: "the hops, made to answer" },
    ],
    keywords: [
      {
        word: "default via 192.168.1.1",
        what: "The route of last resort. Anything that matches no other line goes here, which on a laptop is the whole internet.",
      },
      {
        word: "longest prefix match",
        idea: true,
        what: "When two routes match, the more specific one wins. `192.168.1.0/24` beats `0.0.0.0/0` for a local address. Every routing table is read this way.",
      },
      {
        word: "TTL",
        what: "Time to live: a hop counter, not a clock. Each router subtracts one; at zero the packet is dropped and an ICMP message is sent back. It stops packets circling forever in a routing loop.",
      },
      {
        word: "Header checksum",
        what: "Covers the IP header only, not the data. It is recomputed at every hop, because the TTL inside it changes.",
      },
      {
        word: "Don't fragment",
        what: "A flag asking routers not to fragment the packet. If it is too big for the next link it is dropped and an ICMP message says so, which is how a sender finds the smallest link on the path.",
      },
      {
        word: "Total length",
        what: "Header plus payload, in bytes. Ethernet has no length field, so the size is written only here.",
      },
    ],
    insets: [
      {
        title: "how traceroute works",
        body: [
          "  send with TTL 1   →  first router drops it, replies: Time Exceeded",
          "  send with TTL 2   →  second router drops it, replies: Time Exceeded",
          "  send with TTL 3   →  third router drops it, replies: Time Exceeded",
          "  ...                                                              ",
          "  send with TTL 9   →  the server answers for itself",
        ],
        note: "There is no trace protocol. Traceroute sends packets with TTL 1, 2, 3 and so on, and prints each router that reports the drop. A row of asterisks means that router forwards traffic but does not reply.",
      },
    ],
    takeaway:
      "The MACs change at every hop. The IP addresses do not. That is the split between layers 2 and 3.",
  },
  {
    n: 7,
    title: "Ports · one address, many programs",
    lead: "The packet can now reach the server, which may have forty programs waiting. The address finds the machine; the port finds the program. The laptop picks its own port for each connection, so two connections to the same server stay separate.",
    shell: [
      { text: "$ ss -tnp", note: "every open connection, and whose it is" },
    ],
    keywords: [
      {
        word: "443",
        what: "The destination port, where the web server listens. Ports under 1024 are well-known ports that only root may bind.",
      },
      {
        word: "54312",
        what: "The source port, picked at random from the laptop's ephemeral range (`32768-60999` on Linux, in `/proc/sys/net/ipv4/ip_local_port_range`). Only this connection uses it.",
      },
      {
        word: "the four-tuple",
        idea: true,
        what: "Source address, source port, destination address, destination port. These four identify the connection: the kernel looks up each packet by them, and they keep two downloads from the same site apart.",
      },
      {
        word: "Protocol",
        what: "In the IP header, `6` means a TCP header follows and `17` means UDP. IP has no ports, so this field says which transport to hand the packet to.",
        without:
          "UDP has ports and nothing else: no ordering, retries or connection. DNS uses it because one question and one answer need no setup.",
      },
    ],
    insets: [
      {
        title: "ports worth knowing by sight",
        body: [
          "   22  SSH          443  HTTPS, and HTTP/3 over QUIC",
          "   53  DNS          587  mail submission",
          "   80  HTTP        3306  MySQL",
          "  123  NTP         5432  PostgreSQL",
        ],
        note: "Numbers under 1024 are assigned by IANA. Numbers above 32768 are almost always random source ports.",
      },
    ],
    takeaway:
      "An address finds the machine. A port finds the program. Both addresses and both ports together identify the connection.",
  },
  {
    n: 8,
    title: "The TCP handshake",
    lead: "TCP delivers bytes in order, exactly once, over a network that guarantees none of that. It starts with three packets that carry no data and only agree where counting starts. Read these in a capture and the rest of TCP follows.",
    shell: [
      {
        text: "$ tcpdump -ni eth0 'tcp port 443'",
        note: "[S] is SYN, [S.] is SYN with ACK, [.] is a bare ACK",
      },
    ],
    keywords: [
      {
        word: "Flags",
        what: "One byte. `SYN` opens, `ACK` acknowledges, `FIN` closes, `RST` aborts, `PSH` asks for immediate delivery to the program.",
      },
      {
        word: "Sequence number",
        what: "Counts bytes, not packets, and starts from a random number, because a predictable start lets an outsider inject data.",
      },
      {
        word: "Acknowledgement",
        what: "The next byte expected, not the last received. Everything below it has arrived; anything above it has not yet.",
        without:
          "Nothing is acknowledged individually. One number means everything up to here, so one lost segment holds up those behind it.",
      },
      {
        word: "Window",
        what: "How many more bytes this side can accept before it replies: the free buffer space, sent on every packet. It keeps a fast sender from overwhelming a slow reader.",
      },
      {
        word: "mss 1460",
        what: "The largest segment this side will accept, offered as a TCP option on the SYN. 1500 minus 20 bytes of IP header and 20 of TCP.",
      },
      {
        word: "Checksum",
        what: "Covers the TCP header, the data and a pseudo-header holding both IP addresses. So a NAT that rewrites an address must also fix this checksum.",
      },
    ],
    insets: [
      {
        title: "the sum behind 1460",
        body: [
          "  1500   MTU, what one Ethernet frame may carry",
          "   -20   IPv4 header",
          "   -20   TCP header",
          "  ────",
          "  1460   MSS, the most data one segment can hold",
        ],
        note: "A VPN or tunnel adds a second header to every packet, so the real MSS is smaller. When small requests work and large ones hang, this is usually why.",
      },
    ],
    takeaway:
      "TCP costs one round trip before any data moves. After that it is bookkeeping on these numbers.",
  },
  {
    n: 9,
    title: "TLS encrypts the connection",
    lead: "Everything so far is readable by every device on the path. TLS fixes that on the same connection. Both sides derive the same key without sending it, and the server proves it owns the name you asked for. These are two separate guarantees.",
    shell: [
      {
        text: "$ openssl s_client -connect example.com:443 -servername example.com",
        note: "the handshake, printed",
      },
    ],
    keywords: [
      {
        word: "ClientHello",
        what: "The first TLS message: the versions and ciphers offered, a random number, and in TLS 1.3 a key share sent early so the handshake takes one round trip.",
      },
      {
        word: "SNI",
        what: "Server Name Indication: the hostname, sent in the clear in the first message so a server with many certificates knows which to present. An observer can still read it after everything else is encrypted.",
      },
      {
        word: "TLSv1.3",
        what: "One round trip to a working connection, against two for TLS 1.2, and the certificate is now encrypted. Versions before 1.2 are broken and disabled.",
        without:
          "Resuming an earlier session can take zero round trips, but the first request can then be replayed, so 0-RTT is usually allowed only for reads.",
      },
      {
        word: "Verify return code: 0",
        what: "The chain checked out: signed by an authority your machine trusts, within its dates, and for the name you asked for. Any other code is a failure, and browsers refuse by default.",
      },
      {
        word: "ALPN",
        what: "Negotiated in the handshake: `h2` for HTTP/2, otherwise `http/1.1`. The protocol is settled before the first request, saving a round trip.",
      },
      {
        word: "Record type",
        what: "`23` is application data, the only record type visible after the handshake. The length is in the clear; the contents are not.",
      },
    ],
    insets: [
      {
        title: "the handshake, in four messages",
        body: [
          "  →  ClientHello   versions, ciphers, a random, a key share — and the SNI",
          "  ←  ServerHello   the cipher it picked, and its own key share",
          "  ←  Certificate   the proof of the name, already encrypted in TLS 1.3",
          "  →  Finished      both sides hold the same key. one round trip has passed",
        ],
        note: "Neither side sends the key. Each combines its own secret with the other's public share and gets the same number, so recording the exchange does not help an eavesdropper.",
      },
      {
        title: "what an observer still sees, with TLS working",
        body: [
          "  both IP addresses      who is talking to whom",
          "  both port numbers      that it is HTTPS",
          "  the SNI hostname       which site, by name, in the clear",
          "  record sizes           roughly how big the page is",
          "  timing                 when, how often, and for how long",
        ],
        note: "Encryption hides the content, not who is talking, when, or how much. Anything on the path sees these; that is what traffic analysis uses.",
      },
    ],
    takeaway:
      "TLS proves who the server is, then encrypts the traffic. The certificate does the first; the key exchange does the second.",
  },
  {
    n: 10,
    title: "The request, and the page",
    lead: "After 54 bytes of addressing and the handshake, the request goes out: a line, a few headers, a blank line. On this wire it is inside a TLS record, so the rail shows it greyed: the laptop has it, but the cable carries only ciphertext.",
    shell: [
      {
        text: "$ curl -v --http1.1 https://example.com/",
        note: "> is what went out, < is what came back",
      },
    ],
    keywords: [
      {
        word: "GET / HTTP/1.1",
        what: "Method, path, version. The method says what to do; the path names what you want, for the first time in this whole sequence.",
      },
      {
        word: "Host: example.com",
        what: "Required since HTTP/1.1. The connection reached a machine; this header says which site on it, so one IP address can serve a thousand sites.",
        without:
          "Without it, a correct server answers an HTTP/1.1 request with `400 Bad Request`, because it cannot know which site you meant.",
      },
      {
        word: "200 OK",
        what: "The status line. `2xx` worked, `3xx` go elsewhere, `4xx` client error, `5xx` server error. The first digit is usually enough.",
      },
      {
        word: "Content-Length",
        what: "How many bytes of body follow the blank line. Without it the receiver cannot tell where this response ends and the next begins on the same connection.",
      },
      {
        word: "HTTP/2",
        what: "The same methods, headers and status codes, encoded differently: binary, compressed, with many requests interleaved on one connection. HTTP/3 does the same over QUIC on UDP, with TLS built in.",
      },
    ],
    insets: [
      {
        title: "what the wire did not carry",
        body: [
          "  on the wire     14 B Ethernet + 20 B IPv4 + 20 B TCP + the TLS record",
          "  in the laptop   GET / HTTP/1.1, Host:, User-Agent:, Accept:, blank line",
          "",
          "  a capture shows the first line. It cannot show the second.",
        ],
        note: "The rail greys those five fields and counts them as zero bytes, because the cable carried only ciphertext. Every byte count on this page is of the wire.",
      },
    ],
    takeaway:
      "The whole of HTTP is a line, some headers, a blank line and a body.",
  },
  {
    n: 11,
    title: "One address for the whole house",
    lead: "The frame that leaves the laptop is not the frame that leaves the house. At the router it gets new MACs, as at every hop, plus a new source address and port, because several machines share one public address. Four fields rewritten, two checksums recomputed, one row added to a table.",
    shell: [
      {
        text: "$ conntrack -L -p tcp --dport 443",
        note: "on the router: the table that makes the replies findable",
      },
    ],
    keywords: [
      {
        word: "sport=54312",
        what: "The laptop's port, kept in the table. Outbound it becomes 61001; anything arriving for 61001 is changed back to 54312 and sent to 192.168.1.42.",
      },
      {
        word: "203.0.113.7",
        what: "The one address the rest of the internet sees. Every machine in the house shares it; the port number in the table tells their connections apart.",
      },
      {
        word: "Checksum",
        what: "Both must be recomputed: the IP header checksum because the source address changed, the TCP checksum because its pseudo-header contains that address. Without the second fix every receiver would drop the packets.",
      },
      {
        word: "inbound",
        idea: true,
        what: "There is no row until a machine inside starts a connection, so an unsolicited connection from outside matches nothing and is dropped. This is a side effect of NAT, not a firewall, and it is why a home machine is unreachable until a port is forwarded.",
      },
      {
        word: "IPv6",
        what: "Enough addresses that no machine has to share one, so there is no NAT table and replies route directly. NAT exists because IPv4 ran out of addresses in 2011.",
      },
    ],
    insets: [
      {
        title: "the same request, three cables",
        body: [
          "  laptop → switch    dst MAC router   src 192.168.1.42:54312   TTL 64",
          "  switch → router    dst MAC router   src 192.168.1.42:54312   TTL 64",
          "  router → ISP       dst MAC ISP      src 203.0.113.7:61001    TTL 63",
        ],
        note: "The switch changed nothing: it reads layer 2 and forwards. The router rewrote the MACs, which were only valid on the last cable, decremented the TTL, and replaced the source with its own.",
      },
    ],
    takeaway:
      "Every hop rewrites the packet, and the NAT also changes its return address.",
  },
  {
    n: 12,
    title: "What a capture shows",
    lead: "The frame on the first cable is 75 bytes, 54 of them addressing: 14 for Ethernet, 20 for IPv4 and 20 for TCP, before any of your data. That overhead makes small packets expensive, which is why protocols try to send fewer, larger ones.",
    shell: [
      {
        text: "$ tcpdump -ni eth0 -X -c1 'tcp port 443'",
        note: "one frame, as bytes",
      },
      {
        text: "$ ip link show eth0 | head -1",
        note: "and the ceiling it fits under",
      },
    ],
    keywords: [
      {
        word: "f09f c211 aa01",
        what: "The first six bytes of the capture, and the first field of the rail: the router's MAC. Every field on this page appears in the dump in this order.",
      },
      {
        word: "mtu 1500",
        what: "The largest frame this interface will carry; every other size on the page derives from it. It has been 1500 since Ethernet ran on coaxial cable.",
      },
      {
        word: "0x0030",
        what: "The offset down the left of a hex dump, in bytes from the start of the frame. By byte 54 the addressing is done and the TLS record begins: `1703 03` is record type 23, version 3.3.",
      },
      {
        word: "promiscuous mode",
        idea: true,
        what: "A card normally discards frames not addressed to it. In promiscuous mode it keeps everything it receives, which on a switch is only broadcasts and its own traffic; on old shared-cable Ethernet it was everyone's.",
      },
    ],
    insets: [
      {
        title: "54 bytes of headers per packet",
        body: [
          "  bytes 0-13    Ethernet II   dst MAC, src MAC, type",
          "  bytes 14-33   IPv4          version … src and dst addresses",
          "  bytes 34-53   TCP           ports, sequence, flags, window",
          "  bytes 54-     the payload   here, one TLS record",
        ],
        note: "The same per packet, whether the payload is one byte or 1400. Sending one packet per keystroke spends 98% of the wire on headers; Nagle's algorithm was invented to prevent that.",
      },
    ],
    takeaway:
      "Every layer adds a header. On a small packet the headers are most of the bytes.",
  },
  {
    n: 13,
    title: "Which layer failed",
    lead: "Failures are layered too. Most errors name the layer before you investigate anything. The key distinction is between a refusal and a timeout, because they mean opposite things.",
    shell: [
      { text: "$ curl https://nope.example.com/", note: "nothing resolved" },
      { text: "$ curl https://example.com:8443/", note: "someone said no" },
      {
        text: "$ curl --max-time 5 https://192.0.2.9/",
        note: "nobody said anything",
      },
      {
        text: "$ curl https://expired.example.com/",
        note: "the proof did not check out",
      },
    ],
    keywords: [
      {
        word: "curl: (6)",
        what: "Could not resolve host. DNS failed, so nothing else was attempted. Check the name, then the resolver.",
      },
      {
        word: "curl: (7)",
        what: "Connection refused. The machine answered with RST because nothing listens on that port. The path works; the program is not running.",
      },
      {
        word: "curl: (28)",
        what: "Timed out. The SYN went out and nothing came back: a firewall dropped it, or the route leads nowhere. Silence is deliberate in a way a refusal is not.",
        without:
          "Refused in milliseconds means you reached the far end. Timed out after seconds means you cannot tell whether you reached anything.",
      },
      {
        word: "curl: (60)",
        what: "The certificate failed: expired, wrong name, or signed by no authority your machine trusts. Layers 1 to 4 worked.",
      },
      {
        word: "502",
        what: "Not a network failure. Every layer worked and the request arrived; the server reports that something behind it failed.",
      },
    ],
    insets: [
      {
        title: "the symptom, and the layer to open first",
        body: [
          "  could not resolve      DNS            dig the name",
          "  no route to host       layer 3        ip route, then traceroute",
          "  connection refused     layer 4        ss on the server: is it listening?",
          "  timed out              layer 3 or 4   a firewall, almost always",
          "  certificate problem    layer 6        openssl s_client, check dates and name",
          "  4xx                    layer 7        your request",
          "  5xx                    layer 7        their server",
        ],
        note: "Start from the bottom only when the error says nothing. Usually it already names the layer, and starting with `ping` ignores that.",
      },
    ],
    takeaway:
      "The error names the layer. Refused means you got there; timed out means you cannot prove you did.",
  },
  {
    n: 14,
    title: "Where the time goes",
    lead: "None of these steps is slow on its own. Parsing a header takes nanoseconds; a switch forwards in microseconds. The cost is four exchanges that must complete in sequence before any HTML arrives: DNS, TCP, TLS, then the request. Each is a round trip over a distance that cannot be shortened.",
    shell: [
      {
        text: "$ curl -o /dev/null -s -w 'dns %{time_namelookup} …' https://example.com/",
        note: "curl's own stopwatch, at each milestone",
      },
    ],
    keywords: [
      {
        word: "time_namelookup",
        what: "The clock when DNS finished. Everything else waits for it, so the resolver's distance matters as much as the server's.",
      },
      {
        word: "time_connect",
        what: "The clock when the TCP handshake finished: one round trip to the server, and the first real measure of its distance.",
      },
      {
        word: "time_appconnect",
        what: "The clock when TLS finished: one more round trip under 1.3, two under 1.2. The main reason to use 1.3.",
      },
      {
        word: "time_starttransfer",
        what: "The clock when the first byte of the response arrived: the request out, the server's processing, and the reply back.",
      },
      {
        word: "keep-alive",
        idea: true,
        what: "A second request on the same connection skips DNS, TCP and TLS and costs one round trip instead of four. It is on by default.",
      },
    ],
    insets: [
      {
        title: "four round trips, before one byte of HTML",
        body: [
          "  1  DNS          laptop ⇄ resolver     ~21 ms",
          "  2  TCP SYN      laptop ⇄ server       ~47 ms",
          "  3  TLS 1.3      laptop ⇄ server       ~51 ms",
          "  4  GET          laptop ⇄ server       ~73 ms",
          "",
          "  moving the page itself                  ~3 ms",
        ],
        note: "Setup takes 24 times as long as the transfer. Halving the server's response time saves 3 ms; moving the server 1000 km closer saves 40.",
      },
    ],
    takeaway: "Nearly all of a page load is distance and setup, not transfer.",
  },
];

export const STEP = (n: number) => STEPS.find(step => step.n === n)!;
