"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clipboard,
  Code2,
  Crosshair,
  Database,
  Fingerprint,
  Layers3,
  ListFilter,
  ScanLine,
  Target,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Backtest, DrawdownChart, TimingChart } from "./charts";
import {
  addressPattern,
  getPlaybook,
  profiles,
  sampleAddresses,
  shortAddress,
  type Playbook,
  type Profile,
} from "./data";

const tabs = [
  { label: "Reverse Engineer", icon: ScanLine },
  { label: "Top Whales", icon: Activity },
  { label: "Saved Playbooks", icon: BookOpen },
  { label: "How It Works", icon: CircleHelp },
] as const;
type Tab = (typeof tabs)[number]["label"];

const steps = [
  "Ingesting Fill History",
  "Isolating Entry Triggers",
  "Mapping Leverage & Sizing Curve",
  "Scoring Edge vs. LiquidV Mirror",
];

function Mode() {
  return (
    <span className="mode">
      <i />
      PREVIEW · PAPER MODE
    </span>
  );
}

function HeroGraphic() {
  return (
    <div className="hero-graphic" aria-hidden="true">
      <div className="graphic-top">
        <span>
          <i /> SIGNAL DECOMPOSITION
        </span>
        <Crosshair size={15} />
      </div>
      <svg viewBox="0 0 376 181">
        <defs>
          <pattern
            id="minor-grid"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M22 0H0V22"
              fill="none"
              stroke="#121411"
              strokeOpacity=".10"
            />
          </pattern>
        </defs>
        <rect width="376" height="181" fill="url(#minor-grid)" />
        <path
          d="M0 137L24 143L50 123L77 134L105 103L128 123L151 85L173 109L202 73L223 96L249 52L276 77L302 31L326 51L350 27L376 33"
          stroke="#777b6d"
          strokeWidth="1.4"
          strokeDasharray="4 5"
          fill="none"
        />
        <path
          d="M0 157L24 149L50 154L77 130L105 134L128 112L151 122L173 93L202 98L223 70L249 78L276 54L302 66L326 39L350 45L376 19V181H0Z"
          fill="#B8FF1A"
          fillOpacity=".32"
        />
        <path
          d="M0 157L24 149L50 154L77 130L105 134L128 112L151 122L173 93L202 98L223 70L249 78L276 54L302 66L326 39L350 45L376 19"
          stroke="#121411"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M223 0V181M0 70H376"
          stroke="#121411"
          strokeOpacity=".35"
          strokeDasharray="3 5"
        />
        <circle
          cx="223"
          cy="70"
          r="8"
          fill="#B8FF1A"
          stroke="#121411"
          strokeWidth="1.5"
        />
        <circle cx="223" cy="70" r="2.5" fill="#121411" />
        <path d="M231 70h12l13-13" fill="none" stroke="#121411" />
        <rect
          x="254"
          y="42"
          width="97"
          height="17"
          fill="#FBF9F3"
          stroke="#121411"
        />
        <text x="261" y="54" fontSize="8" fontFamily="JetBrains Mono">
          ENTRY SIGNAL
        </text>
      </svg>
      <div className="graphic-foot">
        <span>
          <i className="solid" /> EXTRACTED RULE
        </span>
        <span>
          <i className="dashed" /> RAW FILLS
        </span>
      </div>
    </div>
  );
}

