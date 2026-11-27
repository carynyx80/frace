export const profiles = [
  {
    name: "Funding Fade Sniper",
    prefix: "7a9c",
    suffix: "4e1f",
    venue: "Hyperliquid",
    archetype: "Funding fade",
    edge: 91,
    leverage: 4.2,
    lag: 14.2,
    bias: "short",
    signal: "Funding ≥ +0.035% and price ≥ 1.2% above VWAP",
  },
  {
    name: "HYPE Breakout Scalper",
    prefix: "3b12",
    suffix: "9a08",
    venue: "Hyperliquid",
    archetype: "Momentum",
    edge: 87,
    leverage: 6.5,
    lag: 18.6,
    bias: "long",
    signal: "HYPE breaks the 20-minute high on volume ≥ 2.1× median",
  },
  {
    name: "LiquidV Top Vault #1",
    prefix: "d401",
    suffix: "c82b",
    venue: "LiquidV",
    archetype: "Trend following",
    edge: 84,
    leverage: 3.1,
    lag: 8.7,
    bias: "long",
    signal: "15-minute EMA(12) crosses above EMA(48)",
  },
  {
    name: "Cascade Mean-Reverter",
    prefix: "91fe",
    suffix: "20a4",
    venue: "Hyperliquid",
    archetype: "Mean reversion",
    edge: 82,
    leverage: 5.4,
    lag: 12.4,
    bias: "long",
    signal: "Long liquidations exceed 3× baseline and price reclaims VWAP",
  },
  {
    name: "Basis Drift Harvester",
    prefix: "b5e2",
    suffix: "769c",
    venue: "Hyperliquid",
    archetype: "Basis trading",
    edge: 78,
    leverage: 2.7,
    lag: 5.3,
    bias: "short",
    signal: "Perp trades ≥ 0.45% above spot reference",
  },
  {
    name: "Volatility Reset",
    prefix: "e68a",
    suffix: "31bd",
    venue: "LiquidV",
    archetype: "Volatility",
    edge: 75,
    leverage: 3.8,
    lag: 10.1,
    bias: "long",
    signal: "ATR(14) falls below its 20-period median before range breakout",
  },
].map(({ prefix, suffix, ...profile }, index) => ({
  ...profile,
  address:
    "0x" +
    prefix +
    ((index + 1) * 0x1579bed).toString(16).padStart(8, "0").repeat(4) +
    suffix,
}));

export const shortAddress = (address: string) =>
  address.slice(0, 6) + "…" + address.slice(-4);
export const addressPattern = /^0x[\da-f]{40}$/i;

export function getPlaybook(rawAddress: string) {
  const address = rawAddress.toLowerCase();
  const seed = [...address.slice(2)].reduce(
    (sum, char, index) => sum + parseInt(char, 16) * (index + 1),
    0,
  );
  const index = profiles.findIndex((profile) => profile.address === address);
  const template = profiles[index < 0 ? seed % profiles.length : index];
  const edge = index < 0 ? 72 + (seed % 20) : template.edge;
  const leverage = index < 0 ? (24 + (seed % 42)) / 10 : template.leverage;
  const lag = index < 0 ? (60 + (seed % 125)) / 10 : template.lag;
  const size = (8 + (seed % 13)) / 10;
  const hold = 12 + (seed % 43);
  const stop = (12 + (seed % 14)) / 10;
  const maxLeverage = Math.round(leverage * 1.5 * 10) / 10;
  return {
    mode: "PREVIEW · PAPER MODE",
    address,
    name: index < 0 ? "Custom Wallet Preview" : template.name,
    archetype: template.archetype,
    edge,
    leverage,
    lag,
    risk: edge >= 88 ? "Low" : edge >= 80 ? "Moderate" : "Elevated",
    rules: [
      { title: "Entry Trigger", detail: template.signal, confidence: edge + 5 },
      {
        title: "Leverage Curve",
        detail: `${leverage.toFixed(1)}× baseline · ${maxLeverage}× cap · halve above 4% drawdown`,
        confidence: edge + 2,
      },
      {
        title: "Position Sizing",
        detail: `${size.toFixed(1)}% equity at risk per position · 3 positions max`,
        confidence: edge,
      },
      {
        title: "Median Hold Window",
        detail: `${hold} min median · time exit at ${hold * 2} min`,
        confidence: edge - 3,
      },
      {
        title: "Bail / Stop-Loss Rule",
        detail: `Exit at −${stop.toFixed(1)}% from entry or signal invalidation`,
        confidence: edge - 6,
      },
    ],
    pseudocode: [
      "// Synthetic strategy · paper execution only",
      `WHEN ${template.signal}`,
      `  OPEN ${template.bias.toUpperCase()} AT ${leverage.toFixed(1)}x (cap ${maxLeverage}x)`,
      "  HALVE leverage IF drawdown > 4%",
      `  RISK ${size.toFixed(1)}% equity (max 3 positions)`,
      `  EXIT IF loss >= ${stop.toFixed(1)}% OR signal invalidates`,
      `  EXIT AFTER ${hold * 2} minutes`,
    ],
    drawdown: [0.7, 1.3, 2.5, 3.4, 5.3, 7.4].map(
      (value, point) => +(value + ((seed + point * 17) % 9) / 10).toFixed(1),
    ),
    timing: [16, 27, 49, 76, 94, 61, 39, 25, 13].map(
      (value, point) => value + ((seed + point * 7) % 7) - 3,
    ),
  };
}

export type Playbook = ReturnType<typeof getPlaybook>;
export type Profile = (typeof profiles)[number];
export const sampleAddresses = [profiles[0].address, profiles[2].address];
