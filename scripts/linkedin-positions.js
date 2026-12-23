import { Buffer } from "node:buffer";
import { inflateRawSync } from "node:zlib";

// LinkedIn doesn't document these. If an export fails the column check, compare
// its header row with this list.
const REQUIRED_COLUMNS = ["Company Name", "Title", "Started On", "Finished On"];
const OPTIONAL_COLUMNS = ["Description", "Location"];

const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];

const IGNORED_ORG_WORDS = new Set([
  "the", "and", "ltd", "limited", "inc", "llc", "corp", "co", "company", "gmbh", "plc", "בעמ",
]);

/* =======================
   Reading the export
======================= */
export function readPositions(buffer) {
  const isZip = buffer.subarray(0, 2).toString("latin1") === "PK";
  return parsePositions(isZip ? findPositionsCsv(buffer) : buffer.toString("utf8"));
}

function findPositionsCsv(buffer) {
  const csvFiles = readZipEntries(buffer).filter((e) => /\.csv$/i.test(e.name));

  // LinkedIn translates file names for some accounts, but not the header row.
  const match =
    csvFiles.find((e) => /(^|[\\/])positions\.csv$/i.test(e.name)) ??
    csvFiles.find((e) => {
      const header = e.read().replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0];
      return header.includes("Company Name") && header.includes("Title");
    });

  if (!match) {
    throw new Error(
      'This ZIP has no Positions.csv. Request the export again with "Positions" selected.'
    );
  }
  return match.read();
}

function readZipEntries(buffer) {
  const unreadable = () =>
    new Error("Can't read this ZIP. Extract it and pass the path to Positions.csv instead.");

  try {
    const end = buffer.lastIndexOf(Buffer.from("PK\x05\x06", "latin1"));
    if (end < 0) throw unreadable();
    const count = buffer.readUInt16LE(end + 10);
    let at = buffer.readUInt32LE(end + 16);

    return Array.from({ length: count }, () => {
      if (buffer.readUInt32LE(at) !== 0x02014b50) throw unreadable();
      const method = buffer.readUInt16LE(at + 10);
      const size = buffer.readUInt32LE(at + 20);
      const nameLength = buffer.readUInt16LE(at + 28);
      const local = buffer.readUInt32LE(at + 42);
      const name = buffer.toString("utf8", at + 46, at + 46 + nameLength);
      at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);

      const read = () => {
        try {
          const start =
            local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
          const data = buffer.subarray(start, start + size);
          return (method === 0 ? data : inflateRawSync(data)).toString("utf8");
        } catch {
          throw unreadable();
        }
      };
      return { name, read };
    });
  } catch {
    throw unreadable();
  }
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  const endRow = () => {
    row.push(field);
    if (row.some((cell) => cell.trim())) rows.push(row);
    row = [];
    field = "";
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") endRow();
    else if (char !== "\r") field += char;
  }

  if (quoted) throw new Error("The CSV ends inside a quoted value. Download the export again.");
  endRow();
  return rows;
}

