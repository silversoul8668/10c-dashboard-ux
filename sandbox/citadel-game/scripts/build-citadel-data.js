#!/usr/bin/env node
'use strict';

/**
 * Generates sandbox/citadel-game/data/citadel-presets.js
 * Exposes window.CITADEL_DATA for file:// execution with zero external dependencies.
 */

const fs = require('fs');
const path = require('path');

const QUARTERS = [
  'Q1 2027', 'Q2 2027', 'Q3 2027', 'Q4 2027',
  'Q1 2028', 'Q2 2028', 'Q3 2028', 'Q4 2028',
  'Q1 2029', 'Q2 2029', 'Q3 2029', 'Q4 2029',
  'Q1 2030', 'Q2 2030', 'Q3 2030', 'Q4 2030'
];

const ACCENT_HEX = {
  holder: '#00f5ff',
  delegate: '#c084fc',
  foundation: '#fbbf24'
};

const PRESETS = [
  {
    id: 'generic-dao',
    name: 'Generic DAO',
    unit: 'USD',
    treasury: 100000000,
    treasuryLabel: '$100M',
    annualInflow: 12000000,
    annualCap: 15000000,
    rtiStake: '$5 USDC',
    spoTreasuryVoting: false,
    startState: { vault: 60, builders: 56, overhead: 52, trust: 56, fatigue: 40 },
    baselineNote: 'Illustrative $100M treasury baseline with 1.5% Lean Management System (LMS) overhead target.',
    chainRule: null,
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Guard the treasury and demand milestone proof.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping $5 USDC RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'Delegate',
        subtitle: 'Balance builder velocity against runaway burn.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'DAO Foundation',
        subtitle: 'Coordinate core stewards and lean operations.',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'Treasury Hawks',
        weightPct: 32,
        favors: ['escrow', 'recycled-capital', 'lms'],
        opposes: ['unverified-grants', 'overhead-bloat'],
        yesQuote: 'Escrow gates and Recycled Capital protect our 10-year runway.',
        noQuote: 'Unbounded grants without clawbacks drain the vault.'
      },
      {
        name: 'Builder Guilds',
        weightPct: 28,
        favors: ['dev-tooling', 'milestone-grants', 'ecosystem-growth'],
        opposes: ['bureaucracy', 'freeze'],
        yesQuote: 'Fund shipping teams with clear, verifiable delivery milestones.',
        noQuote: 'Stalling builder budgets starves protocol innovation.'
      },
      {
        name: 'Steward Council',
        weightPct: 22,
        favors: ['lms', 'security', 'transparency'],
        opposes: ['unfunded-mandates', 'rush-votes'],
        yesQuote: 'Lean operations keep institutional overhead below 1.5% LMS.',
        noQuote: 'Operational expansion lacks a verified cost ceiling.'
      },
      {
        name: 'Civic Watchdogs',
        weightPct: 18,
        favors: ['rti', 'public-reporting', 'clawbacks'],
        opposes: ['opaque-deals', 'self-dealing'],
        yesQuote: 'Open RTI challenges keep every steward accountable.',
        noQuote: 'Opaque terms erode civic trust across token holders.'
      }
    ],
    quarters: QUARTERS
  },
  {
    id: 'cardano',
    name: 'Cardano',
    unit: 'ADA',
    treasury: 1433845939,
    treasuryLabel: '1.43B ADA',
    annualInflow: 256900000,
    annualCap: 457400000,
    rtiStake: '5 ADA',
    spoTreasuryVoting: false,
    startState: { vault: 76, builders: 50, overhead: 64, trust: 54, fatigue: 46 },
    treasuryRuleNote: 'CIP-1694 treasury withdrawals require 67% DRep + 5/7 Constitutional Committee; SPOs do not vote on treasury withdrawals.',
    baselineNote: '1,433,845,939 ADA treasury at Epoch 670 (~256.9M ADA/yr gross inflow; 457.40M ADA enacted in 2026).',
    chainRule: 'ILLUSTRATIVE RULE: 67% Active DRep (Abstain excluded) + 5/7 CC; zero SPO treasury vote.',
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Delegate ADA and challenge wasteful treasury withdrawals.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping illustrative 5 ADA RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'DRep',
        subtitle: 'Command CIP-1694 treasury votes and set budget caps.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'Cardano Foundation',
        subtitle: 'Legacy ecosystem steward (illustrative archetype).',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'Constitutional Committee (5/7)',
        weightPct: 100,
        isConstitutionalGate: true,
        requiredThreshold: '5/7',
        favors: ['constitutional-compliance', 'net-change-limit', 'escrow'],
        opposes: ['unconstitutional-spend', 'uncapped-withdrawals'],
        yesQuote: 'Withdrawal satisfies CIP-1694 constitutional guardrails and budget caps.',
        noQuote: 'Blocked: violates Net Change Limit or constitutional process.'
      },
      {
        name: 'Fiscal DRep Coalition',
        weightPct: 38,
        favors: ['lms', 'recycled-capital', 'milestone-escrow'],
        opposes: ['overhead-bloat', 'unverified-loans'],
        yesQuote: 'Tranche-based ADA releases protect Epoch inflows.',
        noQuote: 'Unsecured lump-sum loans risk permanent treasury loss.'
      },
      {
        name: 'Ecosystem Builder DReps',
        weightPct: 34,
        favors: ['core-infra', 'defi-liquidity', 'dev-tooling'],
        opposes: ['gridlock', 'admin-bloat'],
        yesQuote: 'Targeted infrastructure builds long-term fee revenue.',
        noQuote: 'Bureaucratic overhead crowds out active Cardano builders.'
      },
      {
        name: 'Community Watchdog DReps',
        weightPct: 28,
        favors: ['rti', 'open-books', 'accountability'],
        opposes: ['opaque-committees', 'unrepaid-loans'],
        yesQuote: '5 ADA RTI disclosures keep every treasury recipient honest.',
        noQuote: 'Insufficient delivery proof; withholding DRep Yes vote.'
      }
    ],
    quarters: QUARTERS
  },
  {
    id: 'arbitrum',
    name: 'Arbitrum',
    unit: 'USD',
    treasury: 94870000,
    treasuryLabel: '$94.87M',
    annualInflow: 3450000,
    annualCap: 15000000,
    rtiStake: '5 ARB',
    spoTreasuryVoting: false,
    startState: { vault: 62, builders: 64, overhead: 54, trust: 44, fatigue: 50 },
    baselineNote: '$94.87M ATMC active non-ARB portfolio AUM (Dec 2026); 2.997% of 10B ARB delegated.',
    chainRule: 'ILLUSTRATIVE RULE: OpCo routing boosts delegate pass (+10%) at +6 Overhead; 1\u00d7 Security Override skips a crisis (-10 Trust).',
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Activate idle ARB and police incentive programs.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping 5 ARB RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'Delegate',
        subtitle: 'Steer ArbitrumDAO quorum and RAD accountability.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'Arbitrum Foundation',
        subtitle: 'Coordinate ATMC yield and lean DAO operations.',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'Top-10 Quorum Bloc',
        weightPct: 36,
        favors: ['atmc-yield', 'constitutional-quorum', 'lms'],
        opposes: ['arb-sell-pressure', 'unbounded-incentives'],
        yesQuote: 'Preserving non-ARB AUM and capping ARB emissions secures runway.',
        noQuote: 'Excessive ARB payouts amplify drawdown risk.'
      },
      {
        name: 'Watchdog & Accountability Bloc',
        weightPct: 26,
        favors: ['clawbacks', 'rti', 'milestone-escrow'],
        opposes: ['unchecked-incentives', 'opaque-budgets'],
        yesQuote: 'Clawback enforcement recovers misused capital for the DAO.',
        noQuote: 'No new incentives without strict Watchdog recovery terms.'
      },
      {
        name: 'Orbit & Builder Delegates',
        weightPct: 22,
        favors: ['stylus-tooling', 'orbit-chains', 'security'],
        opposes: ['admin-sprawl', 'slow-reviews'],
        yesQuote: 'Developer tooling compounds Arbitrum ecosystem moat.',
        noQuote: 'Committee bloat slows down real protocol engineering.'
      },
      {
        name: 'RAD Active Delegates',
        weightPct: 16,
        favors: ['transparent-reporting', 'kpi-payouts', 'recycled-capital'],
        opposes: ['fixed-usd-bloat', 'rubber-stamping'],
        yesQuote: 'KPI-linked payouts align delegate incentives with DAO health.',
        noQuote: 'Unadjusted tiers inflate token burn during bear markets.'
      }
    ],
    quarters: QUARTERS
  },
  {
    id: 'optimism',
    name: 'Optimism',
    unit: 'OP',
    treasury: 105400000,
    treasuryLabel: '105.4M OP',
    annualInflow: 30000000,
    annualCap: 50000000,
    rtiStake: '2 OP',
    spoTreasuryVoting: false,
    startState: { vault: 58, builders: 62, overhead: 58, trust: 52, fatigue: 44 },
    baselineNote: '105.4M OP Governance Fund available (56.80M OP delegated; 16.54M OP quorum).',
    chainRule: 'ILLUSTRATIVE RULE: Bicameral Check \u2014 Citizens\' House vetoes proposals if Builders < 45 without Full Guardrails.',
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Counter high concentration and verify Retro Funding.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping 2 OP RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'Delegate',
        subtitle: 'Bridge Token House and Citizens House priorities.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'Optimism Foundation',
        subtitle: 'Steward Superchain growth with lean overhead.',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'Superchain Stewards',
        weightPct: 35,
        favors: ['op-stack', 'sequencer-revenue', 'lms'],
        opposes: ['fragmented-grants', 'overhead-bloat'],
        yesQuote: 'Shared OP Stack upgrades lift every chain in the Collective.',
        noQuote: 'Fragmented council budgets dilute sequencer economics.'
      },
      {
        name: 'Retro Impact Evaluators',
        weightPct: 27,
        favors: ['verified-impact', 'recycled-capital', 'public-goods'],
        opposes: ['unmeasured-hype', 'self-voting'],
        yesQuote: 'Reward proven impact after delivery, not promises.',
        noQuote: 'Impact metrics are unverified; rejecting upfront allocation.'
      },
      {
        name: 'Quorum Guardians',
        weightPct: 22,
        favors: ['delegation-growth', 'rti', 'clear-thresholds'],
        opposes: ['quorum-erosion', 'whale-capture'],
        yesQuote: 'Broader delegation keeps Token House resilient.',
        noQuote: 'Concentration risk is too high without clear checks.'
      },
      {
        name: 'Builder Collective',
        weightPct: 16,
        favors: ['interop', 'dev-grants', 'fast-settlement'],
        opposes: ['council-gridlock', 'red-tape'],
        yesQuote: 'Interop tooling unlocks cross-chain Superchain liquidity.',
        noQuote: 'Excessive review layers stall core protocol builders.'
      }
    ],
    quarters: QUARTERS
  },
  {
    id: 'polkadot',
    name: 'Polkadot',
    unit: 'USD',
    treasury: 20903682,
    treasuryLabel: '$20.90M',
    annualInflow: 5000000,
    annualCap: 10000000,
    rtiStake: '1 DOT',
    spoTreasuryVoting: false,
    startState: { vault: 52, builders: 58, overhead: 54, trust: 54, fatigue: 52 },
    baselineNote: '$20.90M live Subsquare Treasury (24.47M DOT + $8.15M stablecoins; 319.45M DOT locked in governance).',
    chainRule: 'ILLUSTRATIVE RULE: OpenGov Tracks scale thresholds by size (Small 50% / Med 60% / Big 68%) + Conviction Whale swings (0% burn).',
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Conviction-vote and flag low-ROI OpenGov spends.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping 1 DOT RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'OpenGov Delegate',
        subtitle: 'Navigate multi-track referenda with strict caps.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'Web3 Foundation',
        subtitle: 'Anchor core research and lean OpenGov reporting.',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'OpenGov Fiscal Hawks',
        weightPct: 34,
        favors: ['stablecoin-runway', 'lms', 'bounty-caps'],
        opposes: ['big-spender-bloat', 'dot-dumping'],
        yesQuote: 'Preserving stablecoin reserves extends runway through drawdowns.',
        noQuote: 'Big Spender referenda exceed sustainable treasury burn.'
      },
      {
        name: 'Fellowship & Core Builders',
        weightPct: 30,
        favors: ['jam-protocol', 'parachain-infra', 'milestone-escrow'],
        opposes: ['marketing-fluff', 'unverified-events'],
        yesQuote: 'Core runtime upgrades justify disciplined treasury spend.',
        noQuote: 'Non-technical spend lacks measurable network return.'
      },
      {
        name: 'DV & OpenGov Delegates',
        weightPct: 22,
        favors: ['quarterly-reports', 'rti', 'recycled-capital'],
        opposes: ['opaque-bounties', 'missing-accounting'],
        yesQuote: 'Standardized quarterly reporting restores treasury clarity.',
        noQuote: 'Bounty accounting is incomplete; voting Nay.'
      },
      {
        name: 'Community Validators',
        weightPct: 14,
        favors: ['network-security', 'lean-ops', 'decentralization'],
        opposes: ['centralized-gatekeepers', 'excess-burn'],
        yesQuote: 'Lean infrastructure spend strengthens validator resilience.',
        noQuote: 'Overhead costs are outpacing network fee growth.'
      }
    ],
    quarters: QUARTERS
  },
  {
    id: 'aave',
    name: 'Aave',
    unit: 'USD',
    treasury: 188040000,
    treasuryLabel: '$188.04M',
    annualInflow: 108900000,
    annualCap: 77620000,
    rtiStake: '0.02 AAVE',
    spoTreasuryVoting: false,
    startState: { vault: 78, builders: 72, overhead: 58, trust: 44, fatigue: 48 },
    baselineNote: '$188.04M live DAO treasury (Dec 2026); $108.9M YTD revenue vs $77.62M annualized recurring OpEx.',
    chainRule: 'ILLUSTRATIVE RULE: Unguarded Mega budgets risk Independent Service Provider Walkout (-16 Builders, -12 Trust) even if passed.',
    roles: [
      {
        id: 'holder',
        title: 'Token Holder',
        subtitle: 'Scrutinize service provider retainers and risk buffers.',
        powerName: 'RTI Ping',
        powerDesc: 'Ping 0.02 AAVE RTI to inspect hidden delayed risks.',
        accentHex: ACCENT_HEX.holder
      },
      {
        id: 'delegate',
        title: 'Delegate',
        subtitle: 'Keep OpEx below revenue and verify milestone gates.',
        powerName: 'Sunset Veto',
        powerDesc: 'Veto a non-charter card and recover +10 Vault.',
        accentHex: ACCENT_HEX.delegate
      },
      {
        id: 'foundation',
        title: 'Protocol Core',
        subtitle: 'Balance GHO growth, Umbrella safety, and lean ops.',
        powerName: 'Escrow Shield',
        powerDesc: 'Wrap the next Vault hit in 25/50/25 escrow.',
        accentHex: ACCENT_HEX.foundation
      }
    ],
    votingBlocs: [
      {
        name: 'Risk & Surplus Guardians',
        weightPct: 35,
        favors: ['umbrella-safety', 'surplus-buffer', 'lms'],
        opposes: ['unhedged-deficits', 'retainer-bloat'],
        yesQuote: 'Maintaining >1.5x OpEx coverage keeps Aave solvent in crises.',
        noQuote: 'Upfront retainers without clawbacks threaten surplus.'
      },
      {
        name: 'Service Provider Alliance',
        weightPct: 27,
        favors: ['v4-architecture', 'gho-growth', 'milestone-grants'],
        opposes: ['sudden-cuts', 'governance-freeze'],
        yesQuote: 'Consistent engineering and risk retainers sustain market share.',
        noQuote: 'Abrupt budget cuts risk protocol security coverage.'
      },
      {
        name: 'Institutional Delegates',
        weightPct: 22,
        favors: ['recycled-capital', 'transparent-accounting', 'rwa-yield'],
        opposes: ['opaque-expenses', 'low-turnout'],
        yesQuote: 'TokenLogic-grade financial reporting builds institutional trust.',
        noQuote: 'Expense line items lack clear milestone verification.'
      },
      {
        name: 'Aave Citizen Watchdogs',
        weightPct: 16,
        favors: ['rti', 'public-dashboards', 'delegation-revival'],
        opposes: ['voter-apathy', 'insider-renewals'],
        yesQuote: '0.02 AAVE RTI challenges keep renewals competitive.',
        noQuote: 'Automatic renewals without performance review fail accountability.'
      }
    ],
    quarters: QUARTERS
  }
];

const payload = {
  version: '1.0.0-phase1',
  defaultPresetId: 'generic-dao',
  quarters: QUARTERS,
  presets: PRESETS
};

const outDir = path.resolve(__dirname, '..', 'data');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'citadel-presets.js');

const banner = `/* Auto-generated by scripts/build-citadel-data.js — DO NOT EDIT MANUALLY */\n`;
const body = `${banner}window.CITADEL_DATA = ${JSON.stringify(payload, null, 2)};\n`;

fs.writeFileSync(outFile, body, { encoding: 'utf8' });
console.log(`Generated ${outFile} (${PRESETS.length} presets, default=${payload.defaultPresetId})`);
