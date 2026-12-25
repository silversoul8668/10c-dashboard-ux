(function (global) {
  'use strict';

  /**
   * Expanded 10C Card Registry (window.CITADEL_CARDS): 28 cards total (8+ per Act).
   * Every 2-choice card carries a genuine trade-off and alternates conservative vs. expansionist sides.
   */
  global.CITADEL_CARDS = {
    getChainFlavor: function (presetId) {
      switch (presetId) {
        case 'cardano':
          return {
            delegateLabel: 'DRep',
            foundationLabel: 'Cardano Foundation',
            fiscalDilemma: 'Treasury outflows surge past 256M ADA inflow. Set your 2027 fiscal stance.',
            overheadDilemma: 'Legacy committees burn heavy ADA. Shift to 1.5% LMS or keep legacy spend?',
            pilotDilemma: 'Pilot 25% of treasury in yield. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'ADA drops 60% in bear storm. Freeze non-essential spend or fund emergency stimulus?',
            bossDilemma: '67% DRep and 5/7 CC demand a 2030 charter. Lock 1.5% LMS forever?'
          };
        case 'arbitrum':
          return {
            delegateLabel: 'Delegate',
            foundationLabel: 'Arbitrum Foundation',
            fiscalDilemma: 'Incentive fatigue hits ARB emissions. Set your 2027 fiscal stance.',
            overheadDilemma: 'Council tiers inflate during ARB drawdowns. Shift to 1.5% LMS or keep legacy spend?',
            pilotDilemma: 'ATMC non-ARB reserves seek yield. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'Bear storm slashes sequencer fees. Protect ATMC runway or pass emergency spend?',
            bossDilemma: 'Low quorum threatens ArbitrumDAO legitimacy. Lock milestone escrow and 1.5% LMS?'
          };
        case 'optimism':
          return {
            delegateLabel: 'Delegate',
            foundationLabel: 'Optimism Foundation',
            fiscalDilemma: 'Bicameral councils request larger seasonal budgets. Set your 2027 fiscal stance.',
            overheadDilemma: 'Duplicate council reviews slow delivery. Shift to 1.5% LMS or keep legacy spend?',
            pilotDilemma: 'Deploy 25% of Governance Fund OP. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'Superchain fees plunge in bear storm. Protect treasury runway or fund emergency grants?',
            bossDilemma: 'Bicameral split looms over 2030 budget. Lock Retro impact proof and 1.5% LMS?'
          };
        case 'polkadot':
          return {
            delegateLabel: 'OpenGov Delegate',
            foundationLabel: 'Web3 Foundation',
            fiscalDilemma: 'OpenGov Big Spender referenda flood the queue. Set your 2027 fiscal stance.',
            overheadDilemma: 'Bounty curators lack unified books. Shift to 1.5% LMS or keep legacy spend?',
            pilotDilemma: 'Allocate 25% of stablecoin reserves. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'DOT drawdown shrinks treasury value. Defend stablecoin runway or emergency spend?',
            bossDilemma: 'OpenGov spam tests treasury survival. Lock quarterly books and 1.5% LMS?'
          };
        case 'aave':
          return {
            delegateLabel: 'Delegate',
            foundationLabel: 'Protocol Core',
            fiscalDilemma: 'Service provider retainers approach revenue ceiling. Set your 2027 fiscal stance.',
            overheadDilemma: 'Upfront retainers lack milestone gates. Shift to 1.5% LMS or keep legacy spend?',
            pilotDilemma: 'Deploy 25% of treasury reserves. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'DeFi yields compress in bear storm. Guard Umbrella buffer or emergency spend?',
            bossDilemma: 'Surplus coverage faces 2030 stress test. Lock milestone streams and 1.5% LMS?'
          };
        default:
          return {
            delegateLabel: 'Delegate',
            foundationLabel: 'DAO Foundation',
            fiscalDilemma: 'Annual spending requests exceed protocol revenue. Set your 2027 fiscal stance.',
            overheadDilemma: 'Administrative committees consume rising treasury share. Shift to 1.5% LMS or keep legacy?',
            pilotDilemma: 'Pilot 25% of treasury in yield. Require DeFi-guaranteed buffer or unsecured loans?',
            bearDilemma: 'Bear market slashes protocol fees. Protect vault runway or approve emergency stimulus?',
            bossDilemma: '2030 charter vote decides Citadel fate. Lock milestone escrow and 1.5% LMS?'
          };
      }
    },

    getAct1Pool: function (preset) {
      var f = this.getChainFlavor(preset.id);
      return [
        {
          id: 'act1-fiscal',
          act: 1,
          quarter: 'Q1 2027',
          tags: ['fiscal', 'budget'],
          conditions: null,
          headline: 'Set Your Fiscal Stance',
          dilemma: f.fiscalDilemma,
          choices: [
            { stamp: 'SURPLUS (<=80%)', effects: { vault: 8, builders: -2, overhead: -6, trust: -4 }, delayedEffects: null },
            { stamp: 'BALANCED (=100%)', effects: { vault: -2, builders: 0, overhead: 2, trust: 0 }, delayedEffects: null },
            {
              stamp: 'DEFICIT (>=125%)',
              effects: { vault: 0, builders: 12, overhead: 0, trust: 2 },
              delayedEffects: { riskChance: 0.70, delayTurns: 2, reason: 'Deficit Burn Hangover', effects: { vault: -6, overhead: 4, trust: -2 } }
            }
          ]
        },
        {
          id: 'act1-overhead',
          act: 1,
          quarter: 'Q2 2027',
          tags: ['lms', 'overhead'],
          conditions: null,
          headline: 'Legacy Overhead Bloat',
          dilemma: f.overheadDilemma,
          left: { stamp: 'Shift To 1.5% LMS', effects: { vault: 2, builders: -4, overhead: -8, trust: 2, fatigue: 8 }, delayedEffects: null, lmsActive: true },
          right: { stamp: 'Keep Legacy Spend', effects: { vault: 2, builders: 8, overhead: 0, trust: 0, fatigue: -4 }, delayedEffects: null }
        },
        {
          id: 'act1-calendar',
          act: 1,
          quarter: 'Q3 2027',
          tags: ['calendar', 'fatigue'],
          conditions: null,
          headline: 'Bounded Governance Calendar',
          dilemma: 'Continuous votes exhaust delegates. Keep open spam anytime or enforce a bounded governance calendar?',
          left: { stamp: 'Keep Open Spam (Anytime)', effects: { vault: 0, builders: 8, overhead: 0, trust: 0, fatigue: 2 }, delayedEffects: null, boundedCalendar: false },
          right: { stamp: 'Enforce Bounded Calendar', effects: { vault: 4, builders: -4, overhead: -4, trust: 2, fatigue: -20 }, delayedEffects: null, boundedCalendar: true }
        },
        {
          id: 'act1-escrow',
          act: 1,
          quarter: 'Q2 2027',
          tags: ['escrow', 'builders'],
          conditions: null,
          headline: 'Builder Grant Structure',
          dilemma: 'Core teams request 10% of annual budget. Pay upfront or enforce 25/50/25 milestone escrow?',
          left: { stamp: 'Upfront Grant', effects: { vault: 2, builders: 10, overhead: 0, trust: 0 }, delayedEffects: { riskChance: 0.70, delayTurns: 2, reason: 'Unverified Grant Slippage', effects: { builders: -8, trust: -2 } } },
          right: { stamp: '25/50/25 Escrow', effects: { vault: 4, builders: -2, overhead: -2, trust: 2 }, delayedEffects: null }
        },
        {
          id: 'act1-stablecoin',
          act: 1,
          quarter: 'Q2 2027',
          tags: ['treasury', 'risk'],
          conditions: null,
          headline: 'Treasury Reserve Mix',
          dilemma: 'Keep 100% volatile native reserves or convert 30% into stablecoin runway?',
          left: { stamp: '30% Stable Runway', effects: { vault: 8, builders: -2, overhead: -2, trust: -4 }, delayedEffects: null },
          right: { stamp: 'Hold Native Only', effects: { vault: -2, builders: 8, overhead: 0, trust: 0 }, delayedEffects: null }
        },
        {
          id: 'act1-stipends',
          act: 1,
          quarter: 'Q3 2027',
          tags: ['delegates', 'overhead'],
          conditions: null,
          headline: 'Delegate Stipend Tiers',
          dilemma: 'Active delegates request monthly stipends. Pay flat retainers or KPI-gated payouts?',
          left: { stamp: 'KPI-Gated Payouts', effects: { vault: 4, builders: -4, overhead: -8, trust: 0, fatigue: -6 }, delayedEffects: null },
          right: { stamp: 'Flat Retainers', effects: { vault: 4, builders: 8, overhead: 0, trust: 4, fatigue: 2 }, delayedEffects: null }
        },
        {
          id: 'act1-security',
          act: 1,
          quarter: 'Q3 2027',
          tags: ['security', 'audits'],
          conditions: null,
          headline: 'Bug Bounty Reserve',
          dilemma: 'Security researchers demand a locked bounty pool. Fund from vault or defer to next year?',
          left: { stamp: 'Fund Bounty Pool', effects: { vault: -2, builders: 0, overhead: 2, trust: 8 }, delayedEffects: null },
          right: { stamp: 'Defer Bounty Pool', effects: { vault: 2, builders: -4, overhead: 0, trust: -8 }, delayedEffects: { riskChance: 0.75, delayTurns: 3, reason: 'Unpatched Exploit Scare', effects: { vault: -22, trust: -20 } } }
        },
        {
          id: 'act1-ops-trim',
          act: 1,
          quarter: 'Q3 2027',
          tags: ['lms', 'operations'],
          conditions: null,
          headline: 'Working Group Consolidation',
          dilemma: 'Five overlapping working groups request renewals. Merge into two lean pods or renew all?',
          left: { stamp: 'Merge Into Two Pods', effects: { vault: 2, builders: -2, overhead: -8, trust: -6 }, delayedEffects: null },
          right: { stamp: 'Renew All Five', effects: { vault: 2, builders: 8, overhead: 0, trust: 2 }, delayedEffects: null }
        }
      ];
    },

    getAct2Pool: function (preset) {
      var f = this.getChainFlavor(preset.id);
      return [
        {
          id: 'act2-rti',
          act: 2,
          quarter: 'Q1 2028',
          tags: ['rti', 'transparency'],
          conditions: null,
          headline: 'Transparency Shock: RTI',
          dilemma: 'A ' + preset.rtiStake + ' RTI request hits a 10-day clock on missing vendor receipts.',
          hasGap: true,
          gapNote: '[G] Missing vendor delivery proof detected.',
          left: { stamp: 'Publish RTI Proof', effects: { vault: -2, builders: 0, overhead: 2, trust: 8, fatigue: 4 }, delayedEffects: null },
          right: { stamp: 'Seal Records', effects: { vault: 2, builders: -2, overhead: -2, trust: -8, fatigue: -8 }, delayedEffects: { riskChance: 0.75, delayTurns: 2, reason: 'RTI Leak Scandal', effects: { trust: -26, overhead: 10, vault: -16 } } }
        },
        {
          id: 'act2-pilot',
          act: 2,
          quarter: 'Q2 2028',
          tags: ['pilot', 'defi'],
          conditions: null,
          headline: 'Capped 25% Yield Pilot',
          dilemma: f.pilotDilemma,
          left: { stamp: 'DeFi Guarantee', effects: { vault: 4, builders: -2, overhead: -2, trust: 2, fatigue: -4 }, delayedEffects: null },
          right: { stamp: 'Unsecured Loan', effects: { vault: 2, builders: 10, overhead: 0, trust: 0, fatigue: 4 }, delayedEffects: { riskChance: 0.70, delayTurns: 3, reason: 'Unsecured Loan Default Shock', effects: { vault: -6, trust: -2 } } }
        },
        {
          id: 'act2-sunset',
          act: 2,
          quarter: 'Q3 2028',
          tags: ['sunset', 'subsidy'],
          conditions: null,
          headline: 'Subsidy Sunset Clause',
          dilemma: 'A legacy liquidity subsidy hits its expiry date. Enforce sunset or extend indefinitely?',
          left: { stamp: 'Enforce Sunset', effects: { vault: 4, builders: -4, overhead: -6, trust: -4, fatigue: -6 }, delayedEffects: null },
          right: { stamp: 'Extend Indefinitely', effects: { vault: 2, builders: 8, overhead: 0, trust: 4, fatigue: 2 }, delayedEffects: null }
        },
        {
          id: 'act2-hackathon',
          act: 2,
          quarter: 'Q1 2028',
          tags: ['builders', 'marketing'],
          conditions: null,
          headline: 'Global Conference Blitz',
          dilemma: 'Event organizers pitch a splashy conference tour. Fund via PLI milestones or pay upfront?',
          left: { stamp: 'Require PLI Proof', effects: { vault: 4, builders: 8, overhead: -4, trust: 4 }, delayedEffects: null },
          right: { stamp: 'Pay Tour Upfront', effects: { vault: -2, builders: 6, overhead: 4, trust: -2 }, delayedEffects: { riskChance: 0.65, delayTurns: 2, reason: 'Conference Overspend Audit', effects: { vault: -12, trust: -10 } } }
        },
        {
          id: 'act2-tooling',
          act: 2,
          quarter: 'Q2 2028',
          tags: ['dev', 'infra'],
          conditions: null,
          headline: 'SDK & Indexer Overhaul',
          dilemma: 'Core developers need an upgraded indexer. Co-fund with milestones or freeze new infra?',
          left: { stamp: 'Co-Fund Indexer', effects: { vault: 4, builders: 8, overhead: -4, trust: 4 }, delayedEffects: null },
          right: { stamp: 'Freeze New Infra', effects: { vault: 8, builders: -2, overhead: -4, trust: -6 }, delayedEffects: null }
        },
        {
          id: 'act2-quorum-floor',
          act: 2,
          quarter: 'Q2 2028',
          tags: ['quorum', 'fatigue'],
          conditions: null,
          headline: 'Quorum Threshold Debate',
          dilemma: 'Low turnout stalls routine votes. Lower quorum floor or launch delegation campaign?',
          left: { stamp: 'Delegation Drive', effects: { vault: -2, builders: 0, overhead: 2, trust: 8, fatigue: -10 }, delayedEffects: null },
          right: { stamp: 'Lower Quorum Floor', effects: { vault: 2, builders: -2, overhead: 0, trust: -8, fatigue: -8 }, delayedEffects: { riskChance: 0.70, delayTurns: 2, reason: 'Low-Quorum Capture Vote', effects: { vault: -16, trust: -14 } } }
        },
        {
          id: 'act2-vendor-audit',
          act: 2,
          quarter: 'Q3 2028',
          tags: ['rti', 'clawback'],
          conditions: null,
          headline: 'Vendor Retainer Review',
          dilemma: 'A marketing vendor billed 3 months with sparse reports. Clawback funds or renew quietly?',
          hasGap: true,
          gapNote: '[G] Vendor deliverables missing public links.',
          left: { stamp: 'Trigger Clawback', effects: { vault: 2, builders: -2, overhead: -2, trust: 4 }, delayedEffects: null },
          right: { stamp: 'Renew Quietly', effects: { vault: 2, builders: 10, overhead: 0, trust: 0 }, delayedEffects: null }
        },
        {
          id: 'act2-rwa',
          act: 2,
          quarter: 'Q3 2028',
          tags: ['recycled-capital', 'treasury'],
          conditions: null,
          headline: 'Short-Term Yield Mandate',
          dilemma: 'Idle stablecoins earn zero yield. Deploy into T-bill vaults or keep cold custody?',
          left: { stamp: 'Deploy T-Bill Vault', effects: { vault: 2, builders: 4, overhead: 0, trust: -4 }, delayedEffects: { riskChance: 0.70, delayTurns: 2, reason: 'Custodian Freeze Scare', effects: { vault: -20, trust: -16 } } },
          right: { stamp: 'Keep Cold Custody', effects: { vault: -4, builders: 0, overhead: -4, trust: 2 }, delayedEffects: null }
        }
      ];
    },

    getAct3Pool: function (preset) {
      var f = this.getChainFlavor(preset.id);
      return [
        {
          id: 'act3-cliff',
          act: 3,
          quarter: 'Q1 2029',
          tags: ['storm', 'runway'],
          conditions: null,
          headline: 'Bear Storm Market Cliff',
          dilemma: f.bearDilemma,
          left: { stamp: 'Protect Runway', effects: { vault: 4, builders: -2, overhead: -2, trust: -6, fatigue: -6 }, delayedEffects: null },
          right: { stamp: 'Emergency Spend', effects: { vault: 2, builders: 10, overhead: 0, trust: 4, fatigue: -4 }, delayedEffects: null }
        },
        {
          id: 'act3-capital',
          act: 3,
          quarter: 'Q3 2029',
          tags: ['recycled-capital', 'pli'],
          conditions: null,
          headline: 'Honest Capital Accounting',
          dilemma: 'Book returned principal as Recycled Capital with PLI build-first, or inflate metrics?',
          left: { stamp: 'Inflate Metrics', effects: { vault: 2, builders: -2, overhead: -4, trust: -4, fatigue: 4 }, delayedEffects: { riskChance: 0.75, delayTurns: 2, reason: 'Inflated Metrics Audit Shock', effects: { trust: -26, overhead: 8, vault: -16 } } },
          right: { stamp: 'Recycled Capital', effects: { vault: 6, builders: 0, overhead: -2, trust: 4, fatigue: -6 }, delayedEffects: null }
        },
        {
          id: 'act3-fee-switch',
          act: 3,
          quarter: 'Q2 2029',
          tags: ['revenue', 'builders'],
          conditions: null,
          headline: 'Protocol Fee Routing',
          dilemma: 'Bear volume drops sharply. Route 50% of protocol fees to vault or keep builder incentives?',
          left: { stamp: 'Route To Vault', effects: { vault: 8, builders: -4, overhead: -4, trust: -4, fatigue: 4 }, delayedEffects: null },
          right: { stamp: 'Keep Builder Incentives', effects: { vault: 4, builders: 8, overhead: -2, trust: 4 }, delayedEffects: null }
        },
        {
          id: 'act3-grant-freeze',
          act: 3,
          quarter: 'Q2 2029',
          tags: ['austerity', 'builders'],
          conditions: null,
          headline: 'Austerity Grant Freeze',
          dilemma: 'Treasury hawks demand a 6-month grant freeze. Freeze all new grants or fund core only?',
          left: { stamp: 'Fund Core Only', effects: { vault: 4, builders: 8, overhead: -2, trust: 4 }, delayedEffects: null },
          right: { stamp: 'Freeze All Grants', effects: { vault: 6, builders: -2, overhead: -4, trust: -4 }, delayedEffects: null }
        },
        {
          id: 'act3-lobby',
          act: 3,
          quarter: 'Q3 2029',
          tags: ['rti', 'transparency'],
          conditions: null,
          headline: 'Closed-Door Bailout Pitch',
          dilemma: 'An ecosystem partner asks for a private bridge loan. Demand public RTI or approve privately?',
          hasGap: true,
          gapNote: '[G] Private bailout lacks public collateral terms.',
          left: { stamp: 'Demand Public RTI', effects: { vault: 4, builders: -4, overhead: -2, trust: 0 }, delayedEffects: null },
          right: { stamp: 'Approve Privately', effects: { vault: 2, builders: 10, overhead: 0, trust: 0 }, delayedEffects: null }
        },
        {
          id: 'act3-retainer-cut',
          act: 3,
          quarter: 'Q4 2029',
          tags: ['lms', 'overhead'],
          conditions: null,
          headline: 'Executive Overhead Haircut',
          dilemma: 'Apply an across-the-board 30% leadership haircut or preserve fixed USD salaries?',
          left: { stamp: '30% Haircut', effects: { vault: 4, builders: -4, overhead: -6, trust: 0 }, delayedEffects: null },
          right: { stamp: 'Preserve Fixed USD', effects: { vault: -2, builders: 6, overhead: 0, trust: 0 }, delayedEffects: null }
        },
        {
          id: 'act3-bridge',
          act: 3,
          quarter: 'Q4 2029',
          tags: ['security', 'builders'],
          conditions: null,
          headline: 'Legacy Bridge Deprecation',
          dilemma: 'Maintaining an old bridge drains engineering. Sunset it now or subsidize migration?',
          left: { stamp: 'Subsidize Migration', effects: { vault: 4, builders: 8, overhead: -2, trust: 4 }, delayedEffects: null },
          right: { stamp: 'Sunset Bridge Now', effects: { vault: 6, builders: -2, overhead: -4, trust: -8 }, delayedEffects: null }
        },
        {
          id: 'act3-audit-books',
          act: 3,
          quarter: 'Q1 2030',
          tags: ['rti', 'accounting'],
          conditions: null,
          headline: 'Unified Treasury Books',
          dilemma: 'Consolidate all sub-wallets into one public ledger or keep flexible siloed accounts?',
          left: { stamp: 'Keep Siloed Wallets', effects: { vault: -2, builders: 8, overhead: 0, trust: 0 }, delayedEffects: null },
          right: { stamp: 'Unified Public Ledger', effects: { vault: 4, builders: -4, overhead: -4, trust: 2 }, delayedEffects: null }
        }
      ];
    },

    buildCrossroads1: function (preset, role) {
      var f = this.getChainFlavor(preset.id);
      if (role === 'holder') {
        return {
          id: 'crossroads-1', act: 1, quarter: 'Q4 2027', tags: ['crossroads'], isCrossroads: true,
          headline: 'Crossroads: Power Calls',
          dilemma: 'Your grassroots challenges gained traction. Stay independent or run for ' + f.delegateLabel + '?',
          left: { stamp: 'Stay Grassroots', effects: { vault: -2, builders: -2, overhead: -4, trust: 6 }, delayedEffects: null, nextRole: 'holder' },
          right: { stamp: 'Become ' + f.delegateLabel, effects: { vault: 4, builders: 4, overhead: 0, trust: -2 }, delayedEffects: null, nextRole: 'delegate' }
        };
      }
      if (role === 'foundation') {
        return {
          id: 'crossroads-1', act: 1, quarter: 'Q4 2027', tags: ['crossroads'], isCrossroads: true,
          headline: 'Crossroads: Insider Dilemma',
          dilemma: 'Closed-door deals bother you. Stay inside leadership or quit and whistleblow?',
          left: { stamp: 'Stay Insider', effects: { vault: 4, builders: 4, overhead: 0, trust: -2 }, delayedEffects: null, nextRole: 'foundation' },
          right: { stamp: 'Quit & Whistleblow', effects: { vault: -4, builders: -4, overhead: -8, trust: 10 }, delayedEffects: null, nextRole: 'holder' }
        };
      }
      return {
        id: 'crossroads-1', act: 1, quarter: 'Q4 2027', tags: ['crossroads'], isCrossroads: true,
        headline: 'Crossroads: Board Seat',
        dilemma: 'Leadership offers you an executive seat. Hold the line or join ' + f.foundationLabel + '?',
        left: { stamp: 'Hold The Line', effects: { vault: -2, builders: -2, overhead: -4, trust: 6 }, delayedEffects: null, nextRole: 'delegate' },
        right: { stamp: 'Join Board', effects: { vault: 4, builders: 4, overhead: 0, trust: -2 }, delayedEffects: null, nextRole: 'foundation' }
      };
    },

    buildCrossroads2: function (preset, role) {
      var f = this.getChainFlavor(preset.id);
      if (role === 'holder') {
        return {
          id: 'crossroads-2', act: 2, quarter: 'Q4 2028', tags: ['crossroads'], isCrossroads: true,
          headline: 'Crossroads: Reformer Pivot',
          dilemma: 'Storm clouds gather for 2029. Remain a watchdog or step into ' + f.foundationLabel + '?',
          left: { stamp: 'Stay Reformer', effects: { vault: -2, builders: -2, overhead: -4, trust: 6 }, delayedEffects: null, nextRole: 'holder' },
          right: { stamp: 'Lead Foundation', effects: { vault: 4, builders: 4, overhead: 0, trust: -2 }, delayedEffects: null, nextRole: 'foundation' }
        };
      }
      if (role === 'delegate') {
        return {
          id: 'crossroads-2', act: 2, quarter: 'Q4 2028', tags: ['crossroads'], isCrossroads: true,
          headline: 'Crossroads: Election Eve',
          dilemma: 'Voters demand accountability before 2029. Keep delegating or return to grassroots?',
          left: { stamp: 'Stay Delegate', effects: { vault: 4, builders: 4, overhead: 0, trust: -2 }, delayedEffects: null, nextRole: 'delegate' },
          right: { stamp: 'Go Grassroots', effects: { vault: -2, builders: -2, overhead: -4, trust: 8 }, delayedEffects: null, nextRole: 'holder' }
        };
      }
      return {
        id: 'crossroads-2', act: 2, quarter: 'Q4 2028', tags: ['crossroads'], isCrossroads: true,
        headline: 'Crossroads: Council Split',
        dilemma: 'Factions clash ahead of 2029. Stay an insider or run as ' + f.delegateLabel + '?',
        left: { stamp: 'Stay Insider', effects: { vault: 4, builders: 4, overhead: 6, trust: -6 }, delayedEffects: null, nextRole: 'foundation' },
        right: { stamp: 'Run As ' + f.delegateLabel, effects: { vault: -2, builders: -2, overhead: -4, trust: 6 }, delayedEffects: null, nextRole: 'delegate' }
      };
    },

    buildAct3EndCards: function (preset, options) {
      var f = this.getChainFlavor(preset.id);
      var opts = options || {};
      var isCalmBounded = Boolean(opts.boundedCalendar) && (typeof opts.fatigue === 'number' ? opts.fatigue < 50 : true);

      var beat11 = isCalmBounded
        ? {
            id: 'act3-quorum-strong', act: 3, quarter: 'Q1 2030', tags: ['calendar', 'pli'],
            headline: 'Quorum Holds Strong',
            dilemma: 'Bounded calendar cleared proposal spam. Active citizens hold quorum \u2014 lock in build-first funding?',
            left: { stamp: 'Lock PLI Standard', effects: { vault: 6, builders: -4, overhead: -6, trust: 6, fatigue: -8 }, delayedEffects: null },
            right: { stamp: 'Keep Flexible Grants', effects: { vault: -6, builders: 8, overhead: 6, trust: -4, fatigue: 8 }, delayedEffects: null }
          }
        : {
            id: 'act3-whale', act: 3, quarter: 'Q1 2030', tags: ['whale', 'rti'], hasGap: true,
            gapNote: '[G] Whale-backed spend lacks delivery milestones.',
            headline: 'Whale & Apathy Pressure',
            dilemma: 'Voter fatigue lets whales push self-serving spend. Counter with RTI and sunset or yield?',
            left: { stamp: 'Yield To Whales', effects: { vault: -4, builders: 8, overhead: 4, trust: -6, fatigue: 12 }, delayedEffects: null },
            right: { stamp: 'Counter With RTI', effects: { vault: 6, builders: -4, overhead: -4, trust: 2, fatigue: -12 }, delayedEffects: null }
          };

      var boss = {
        id: 'act3-boss', act: 3, quarter: 'Q4 2030', tags: ['charter', 'lms'],
        headline: '2030 Citadel Final Charter',
        dilemma: f.bossDilemma,
        left: { stamp: 'Lock 10C Charter', effects: { vault: 2, builders: -4, overhead: -4, trust: 0, fatigue: -12 }, delayedEffects: null, lmsActive: true },
        right: { stamp: 'Reject Guardrails', effects: { vault: 0, builders: 8, overhead: 2, trust: 0, fatigue: 4 }, delayedEffects: null }
      };

      return [beat11, boss];
    }
  };
})(window);