function Rules({ playbook }: { playbook: Playbook }) {
  return (
    <div>
      {playbook.rules.map((rule, index) => (
        <div className="rule" key={rule.title}>
          <span className="rule-index">0{index + 1}</span>
          <div>
            <h4>{rule.title}</h4>
            <div className="rule-detail">{rule.detail}</div>
          </div>
          <div className="confidence">
            <span>{rule.confidence}%</span>
            <div className="meter">
              <i style={{ width: `${rule.confidence}%` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("Reverse Engineer");
  const [target, setTarget] = useState("");
  const [playbook, setPlaybook] = useState(() =>
    getPlaybook(profiles[0].address),
  );
  const [saved, setSaved] = useState(sampleAddresses);
  const [wallet, setWallet] = useState("");
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [venue, setVenue] = useState("All venues");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"wallet" | Playbook | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const output = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      const existing = localStorage.getItem("trace.saved");
      if (existing) {
        const addresses: unknown = JSON.parse(existing);
        if (Array.isArray(addresses))
          setSaved(
            addresses.filter(
              (address): address is string =>
                typeof address === "string" && addressPattern.test(address),
            ),
          );
      }
      const lastTarget = localStorage.getItem("trace.lastTarget");
      if (lastTarget && addressPattern.test(lastTarget)) {
        setTarget(lastTarget);
        setPlaybook(getPlaybook(lastTarget));
      }
      const session = localStorage.getItem("trace.wallet");
      if (session && addressPattern.test(session)) setWallet(session);
    } catch {}
    setReady(true);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("trace.saved", JSON.stringify(saved));
      localStorage.setItem("trace.wallet", wallet);
    } catch {}
  }, [ready, saved, wallet]);

  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal();
    if (!modal && dialog.current?.open) dialog.current.close();
  }, [modal]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3400);
    return () => clearTimeout(timeout);
  }, [notice]);

  function navigate(next: Tab) {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function scan(address: string) {
    const normalized = address.trim();
    if (!addressPattern.test(normalized)) {
      setError(
        "Enter a full wallet address with 0x followed by 40 hexadecimal characters.",
      );
      return;
    }
    if (timer.current) clearInterval(timer.current);
    setError("");
    setTarget(normalized);
    setStage(0);
    let step = 0;
    timer.current = setInterval(() => {
      step++;
      if (step < steps.length) {
        setStage(step);
        return;
      }
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      setPlaybook(getPlaybook(normalized));
      try {
        localStorage.setItem("trace.lastTarget", normalized);
      } catch {}
      setStage(null);
      if (output.current)
        output.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 580);
  }

  function decompile(profile: Profile) {
    navigate("Reverse Engineer");
    scan(profile.address);
  }

  async function copy(spec: Playbook) {
    try {
      await navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
      setNotice("Playbook JSON copied.");
    } catch {
      setNotice("Clipboard unavailable. Use Export JSON in the playbook spec.");
    }
  }

  function connect() {
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    setWallet(
      "0x" +
        Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
          "",
        ),
    );
    setModal(null);
    setNotice("Simulated wallet connected.");
  }

  const matchingProfiles = profiles.filter(
    (profile) =>
      (venue === "All venues" || profile.venue === venue) &&
      [
        profile.name,
        profile.archetype,
        profile.address,
        shortAddress(profile.address),
      ].some((value) =>
        value.toLowerCase().includes(filter.trim().toLowerCase()),
      ),
  );

  return (
    <>
      <header className="site-header">
        <div className="top shell">
          <button
            className="brand"
            onClick={() => navigate("Reverse Engineer")}
            aria-label="useparlo home"
          >
            <span className="brand-icon">
              <Crosshair size={22} />
            </span>
            <strong>useparlo</strong>
            <span className="token">$REA</span>
          </button>
          <div className="top-meta">
            <span className="chain">
              <Layers3 size={14} /> ELYSIUM 99901
            </span>
            <Mode />
            <button
              className="button wallet"
              onClick={() => setModal("wallet")}
            >
              <Wallet size={15} />
              {wallet ? shortAddress(wallet) : "Connect Wallet"}
            </button>
          </div>
        </div>
        <div className="nav-wrap">
          <nav className="shell tabs" aria-label="Main navigation">
            {tabs.map(({ label, icon: Icon }) => (
              <button
                key={label}
                className={label === tab ? "active" : ""}
                aria-current={label === tab ? "page" : undefined}
                onClick={() => navigate(label)}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="shell">
        {tab === "Reverse Engineer" && (
          <>
            <section className="hero">
              <div>
                <div className="eyebrow">
                  <span className="status-dot" /> THE REVERSE ENGINEERING AGENT
                </div>
                <h1>
                  Stop blindly copying fills.
                  <br />
                  <span>Reverse-engineer</span>
                  <br /> the whale.
                </h1>
                <p>
                  Turn Hyperliquid and LiquidV wallet activity into inspectable
                  trading rules, then compare a paper clone with a delayed
                  mirror.
                </p>
              </div>
              <HeroGraphic />
            </section>
            <section
              className="workbench panel"
              aria-labelledby="workbench-title"
            >
              <div className="section-heading">
                <div className="section-icon">
                  <ScanLine size={20} />
                </div>
                <div>
                  <h2 id="workbench-title">Wallet Workbench</h2>
                  <p>Enter a target address or select a preview profile.</p>
                </div>
              </div>
              <form
                className="scan-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  scan(target);
                }}
              >
                <label className="target-field">
                  <Fingerprint size={20} />
                  <input
                    aria-label="Target wallet address"
                    aria-invalid={!!error}
                    aria-describedby={error ? "target-error" : undefined}
                    placeholder="0x… Paste a Hyperliquid wallet address"
                    value={target}
                    onChange={(event) => {
                      setTarget(event.target.value);
                      setError("");
                    }}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <button className="button primary" disabled={stage !== null}>
                  <ScanLine size={17} />
                  {stage === null
                    ? "Reverse Engineer Wallet"
                    : "Disassembling…"}
                  <ArrowRight size={16} />
                </button>
              </form>
              {error && (
                <p id="target-error" className="input-error" role="alert">
                  {error}
                </p>
              )}
              <div className="presets">
                <span className="micro">TRY A PRESET</span>
                <div className="preset-grid">
                  {profiles.slice(0, 4).map((profile) => (
                    <button
                      key={profile.address}
                      className={target === profile.address ? "selected" : ""}
                      onClick={() => {
                        setTarget(profile.address);
                        setError("");
                      }}
                    >
                      <span>
                        <b>{shortAddress(profile.address)}</b>
                        <small>{profile.name}</small>
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
                </div>
              </div>
            </section>
            {stage !== null && (
              <section className="scan-progress panel">
                <div className="eyebrow" role="status">
                  <span className="status-dot pulse" /> SIMULATED SCAN ·{" "}
                  {steps[stage]}
                </div>
                <ol>
                  {steps.map((step, index) => (
                    <li key={step} className={index === stage ? "current" : ""}>
                      {index < stage ? (
                        <Check size={14} />
                      ) : (
                        <span>0{index + 1}</span>
                      )}
                      {step}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <section className="output" ref={output} hidden={stage !== null}>
              <div className="output-heading">
                <div>
                  <div className="eyebrow">
                    <ArrowDownRight size={15} /> STRATEGY DISASSEMBLY
                  </div>
                  <h2>{playbook.name}</h2>
                  <p className="micro address">{playbook.address}</p>
                </div>
                <Mode />
              </div>
              <div className="output-grid">
                <div className="stack">
                  <section className="panel verdict">
                    <div className="chart-title">
                      <h3>
                        <Target size={17} /> Edge Verdict
                      </h3>
                      <span>SIMULATED</span>
                    </div>
                    <div className="verdict-stats">
                      <div>
                        <div className="micro">SIGNAL VS. LUCK</div>
                        <strong>
                          {playbook.edge}
                          <small>/100</small>
                        </strong>
                      </div>
                      <div>
                        <div className="micro">EDGE DECAY RISK</div>
                        <b>{playbook.risk}</b>
                      </div>
                    </div>
                    <span className="lag-badge">
                      <Activity size={14} /> {playbook.lag}% alpha lost to
                      copy-lag at 12s
                    </span>
                  </section>
                  <section className="panel blueprint">
                    <h3>Extracted Strategy Blueprint</h3>
                    <Rules playbook={playbook} />
                  </section>
                  <section className="terminal">
                    <h3>
                      <Code2 size={17} /> Strategy Pseudocode
                    </h3>
                    <pre>{playbook.pseudocode.join("\n")}</pre>
                    <div className="actions">
                      <button className="button" onClick={() => copy(playbook)}>
                        <Clipboard size={15} /> Copy Playbook JSON
                      </button>
                      <button
                        className="button primary"
                        onClick={() => {
                          setSaved((current) =>
                            current.includes(playbook.address)
                              ? current
                              : [...current, playbook.address],
                          );
                          setNotice("Playbook available in Saved Playbooks.");
                        }}
                      >
                        <BookOpen size={15} /> Save to Playbooks (Paper Mode)
                      </button>
                    </div>
                  </section>
                </div>
                <div className="stack">
                  <DrawdownChart key={playbook.address} playbook={playbook} />
                  <TimingChart timing={playbook.timing} />
                  <Backtest playbook={playbook} />
                </div>
              </div>
            </section>
          </>
        )}
        {tab === "Top Whales" && (
          <section className="subpage">
            <div className="eyebrow">
              <Activity size={15} /> WALLET DIRECTORY
            </div>
            <h1>Top Whales</h1>
            <p className="intro">
              Explore six simulated trader profiles and inspect their playbooks.
            </p>
            <div className="directory-tools">
              <label className="target-field">
                <ListFilter size={18} />
                <input
                  aria-label="Filter profiles"
                  placeholder="Search name, archetype, or wallet"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
              </label>
              <select
                aria-label="Filter by venue"
                value={venue}
                onChange={(event) => setVenue(event.target.value)}
              >
                <option>All venues</option>
                <option>Hyperliquid</option>
                <option>LiquidV</option>
              </select>
            </div>
            <div className="card-grid">
              {matchingProfiles.map((profile) => (
                <article key={profile.address} className="panel profile">
                  <div className="card-kicker">
                    <span className="token">{profile.venue}</span>
                    <span className="micro">
                      {shortAddress(profile.address)}
                    </span>
                  </div>
                  <h2>{profile.name}</h2>
                  <p>{profile.archetype}</p>
                  <dl>
                    <div>
                      <dt>30D simulated edge</dt>
                      <dd>{profile.edge}/100</dd>
                    </div>
                    <div>
                      <dt>Avg leverage</dt>
                      <dd>{profile.leverage}×</dd>
                    </div>
                    <div>
                      <dt>Copy-lag penalty</dt>
                      <dd>{profile.lag}%</dd>
                    </div>
                  </dl>
                  <button
                    className="button primary"
                    onClick={() => decompile(profile)}
                  >
                    Decompile <ArrowRight size={16} />
                  </button>
                </article>
              ))}
            </div>
            {!matchingProfiles.length && (
              <p className="empty panel">No profiles match these filters.</p>
            )}
          </section>
        )}
        {tab === "Saved Playbooks" && (
          <section className="subpage">
            <div className="eyebrow">
              <BookOpen size={15} /> LOCAL ARCHIVE
            </div>
            <h1>Saved Playbooks</h1>
            <p className="intro">
              Inspect, export, and manage paper-mode strategies saved in this
              browser.
            </p>
            <div className="card-grid">
              {saved.map((address) => {
                const spec = getPlaybook(address);
                return (
                  <article key={address} className="panel profile">
                    <Mode />
                    <h2>{spec.name}</h2>
                    <p className="micro">{shortAddress(address)}</p>
                    <dl>
                      <div>
                        <dt>Strategy archetype</dt>
                        <dd>{spec.archetype}</dd>
                      </div>
                      <div>
                        <dt>Simulated edge</dt>
                        <dd>{spec.edge}/100</dd>
                      </div>
                    </dl>
                    <div className="actions">
                      <button
                        className="button primary"
                        onClick={() => {
                          setNotice("");
                          setModal(spec);
                        }}
                      >
                        View Spec <ChevronRight size={15} />
                      </button>
                      <button
                        className="button icon-only"
                        aria-label={`Copy JSON for ${spec.name}`}
                        onClick={() => copy(spec)}
                      >
                        <Clipboard size={16} />
                      </button>
                      <button
                        className="button icon-only"
                        aria-label={`Delete ${spec.name}`}
                        onClick={() => {
                          setSaved((current) =>
                            current.filter((item) => item !== address),
                          );
                          setNotice("Playbook deleted.");
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {!saved.length && (
              <div className="empty panel">
                <p>Your archive is empty.</p>
                <button
                  className="button"
                  onClick={() => navigate("Reverse Engineer")}
                >
                  <ArrowLeft size={15} /> Back to Workbench
                </button>
              </div>
            )}
          </section>
        )}
        {tab === "How It Works" && (
          <section className="subpage">
            <div className="eyebrow">
              <CircleHelp size={15} /> FIELD GUIDE
            </div>
            <h1>How It Works</h1>
            <p className="intro">
              From a wallet address to a repeatable strategy you can inspect.
            </p>
            <div className="card-grid">
              {[
                {
                  icon: Activity,
                  title: "Measure the cost of lag",
                  text: "Copying an executed fill adds delay. Entry prices can move before a mirror order arrives, shrinking the original trade’s edge. Vary the delay in the paper backtest to see how the model changes.",
                },
                {
                  icon: ScanLine,
                  title: "Extract explicit rules",
                  text: "useparlo’s workflow maps fills to market events and turns recurring patterns into entry, leverage, sizing, hold-time, and exit rules. This preview illustrates the workflow using synthetic data.",
                },
                {
                  icon: Database,
                  title: "Index strategies on Elysium",
                  text: "$REA is designed to power playbook unlocks and strategy indexing on Elysium (chain ID 99901). In preview, playbooks are available to inspect and save directly in your browser.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <article className="panel profile guide" key={title}>
                  <div className="section-icon">
                    <Icon size={21} />
                  </div>
                  <h2>{title}</h2>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="shell footer">
        <span>
          <Crosshair size={15} /> useparlo / $REA
        </span>
        <span>ELYSIUM 99901 · SYNTHETIC DATA · PAPER EXECUTION</span>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="modal-title"
        onClose={() => setModal(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModal(null);
        }}
      >
        {modal && (
          <div className="dialog-content">
            <div className="dialog-heading">
              <Mode />
              <button
                className="button icon-only"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X size={18} />
              </button>
            </div>
            {modal === "wallet" ? (
              <>
                <h2 id="modal-title">
                  {wallet ? "Paper Wallet" : "Connect Wallet"}
                </h2>
                <p>
                  {wallet
                    ? "Your simulated session address is stored in this browser."
                    : "Create a simulated wallet address for this browser. No wallet extension or signature is required."}
                </p>
                {wallet && <p className="micro address">{wallet}</p>}
                <button
                  className="button primary"
                  onClick={
                    wallet
                      ? () => {
                          setWallet("");
                          setModal(null);
                          setNotice("Simulated wallet disconnected.");
                        }
                      : connect
                  }
                >
                  <Wallet size={16} />
                  {wallet ? "Disconnect Wallet" : "Create Paper Wallet"}
                </button>
              </>
            ) : (
              <>
                <h2 id="modal-title">{modal.name}</h2>
                <p className="micro address">{modal.address}</p>
                <p>
                  {modal.archetype} · {modal.edge}/100 simulated edge
                </p>
                <Rules playbook={modal} />
                <div className="actions">
                  <button
                    className="button primary"
                    onClick={() => copy(modal)}
                  >
                    <Clipboard size={15} /> Copy JSON
                  </button>
                  <a
                    className="button"
                    download={`useparlo-${modal.address}.json`}
                    href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(modal, null, 2))}`}
                  >
                    Export JSON
                  </a>
                </div>
                {notice && (
                  <p className="dialog-notice" role="status">
                    {notice}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </dialog>
      <div className="toast-region" role="status" aria-live="polite">
        {notice && !modal && <div className="toast">{notice}</div>}
      </div>
    </>
  );
}
