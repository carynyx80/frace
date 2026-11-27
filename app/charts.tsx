"use client";

import { useEffect, useState } from "react";
import type { Playbook } from "./data";

export function DrawdownChart({ playbook }: { playbook: Playbook }) {
  const [active, setActive] = useState<number | null>(null);
  const points = playbook.drawdown.map((value, index) => [
    40 + index * 56,
    135 - value * 11,
  ]);
  const line = points.map((point) => point.join(",")).join(" ");
  return (
    <section className="panel chart">
      <div className="chart-title">
        <h3>Leverage vs. Drawdown</h3>
        <span>SIMULATED RISK</span>
      </div>
      <svg
        viewBox="0 0 344 163"
        aria-label="Simulated drawdown at six leverage levels"
      >
        {[0, 3, 6, 9].map((tick) => (
          <g key={tick}>
            <path d={`M40 ${135 - tick * 11}H320`} className="gridline" />
            <text x="1" y={139 - tick * 11}>
              {tick}%
            </text>
          </g>
        ))}
        <polygon
          points={`40,135 ${line} 320,135`}
          fill="#B8FF1A"
          fillOpacity=".48"
        />
        <polyline points={line} fill="none" stroke="#121411" strokeWidth="2" />
        {points.map(([x, y], index) => (
          <g key={x}>
            <text x={x} y="157" textAnchor="middle">
              {index + 1}×
            </text>
            <circle
              cx={x}
              cy={y}
              r={active === index ? 6 : 4}
              fill={active === index ? "#B8FF1A" : "#121411"}
              stroke="#121411"
              strokeWidth="2"
            />
            <circle
              cx={x}
              cy={y}
              r="13"
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${index + 1}× leverage, ${playbook.drawdown[index]}% drawdown`}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(index)}
            />
          </g>
        ))}
      </svg>
      <div className="chart-caption" aria-live="polite">
        {active === null
          ? "Explore a point to inspect simulated drawdown."
          : `${active + 1}× leverage · ${playbook.drawdown[active]}% simulated drawdown`}
      </div>
    </section>
  );
}

export function TimingChart({ timing }: { timing: number[] }) {
  return (
    <section className="panel chart">
      <div className="chart-title">
        <h3>Entry Timing Distribution</h3>
        <span>SIMULATED FILLS</span>
      </div>
      <svg
        viewBox="0 0 344 148"
        role="img"
        aria-label="Simulated trade entries peak around the funding flip or liquidation spike"
      >
        {[35, 65, 95, 115].map((y) => (
          <path key={y} d={`M12 ${y}H332`} className="gridline" />
        ))}
        {timing.map((value, index) => (
          <rect
            key={index}
            x={18 + index * 35}
            y={115 - value}
            width="26"
            height={value}
            fill={index === 4 ? "#B8FF1A" : "#e4e0d2"}
            stroke="#121411"
          >
            <title>{`Minute ${(index - 4) * 2}: ${value} simulated entries`}</title>
          </rect>
        ))}
        <text x="18" y="139">
          −8 MIN
        </text>
        <text x="171" y="139" textAnchor="middle">
          EVENT
        </text>
        <text x="324" y="139" textAnchor="end">
          +8 MIN
        </text>
      </svg>
      <div className="chart-caption">
        Relative to a funding flip or liquidation spike.
      </div>
    </section>
  );
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function Backtest({ playbook }: { playbook: Playbook }) {
  const [capital, setCapital] = useState(10000);
  const [delay, setDelay] = useState(12);
  useEffect(() => {
    try {
      const savedCapital = Number(localStorage.getItem("trace.capital"));
      const savedDelay = localStorage.getItem("trace.delay");
      if (savedCapital >= 1000 && savedCapital <= 100000)
        setCapital(savedCapital);
      if (
        savedDelay !== null &&
        Number(savedDelay) >= 0 &&
        Number(savedDelay) <= 12
      )
        setDelay(Number(savedDelay));
    } catch {}
  }, []);

  function updateSetting(setting: "capital" | "delay", value: number) {
    if (setting === "capital") setCapital(value);
    else setDelay(value);
    try {
      localStorage.setItem(`trace.${setting}`, String(value));
    } catch {}
  }

  const returnRate = (playbook.edge - 50) / 200;
  const pnl = capital * returnRate;
  const mirror = pnl * (1 - ((playbook.lag / 100) * delay) / 12);
  const results = [
    { label: "useparlo rules · 0s", amount: pnl },
    { label: `LiquidV mirror · ${delay}s`, amount: mirror },
  ];
  return (
    <section className="panel chart backtest">
      <div className="chart-title">
        <h3>Paper-Mode Backtest</h3>
        <span>30 DAYS</span>
      </div>
      <label>
        Starting capital <output>{dollars.format(capital)}</output>
        <input
          aria-label="Starting capital"
          type="range"
          min="1000"
          max="100000"
          step="1000"
          value={capital}
          onChange={(event) => updateSetting("capital", +event.target.value)}
        />
      </label>
      <label>
        Mirror copy delay <output>{delay}s</output>
        <input
          aria-label="Mirror copy delay"
          type="range"
          min="0"
          max="12"
          value={delay}
          onChange={(event) => updateSetting("delay", +event.target.value)}
        />
      </label>
      <div className="pnl">
        {results.map((result) => (
          <div key={result.label}>
            <div>
              <span>{result.label}</span>
              <strong>+{dollars.format(result.amount)}</strong>
            </div>
            <div className="meter">
              <i style={{ width: `${(result.amount / pnl) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="chart-caption">
        Illustrative 30-day PnL from a synthetic return and lag model.
      </div>
    </section>
  );
}
