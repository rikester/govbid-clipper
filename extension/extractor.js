/**
 * Pure JS solicitation & grant extractor + deadline math + CSV exporter.
 * Works identically in Chrome Side Panel and Node.js unit tests.
 */

export function extractOpportunityFromPage({ url = "", pageTitle = "", bodyText = "" }) {
  const cleanUrl = String(url || "").trim();
  const text = String(bodyText || "").replace(/\r\n/g, "\n");
  const lowerUrl = cleanUrl.toLowerCase();

  let source = "Web";
  if (lowerUrl.includes("sam.gov")) source = "SAM.gov";
  else if (lowerUrl.includes("grants.gov")) source = "Grants.gov";

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Title: prefer first meaningful H1-like line or cleaned document title
  let title = String(pageTitle || "")
    .replace(/\s*[-|]\s*(SAM\.gov|Grants\.gov).*$/i, "")
    .trim();
  if (!title && lines.length > 0) {
    title = lines[0].slice(0, 140);
  }

  // Solicitation / Opportunity Number
  const solMatch =
    text.match(/(?:Notice ID|Solicitation Number|Opportunity Number|Funding Opportunity Number)\s*[:#]?\s*([A-Z0-9][A-Z0-9._-]{3,35})/i) ||
    cleanUrl.match(/\/(?:opp|search-results-detail)\/([A-Za-z0-9_-]{5,40})/i);
  const solicitationNumber = solMatch ? solMatch[1].trim() : "";

  // Agency / Department
  const agencyMatch = text.match(
    /(?:Department\/Ind\.?\s*Agency|Agency|Sub-tier|Office)\s*[:]\s*([^\n]{3,90})/i
  );
  const agency = agencyMatch ? agencyMatch[1].trim() : "";

  // NAICS Code
  const naicsMatch = text.match(/\bNAICS(?:\s*Code)?\s*[:#]?\s*(\d{5,6})\b/i);
  const naics = naicsMatch ? naicsMatch[1].trim() : "";

  // Set-Aside / Eligibility
  const setAsideMatch = text.match(
    /(?:Set Aside|Set-Aside|Eligibility)\s*[:]\s*([^\n]{3,80})/i
  );
  const setAside = setAsideMatch ? setAsideMatch[1].trim() : "";

  // Award Ceiling / Estimated Funding
  const awardMatch = text.match(
    /(?:Award Ceiling|Estimated Total Program Funding|Estimated Award|Contract Value)\s*[:]\s*(\$?[0-9][0-9,.\s]*(?:M|K|Million|Thousand)?)/i
  );
  const estimatedAward = awardMatch ? awardMatch[1].trim() : "";

  // Deadline / Response Date
  const dlMatch = text.match(
    /(?:Response Date|Current Response Date|Close Date|Closing Date|Application Deadline|Due Date)\s*[:]\s*([A-Za-z0-9,/\-: ]{6,40})/i
  );
  const deadlineRaw = dlMatch ? dlMatch[1].trim() : "";

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    source,
    title: title || "Untitled Solicitation",
    solicitationNumber,
    agency,
    naics,
    setAside,
    estimatedAward,
    deadline: deadlineRaw,
    url: cleanUrl,
    status: "Reviewing",
    fitScore: 7,
    notes: "",
    savedAt: new Date().toISOString().slice(0, 10),
  };
}

export function daysUntilDeadline(deadlineStr, now = new Date()) {
  if (!deadlineStr) return null;
  const cleaned = String(deadlineStr)
    .replace(/\b(EST|EDT|CST|CDT|PST|PDT|UTC)\b/gi, "")
    .trim();
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = parsed.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function escapeCsvCell(val) {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function opportunitiesToCsv(items = []) {
  const headers = [
    "Saved Date",
    "Status",
    "Fit Score",
    "Source",
    "Solicitation Number",
    "Title",
    "Agency",
    "NAICS",
    "Set-Aside",
    "Estimated Award",
    "Deadline",
    "URL",
    "Notes",
  ];
  const rows = [headers.join(",")];
  for (const it of items) {
    rows.push(
      [
        it.savedAt,
        it.status,
        it.fitScore,
        it.source,
        it.solicitationNumber,
        it.title,
        it.agency,
        it.naics,
        it.setAside,
        it.estimatedAward,
        it.deadline,
        it.url,
        it.notes,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return rows.join("\r\n");
}
