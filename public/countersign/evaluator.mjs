// Office Noun · Countersign — Programmatic Acceptance Gate Evaluator (JSON & CSV)
// Evaluates deliverable result files locally in browser/Node and produces compact signed proof receipts
// without leaking private underlying rows into the contract ledger.

import { sha256BytesHex } from "./crypto.mjs";

const dec = new TextDecoder();

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const s = String(text || "").replace(/^\uFEFF/, "");

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      const raw = (cols[idx] ?? "").trim();
      if (raw === "true") obj[h] = true;
      else if (raw === "false") obj[h] = false;
      else if (raw !== "" && !Number.isNaN(Number(raw)) && /^-?\d+(\.\d+)?$/.test(raw)) obj[h] = Number(raw);
      else obj[h] = raw;
    });
    return obj;
  });
}

export function extractRecords(text, fileName = "") {
  const trimmed = String(text || "").trim();
  const looksJson = fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  if (looksJson) {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return { format: "json", records: parsed, meta: {} };
    for (const key of ["cases", "results", "rows", "items", "records", "benchmarks"]) {
      if (Array.isArray(parsed?.[key])) {
        const meta = { ...parsed };
        delete meta[key];
        return { format: "json", records: parsed[key], meta };
      }
    }
    if (parsed && typeof parsed === "object") {
      return { format: "json", records: [parsed], meta: parsed };
    }
    throw new Error("JSON root must be an object or array of records");
  }
  const records = parseCsv(trimmed);
  return { format: "csv", records, meta: {} };
}

function isTruthyPass(val) {
  if (val === true || val === 1) return true;
  if (typeof val === "string") {
    const low = val.trim().toLowerCase();
    return low === "pass" || low === "passed" || low === "true" || low === "ok" || low === "yes";
  }
  return false;
}

function isEmptyCell(val) {
  return val === null || val === undefined || (typeof val === "string" && val.trim() === "");
}

export async function evaluateAcceptanceFile({ fileName, bytes, spec }) {
  const rawBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const fileSha256 = await sha256BytesHex(rawBytes);
  const text = dec.decode(rawBytes);

  let extracted;
  try {
    extracted = extractRecords(text, fileName);
  } catch (err) {
    return {
      passed: false,
      fileName,
      fileSize: rawBytes.length,
      fileSha256,
      format: "unknown",
      rowCount: 0,
      ruleResults: [
        {
          id: "parse",
          label: "Parse structured results file",
          passed: false,
          expected: "Valid JSON or CSV",
          actual: err.message,
        },
      ],
      summary: `Could not parse ${fileName}: ${err.message}`,
      evaluatedAt: new Date().toISOString(),
    };
  }

  const { format, records } = extracted;
  const rules = [];
  const rowCount = records.length;

  if (spec.minRows !== undefined) {
    rules.push({
      id: "minRows",
      label: "Minimum record count",
      passed: rowCount >= spec.minRows,
      expected: `>= ${spec.minRows} rows`,
      actual: `${rowCount} rows`,
    });
  }

  if (spec.maxRows !== undefined) {
    rules.push({
      id: "maxRows",
      label: "Maximum record count",
      passed: rowCount <= spec.maxRows,
      expected: `<= ${spec.maxRows} rows`,
      actual: `${rowCount} rows`,
    });
  }

  if (Array.isArray(spec.requiredFields) && spec.requiredFields.length > 0) {
    let missingCells = 0;
    const totalCells = Math.max(1, rowCount * spec.requiredFields.length);
    const missingColumns = new Set();
    for (const r of records) {
      for (const f of spec.requiredFields) {
        if (!(f in r) || isEmptyCell(r[f])) {
          missingCells += 1;
          if (!(f in r)) missingColumns.add(f);
        }
      }
    }
    const nullRate = rowCount === 0 ? 1 : missingCells / totalCells;
    const maxNullRate = spec.maxNullRate ?? 0;
    rules.push({
      id: "requiredFields",
      label: `Required fields (${spec.requiredFields.join(", ")})`,
      passed: rowCount > 0 && missingColumns.size === 0 && nullRate <= maxNullRate,
      expected: maxNullRate === 0 ? "0% missing" : `<= ${(maxNullRate * 100).toFixed(1)}% missing`,
      actual: missingColumns.size
        ? `Missing cols: ${Array.from(missingColumns).join(", ")}`
        : `${(nullRate * 100).toFixed(2)}% missing (${missingCells}/${totalCells})`,
    });
  }

  if (spec.uniqueField) {
    const seen = new Set();
    let dupes = 0;
    for (const r of records) {
      const k = String(r[spec.uniqueField] ?? "");
      if (k === "" || seen.has(k)) dupes += 1;
      else seen.add(k);
    }
    rules.push({
      id: "uniqueField",
      label: `Unique key (${spec.uniqueField})`,
      passed: rowCount > 0 && dupes === 0,
      expected: "0 duplicates",
      actual: `${dupes} duplicate/blank`,
    });
  }

  if (spec.passField && spec.minPassRate !== undefined) {
    const passedRows = records.filter((r) => isTruthyPass(r[spec.passField])).length;
    const rate = rowCount === 0 ? 0 : passedRows / rowCount;
    rules.push({
      id: "minPassRate",
      label: `Pass rate on "${spec.passField}"`,
      passed: rowCount > 0 && rate >= spec.minPassRate,
      expected: `>= ${(spec.minPassRate * 100).toFixed(0)}%`,
      actual: `${(rate * 100).toFixed(1)}% (${passedRows}/${rowCount})`,
    });
  }

  if (Array.isArray(spec.mustPassIds) && spec.mustPassIds.length > 0) {
    const idField = spec.idField || "case_id";
    const passField = spec.passField || "passed";
    const failedCritical = [];
    for (const reqId of spec.mustPassIds) {
      const match = records.find((r) => String(r[idField]) === String(reqId));
      if (!match || !isTruthyPass(match[passField])) failedCritical.push(reqId);
    }
    rules.push({
      id: "mustPassIds",
      label: `Critical gate cases (${spec.mustPassIds.join(", ")})`,
      passed: failedCritical.length === 0,
      expected: "All critical cases pass",
      actual: failedCritical.length === 0 ? `All ${spec.mustPassIds.length} passed` : `Failed/missing: ${failedCritical.join(", ")}`,
    });
  }

  if (Array.isArray(spec.metrics)) {
    for (const m of spec.metrics) {
      const vals = records.map((r) => Number(r[m.field])).filter((n) => Number.isFinite(n));
      if (vals.length === 0) {
        rules.push({
          id: `metric_${m.field}`,
          label: m.label || `${m.agg || "avg"} ${m.field}`,
          passed: false,
          expected: `${m.op} ${m.threshold}`,
          actual: "No numeric values",
        });
        continue;
      }
      let aggVal;
      if (m.agg === "max") aggVal = Math.max(...vals);
      else if (m.agg === "min") aggVal = Math.min(...vals);
      else if (m.agg === "sum") aggVal = vals.reduce((a, b) => a + b, 0);
      else aggVal = vals.reduce((a, b) => a + b, 0) / vals.length;

      const ok = m.op === "<=" ? aggVal <= m.threshold : aggVal >= m.threshold;
      rules.push({
        id: `metric_${m.field}`,
        label: m.label || `${m.agg || "avg"} ${m.field}`,
        passed: ok,
        expected: `${m.op} ${m.threshold}${m.unit || ""}`,
        actual: `${Number(aggVal.toFixed(3))}${m.unit || ""}`,
      });
    }
  }

  const allPassed = rules.length > 0 && rules.every((r) => r.passed);
  const passCount = rules.filter((r) => r.passed).length;
  return {
    passed: allPassed,
    fileName,
    fileSize: rawBytes.length,
    fileSha256,
    format,
    rowCount,
    ruleResults: rules,
    summary: allPassed
      ? `PASS (${passCount}/${rules.length} gates met across ${rowCount} ${format.toUpperCase()} records)`
      : `FAIL (${passCount}/${rules.length} gates met across ${rowCount} ${format.toUpperCase()} records)`,
    evaluatedAt: new Date().toISOString(),
  };
}

