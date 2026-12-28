// Office Noun · Countersign — Dynamic SmartPy v0.25.3 Tezos Escrow & Split Contract Generator
// Generates a compilable, test-verified SmartPy contract tailored to ANY multi-party Countersign deal:
// - Role-gated milestones & dependency locks
// - SHA-256 deliverable artifact commitments on-chain (sp.bytes)
// - Cure window timer & designated Arbiter split/release/refund rulings
// - Immutable basis-point revenue splitter (if deal defines splits)

function pyStr(s) {
  return JSON.stringify(String(s || "").replace(/\r?\n/g, " ").slice(0, 140));
}

function toMutez(amount, currency) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (String(currency || "").toUpperCase() === "XTZ") {
    return Math.max(1, Math.round(amount * 1_000_000));
  }
  // For non-XTZ agreements (e.g. USD practice tracking), represent as 1 mutez = 1 micro-unit reference or 0 escrow mutez
  return 0;
}

export function generateSmartPyContract(state) {
  const terms = state.terms;
  const parties = terms.parties || [];
  const obligations = state.obligations || [];
  const splits = terms.splits || [];
  const cureSeconds = Math.max(60, Math.round((terms.cureWindowHours || 48) * 3600));

  const partyIndexById = new Map(parties.map((p, idx) => [p.id, idx]));
  const obIndexById = new Map(obligations.map((o, idx) => [o.id, idx]));

  const arbiterParty = parties.find((p) => p.roleType === "arbiter") || parties[0];
  const arbiterVar = `party_${partyIndexById.get(arbiterParty.id) ?? 0}`;

  const partySetupLines = parties.map((p, idx) => {
    const safeName = p.name.replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 32) || `Party_${idx}`;
    return `    party_${idx} = sp.test_account(${pyStr(safeName)})  # ${p.role} (${p.tz1 || "unbound"})`;
  });

  const milestoneInitLines = obligations.map((ob, idx) => {
    const fromIdx = partyIndexById.get(ob.fromPartyId) ?? 0;
    const toIdx = partyIndexById.get(ob.toPartyId) ?? 0;
    const verIdx = partyIndexById.get(ob.verifierPartyId || ob.toPartyId) ?? toIdx;
    const mutez = toMutez(ob.amount, ob.currency);
    const firstDep = ob.dependsOn?.[0];
    const hasDep = firstDep !== undefined && obIndexById.has(firstDep);
    const depIdx = hasDep ? obIndexById.get(firstDep) : 0;
    const autoVest = ob.autoVestOnDependencies ? "True" : "False";

    return [
      `        ${idx}: sp.record(`,
      `            code=${pyStr(ob.code || `M${idx + 1}`)},`,
      `            kind=${pyStr(ob.kind)},`,
      `            maker=party_${fromIdx}.address,`,
      `            recipient=party_${toIdx}.address,`,
      `            verifier=party_${verIdx}.address,`,
      `            escrow_mutez=sp.mutez(${mutez}),`,
      `            funded=False,`,
      `            has_dep=${hasDep ? "True" : "False"},`,
      `            dep_id=${depIdx},`,
      `            auto_vest=${autoVest},`,
      `            artifact_sha256=sp.bytes("0x"),`,
      `            status=0,  # 0=PENDING 1=DELIVERED 2=CURE_REQ 3=CONFIRMED 4=DISPUTED 5=RESOLVED`,
      `            cure_deadline=sp.timestamp(0),`,
      `        ),`,
    ].join("\n");
  });

  const hasSplits = splits.length > 0 && splits.reduce((a, s) => a + Number(s.bps || 0), 0) === 10000;
  const splitInitLines = hasSplits
    ? splits.map((s) => {
        const idx = partyIndexById.get(s.partyId) ?? 0;
        return `        sp.record(recipient=party_${idx}.address, bps=${Math.round(Number(s.bps))}),`;
      })
    : [];

  // Build realistic automated SmartPy test calls covering the actual deal's obligations
  const scenarioSteps = [];
  const confirmed = new Set();
  let stepGuard = 0;

  while (confirmed.size < obligations.length && stepGuard < obligations.length + 2) {
    stepGuard += 1;
    for (let idx = 0; idx < obligations.length; idx += 1) {
      if (confirmed.has(idx)) continue;
      const ob = obligations[idx];
      const firstDep = ob.dependsOn?.[0];
      const depIdx = firstDep !== undefined ? obIndexById.get(firstDep) : null;
      if (depIdx !== null && depIdx !== undefined && !confirmed.has(depIdx)) continue;

      const fromIdx = partyIndexById.get(ob.fromPartyId) ?? 0;
      const verIdx = partyIndexById.get(ob.verifierPartyId || ob.toPartyId) ?? (partyIndexById.get(ob.toPartyId) ?? 0);
      const mutez = toMutez(ob.amount, ob.currency);

      if (ob.autoVestOnDependencies) {
        scenarioSteps.push(`    # ${ob.code}: Conditional rights auto-vest once dependencies confirm`);
        scenarioSteps.push(`    c.claim_vested(${idx}, _sender=party_${verIdx})`);
        confirmed.add(idx);
        continue;
      }

      if (mutez > 0) {
        scenarioSteps.push(`    # ${ob.code}: Fund ${ob.amount} XTZ (${mutez} mutez) escrow`);
        scenarioSteps.push(`    c.fund_milestone(${idx}, _sender=party_${fromIdx}, _amount=sp.mutez(${mutez}))`);
      }

      scenarioSteps.push(`    # ${ob.code}: Seal delivery SHA-256 commitment`);
      scenarioSteps.push(
        `    c.submit_delivery(milestone_id=${idx}, artifact_sha256=sp.bytes("0x${String(idx + 1).repeat(64).slice(0, 64)}"), _sender=party_${fromIdx})`
      );

      // Verify self-approval is rejected when verifier != maker
      if (verIdx !== fromIdx) {
        scenarioSteps.push(`    # Guardrail: maker cannot self-approve ${ob.code}`);
        scenarioSteps.push(`    c.confirm_milestone(${idx}, _sender=party_${fromIdx}, _valid=False)`);
        scenarioSteps.push(`    # Appointed verifier confirms ${ob.code} (releasing escrow if funded)`);
        scenarioSteps.push(`    c.confirm_milestone(${idx}, _sender=party_${verIdx})`);
      } else {
        // Fallback if a custom draft set same party
        const altIdx = (fromIdx + 1) % Math.max(1, parties.length);
        scenarioSteps.push(`    c.confirm_milestone(${idx}, _sender=party_${altIdx}, _valid=False)`);
      }
      confirmed.add(idx);
    }
  }

  if (hasSplits) {
    scenarioSteps.push(`    # Test automatic Tezos revenue split distribution (10,000 bps total)`);
    scenarioSteps.push(`    c.distribute_revenue(_sender=party_0, _amount=sp.tez(10))`);
  }

  const termsHashHex = state.currentTermsHash || "0".repeat(64);

  return `"""
Office Noun · Countersign — Generated Tezos Escrow & Confirmation Contract
Deal: ${terms.title} (${terms.serial})
Terms SHA-256: ${termsHashHex}
Target Compiler: SmartPy 0.25.x (Michelson / Tezos)

This contract mirrors your off-chain signed Countersign deal:
- Locks each milestone behind its declared upstream dependency
- Stores SHA-256 deliverable commitments on-chain (sp.bytes)
- Blocks self-approval (verifier != maker enforced on-chain)
- Supports Cure Notices with on-chain deadline + Arbiter release/split/refund rulings
${hasSplits ? "- Includes immutable basis-point revenue split distribution\n" : ""}- CC0 / generated locally by Office Noun Countersign. Audit before mainnet deployment.
"""
import smartpy as sp


@sp.module
def main():
    milestone_t: type = sp.record(
        code=sp.string,
        kind=sp.string,
        maker=sp.address,
        recipient=sp.address,
        verifier=sp.address,
        escrow_mutez=sp.mutez,
        funded=sp.bool,
        has_dep=sp.bool,
        dep_id=sp.nat,
        auto_vest=sp.bool,
        artifact_sha256=sp.bytes,
        status=sp.nat,
        cure_deadline=sp.timestamp,
    )

    split_t: type = sp.record(
        recipient=sp.address,
        bps=sp.nat,
    )

    class CountersignEscrow(sp.Contract):
        def __init__(
            self,
            deal_serial: sp.string,
            terms_sha256: sp.bytes,
            arbiter: sp.address,
            cure_seconds: sp.int,
            milestones: sp.map[sp.nat, milestone_t],
            splits: sp.list[split_t],
        ):
            self.data.deal_serial = deal_serial
            self.data.terms_sha256 = terms_sha256
            self.data.arbiter = arbiter
            self.data.cure_seconds = cure_seconds
            self.data.milestones = milestones
            self.data.splits = splits
            self.data.total_distributed = sp.mutez(0)

        @sp.entrypoint
        def fund_milestone(self, milestone_id: sp.nat):
            m = self.data.milestones[milestone_id]
            assert sp.sender == m.maker, "ONLY_PAYER_CAN_FUND"
            assert not m.funded, "ALREADY_FUNDED"
            assert m.escrow_mutez > sp.mutez(0), "NO_XTZ_ESCROW_REQUIRED"
            assert sp.amount == m.escrow_mutez, "EXACT_ESCROW_AMOUNT_REQUIRED"
            if m.has_dep:
                dep = self.data.milestones[m.dep_id]
                assert dep.status == 3 or dep.status == 5, "UPSTREAM_DEPENDENCY_LOCKED"
            m.funded = True
            self.data.milestones[milestone_id] = m

        @sp.entrypoint
        def submit_delivery(self, milestone_id: sp.nat, artifact_sha256: sp.bytes):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_DELIVERY"
            m = self.data.milestones[milestone_id]
            assert sp.sender == m.maker, "ONLY_MAKER_CAN_DELIVER"
            assert not m.auto_vest, "AUTO_VEST_RIGHTS_ONLY"
            assert m.status == 0 or m.status == 2, "INVALID_DELIVERY_STATE"
            if m.has_dep:
                dep = self.data.milestones[m.dep_id]
                assert dep.status == 3 or dep.status == 5, "UPSTREAM_DEPENDENCY_LOCKED"
            if m.escrow_mutez > sp.mutez(0):
                assert m.funded, "FUND_ESCROW_FIRST"
            assert sp.len(artifact_sha256) == 32, "SHA256_MUST_BE_32_BYTES"
            m.artifact_sha256 = artifact_sha256
            m.status = 1
            self.data.milestones[milestone_id] = m

        @sp.entrypoint
        def request_cure(self, milestone_id: sp.nat):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_CURE"
            m = self.data.milestones[milestone_id]
            assert sp.sender == m.verifier, "ONLY_VERIFIER_CAN_REQUEST_CURE"
            assert m.status == 1, "MUST_BE_DELIVERED"
            m.status = 2
            m.cure_deadline = sp.add_seconds(sp.now, self.data.cure_seconds)
            self.data.milestones[milestone_id] = m

        @sp.entrypoint
        def confirm_milestone(self, milestone_id: sp.nat):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_CONFIRM"
            m = self.data.milestones[milestone_id]
            assert sp.sender == m.verifier, "ONLY_APPOINTED_VERIFIER"
            assert sp.sender != m.maker, "NO_SELF_APPROVAL"
            assert m.status == 1, "DELIVERY_REQUIRED_BEFORE_CONFIRM"
            m.status = 3
            self.data.milestones[milestone_id] = m
            if m.funded and m.escrow_mutez > sp.mutez(0):
                sp.send(m.recipient, m.escrow_mutez)

        @sp.entrypoint
        def claim_vested(self, milestone_id: sp.nat):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_VEST"
            m = self.data.milestones[milestone_id]
            assert m.auto_vest, "NOT_AUTO_VESTING"
            assert m.status == 0, "ALREADY_VESTED"
            if m.has_dep:
                dep = self.data.milestones[m.dep_id]
                assert dep.status == 3 or dep.status == 5, "UPSTREAM_DEPENDENCY_LOCKED"
            m.status = 3
            self.data.milestones[milestone_id] = m

        @sp.entrypoint
        def escalate_dispute(self, milestone_id: sp.nat):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_ESCALATE"
            m = self.data.milestones[milestone_id]
            assert sp.sender == m.maker or sp.sender == m.recipient or sp.sender == m.verifier, "PARTY_ONLY"
            assert m.status == 1 or m.status == 2, "DISPUTE_STATE_INVALID"
            m.status = 4
            self.data.milestones[milestone_id] = m

        @sp.entrypoint
        def arbiter_rule(self, milestone_id: sp.nat, recipient_bps: sp.nat):
            assert sp.amount == sp.mutez(0), "NO_TEZ_ON_RULING"
            assert sp.sender == self.data.arbiter, "ONLY_ARBITER_CAN_RULE"
            assert recipient_bps <= 10000, "BPS_OUT_OF_RANGE"
            m = self.data.milestones[milestone_id]
            assert m.status == 4 or m.status == 2, "NOT_IN_DISPUTE"
            m.status = 5
            self.data.milestones[milestone_id] = m
            if m.funded and m.escrow_mutez > sp.mutez(0):
                to_recipient = sp.split_tokens(m.escrow_mutez, recipient_bps, 10000)
                to_payer = m.escrow_mutez - to_recipient
                if to_recipient > sp.mutez(0):
                    sp.send(m.recipient, to_recipient)
                if to_payer > sp.mutez(0):
                    sp.send(m.maker, to_payer)

        @sp.entrypoint
        def distribute_revenue(self):
            assert sp.amount > sp.mutez(0), "NO_REVENUE_SENT"
            assert sp.len(self.data.splits) > 0, "NO_SPLITS_CONFIGURED"
            total_bps = 0
            for s in self.data.splits:
                total_bps += s.bps
            assert total_bps == 10000, "SPLITS_MUST_SUM_10000_BPS"
            paid = sp.mutez(0)
            for s in self.data.splits:
                share = sp.split_tokens(sp.amount, s.bps, 10000)
                if share > sp.mutez(0):
                    sp.send(s.recipient, share)
                    paid += share
            dust = sp.amount - paid
            if dust > sp.mutez(0):
                sp.send(self.data.arbiter, dust)
            self.data.total_distributed += sp.amount


@sp.add_test()
def test():
    sc = sp.test_scenario(${pyStr(`Countersign · ${terms.serial}`)}, main)
${partySetupLines.join("\n")}

    milestones = {
${milestoneInitLines.join("\n")}
    }

    splits = [
${splitInitLines.join("\n")}
    ]

    c = main.CountersignEscrow(
        deal_serial=${pyStr(terms.serial)},
        terms_sha256=sp.bytes("0x${termsHashHex}"),
        arbiter=${arbiterVar}.address,
        cure_seconds=${cureSeconds},
        milestones=milestones,
        splits=splits,
    )
    sc += c

${scenarioSteps.join("\n")}
    sc.verify(c.balance == sp.mutez(0))
`;
}