export function parsePositions(text) {
  const [header = [], ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
  const columns = header.map((name) => name.trim());
  const known = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];
  const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));
  const unexpected = columns.filter((name) => !known.includes(name));

  if (missing.length || unexpected.length) {
    throw new Error(
      [
        "This file doesn't have the columns expected in LinkedIn's Positions.csv.",
        missing.length ? `  Missing: ${missing.join(", ")}` : null,
        unexpected.length ? `  Unexpected: ${unexpected.join(", ")}` : null,
        "Check that it is Positions.csv. If it is, LinkedIn has changed the format:",
        "update the column names at the top of scripts/linkedin-positions.js.",
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  return rows.map((cells, index) => {
    const label = `Position ${index + 1} in the export`;
    if (cells.length !== columns.length) {
      throw new Error(`${label} has ${cells.length} values, but there are ${columns.length} columns.`);
    }
    const value = Object.fromEntries(columns.map((name, i) => [name, cells[i].trim()]));
    return {
      company: value["Company Name"],
      title: value.Title,
      description: (value.Description ?? "").replace(/\s+/g, " "),
      start: parseDate(value["Started On"], `${label}, "Started On"`),
      end: parseDate(value["Finished On"], `${label}, "Finished On"`),
    };
  });
}

/** "Oct 2026" -> "2026-10", "2026" -> "2026", "" -> null */
function parseDate(text, label) {
  if (!text) return null;
  const [, month, year] = text.match(/^(?:([a-z]{3})[a-z]*\s+)?(\d{4})$/i) ?? [];
  const monthNumber = month ? MONTHS.indexOf(month.toLowerCase()) + 1 : null;
  if (!year || monthNumber === 0) {
    throw new Error(`${label} is "${text}". Expected a date like "Oct 2026".`);
  }
  return monthNumber ? `${year}-${String(monthNumber).padStart(2, "0")}` : year;
}

/* =======================
   Comparing with the site
======================= */
const toIso = (date) => date && (date.length === 4 ? `${date}-01-01` : `${date}-01`);

// A bare year from LinkedIn matches any month the site has in that year.
const sameDate = (iso, date) => (iso && date ? iso.startsWith(date) : !iso && !date);

const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const overlaps = (position, row) =>
  position.startDate < (toIso(row.end) ?? "9999") &&
  toIso(row.start) < (position.endDate ?? "9999");

function orgWords(name) {
  const words = name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/["'’.״׳]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const significant = words.filter((word) => !IGNORED_ORG_WORDS.has(word));
  return significant.length ? significant : words;
}

/** Exact names win; otherwise one name may be the start of the other. */
function findOrgs(work, company) {
  const target = orgWords(company);
  const matching = (isMatch) =>
    work.filter((org) =>
      [org.org, ...(org.linkedinNames ?? [])].some((name) => isMatch(orgWords(name)))
    );

  const exact = matching((words) => words.join("") === target.join(""));
  if (exact.length) return exact;

  return matching((words) => {
    const [short, long] = words.length < target.length ? [words, target] : [target, words];
    return short.length > 0 && short.every((word, i) => word === long[i]);
  });
}

const slug = (text) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

function uniqueId(base, usedIds) {
  let id = base;
  for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
  usedIds.add(id);
  return id;
}

/**
 * Works out what the export changes, without modifying `experience`.
 *
 * The same organisation and start date is a match. Other plausible pairs are
 * returned in `uncertain`; call again with `answers`, a Map from the row to the
 * id of the position it is, or to null if it is a new one.
 * Entries that are missing from the export are reported and kept.
 */
export function planImport(experience, rows, answers = new Map()) {
  const next = structuredClone(experience);
  const usable = rows.filter((row) => row.company && row.title && row.start);
  const skipped = rows.filter((row) => !usable.includes(row));

  const unmatched = new Set(
    next.work.flatMap((org) => org.positions.map((position) => ({ org, position })))
  );
  const matches = new Map();
  const claim = (row, entry) => {
    matches.set(row, entry);
    unmatched.delete(entry);
  };

  for (const [row, id] of answers) {
    if (id) claim(row, [...unmatched].find((entry) => entry.position.id === id));
  }

  const openRows = () => usable.filter((row) => !matches.has(row) && !answers.has(row));
  const candidatesFor = (row, isMatch) => {
    const orgs = findOrgs(next.work, row.company);
    return [...unmatched].filter((entry) => isMatch(entry.position, row, orgs.includes(entry.org)));
  };

  const claimUnambiguous = (isMatch) => {
    const options = openRows().map((row) => [row, candidatesFor(row, isMatch)]);
    for (const [row, entries] of options) {
      const isContested = options.some(([other, o]) => other !== row && o.includes(entries[0]));
      if (entries.length === 1 && !isContested) claim(row, entries[0]);
    }
  };

  const sameStart = (position, row) => sameDate(position.startDate, row.start);
  const sameRole = (position, row) => sameText(position.role, row.title);
  claimUnambiguous((p, row, sameOrg) => sameOrg && sameStart(p, row) && sameRole(p, row));
  claimUnambiguous((p, row, sameOrg) => sameOrg && sameStart(p, row));

  const uncertain = openRows()
    .map((row) => ({
      row,
      candidates: candidatesFor(
        row,
        (p, _, sameOrg) => sameStart(p, row) || (sameOrg && (sameRole(p, row) || overlaps(p, row)))
      ),
    }))
    .filter(({ candidates }) => candidates.length);

  const updated = [];
  for (const [row, { org, position }] of matches) {
    const changes = {};
    if (position.role !== row.title) changes.role = row.title;
    if (!sameDate(position.startDate, row.start)) changes.startDate = toIso(row.start);
    if (!sameDate(position.endDate, row.end)) changes.endDate = toIso(row.end);

    // Remember a confirmed organisation name, so that the next import doesn't ask again.
    const linkedinName = findOrgs(next.work, row.company).includes(org) ? null : row.company;
    if (linkedinName) org.linkedinNames = [...(org.linkedinNames ?? []), linkedinName];

    if (!linkedinName && !Object.keys(changes).length) continue;
    updated.push({ org, before: { ...position }, changes, linkedinName });
    Object.assign(position, changes);
  }

  const usedIds = new Set(next.work.flatMap((org) => [org.id, ...org.positions.map((p) => p.id)]));
  const added = [];
  for (const row of usable) {
    if (matches.has(row)) continue;

    const orgs = findOrgs(next.work, row.company);
    let org = orgs.length === 1 ? orgs[0] : null;
    const isNewOrg = !org;
    if (isNewOrg) {
      org = { id: uniqueId(`work-${slug(row.company)}`, usedIds), org: row.company, positions: [] };
      next.work.push(org);
    }

    const position = {
      id: uniqueId(`${org.id}-${slug(row.title)}-${row.start.slice(0, 4)}`, usedIds),
      role: row.title,
      startDate: toIso(row.start),
      endDate: toIso(row.end),
      description: row.description,
      bullets: [],
    };
    org.positions.push(position);
    added.push({ org, position, company: row.company, isNewOrg });
  }

  // /resume shows the last few positions of each organisation, so order matters.
  const reordered = [...added, ...updated.filter((u) => u.changes.startDate)];
  for (const { org } of reordered) {
    org.positions.sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  return { next, added, updated, missing: [...unmatched], skipped, uncertain };
}