// Generates a realistic passing OR failing sample JSON/CSV file matching any evalSpec (for Tabletop Sandbox)
export function generateSampleEvalFile(spec, shouldPass = true) {
  const count = Math.max(spec.minRows || 10, 10);
  const idField = spec.idField || "case_id";
  const passField = spec.passField || "passed";
  const mustIds = spec.mustPassIds || [];
  const rows = [];

  for (let i = 0; i < count; i += 1) {
    const id = i < mustIds.length ? mustIds[i] : `row-${String(i + 1).padStart(3, "0")}`;
    const row = { [idField]: id };
    if (Array.isArray(spec.requiredFields)) {
      for (const f of spec.requiredFields) {
        if (f === idField || f === passField) continue;
        if (f.includes("time") || f.includes("date")) row[f] = "2026-12-28T18:00:00Z";
        else if (f.includes("license") || f.includes("source")) row[f] = "CC0-verified";
        else if (f.includes("notes") || f.includes("rationale")) row[f] = "Verified against rubric";
        else row[f] = `val-${i + 1}`;
      }
    }
    if (spec.passField) {
      if (shouldPass) {
        row[passField] = true;
      } else {
        // Make it miss pass rate AND fail first critical case
        row[passField] = i >= Math.ceil(count * 0.4);
      }
    }
    if (Array.isArray(spec.metrics)) {
      for (const m of spec.metrics) {
        if (shouldPass) {
          if (m.agg === "sum") {
            row[m.field] = m.op === "<=" ? Number(((m.threshold * 0.8) / count).toFixed(2)) : Number(((m.threshold * 1.2) / count).toFixed(2));
          } else {
            row[m.field] = m.op === "<=" ? Number((m.threshold * 0.72).toFixed(3)) : Number((m.threshold * 1.04).toFixed(3));
          }
        } else {
          if (m.agg === "sum") {
            row[m.field] = m.op === "<=" ? Number(((m.threshold * 1.35) / count).toFixed(2)) : Number(((m.threshold * 0.5) / count).toFixed(2));
          } else {
            row[m.field] = m.op === "<=" ? Number((m.threshold * 1.45).toFixed(3)) : Number((m.threshold * 0.75).toFixed(3));
          }
        }
      }
    }
    if (!shouldPass && i === count - 1 && Array.isArray(spec.requiredFields) && spec.requiredFields.length > 2) {
      row[spec.requiredFields[spec.requiredFields.length - 1]] = "";
    }
    rows.push(row);
  }

  const format = spec.preferredFormat || "json";
  const tag = shouldPass ? "passing" : "failing";
  if (format === "csv") {
    const headers = Object.keys(rows[0]);
    const lines = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))];
    return {
      fileName: `${spec.fixturePrefix || "results"}-${tag}.csv`,
      text: lines.join("\n"),
    };
  }
  return {
    fileName: `${spec.fixturePrefix || "results"}-${tag}.json`,
    text: JSON.stringify({ schema: "countersign-eval/v1", generated: tag, cases: rows }, null, 2),
  };
}
