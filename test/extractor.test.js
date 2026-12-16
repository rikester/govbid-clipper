import test from "node:test";
import assert from "node:assert/strict";
import {
  daysUntilDeadline,
  escapeCsvCell,
  extractOpportunityFromPage,
  opportunitiesToCsv,
} from "../extension/extractor.js";

test("extracts SAM.gov solicitation metadata cleanly", () => {
  const opp = extractOpportunityFromPage({
    url: "https://sam.gov/opp/411e945762294e949ea425d5198dbaf1/view",
    pageTitle: "CNECTS Cybersecurity Services - SAM.gov",
    bodyText: [
      "Notice ID: FA2518-27-R-0001",
      "Department/Ind. Agency: DEPT OF DEFENSE",
      "NAICS Code: 541512",
      "Set Aside: Total Small Business",
      "Current Response Date: Jan 08, 2027",
      "Contract Value: $2,500,000",
    ].join("\n"),
  });

  assert.equal(opp.source, "SAM.gov");
  assert.equal(opp.title, "CNECTS Cybersecurity Services");
  assert.equal(opp.solicitationNumber, "FA2518-27-R-0001");
  assert.equal(opp.agency, "DEPT OF DEFENSE");
  assert.equal(opp.naics, "541512");
  assert.equal(opp.setAside, "Total Small Business");
  assert.equal(opp.estimatedAward, "$2,500,000");
  assert.equal(opp.deadline, "Jan 08, 2027");
});

test("extracts Grants.gov opportunity metadata cleanly", () => {
  const opp = extractOpportunityFromPage({
    url: "https://www.grants.gov/search-results-detail/364255",
    pageTitle: "NSF SBIR Phase I | Grants.gov",
    bodyText: [
      "Funding Opportunity Number: 27-501",
      "Agency: U.S. National Science Foundation",
      "Close Date: Mar 04, 2027",
      "Award Ceiling: $305,000",
    ].join("\n"),
  });

  assert.equal(opp.source, "Grants.gov");
  assert.equal(opp.title, "NSF SBIR Phase I");
  assert.equal(opp.solicitationNumber, "27-501");
  assert.equal(opp.estimatedAward, "$305,000");
});

test("daysUntilDeadline computes positive and negative days", () => {
  const now = new Date("2026-12-16T00:00:00Z");
  assert.equal(daysUntilDeadline("2026-12-26T00:00:00Z", now), 10);
  assert.equal(daysUntilDeadline("2026-12-10T00:00:00Z", now), -6);
});

test("opportunitiesToCsv escapes commas and quotes properly", () => {
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  const csv = opportunitiesToCsv([
    {
      savedAt: "2026-12-16",
      status: "Go / Bidding",
      fitScore: 9,
      source: "SAM.gov",
      solicitationNumber: "FA2518",
      title: 'Cyber, IT & "Cloud" Support',
      agency: "DoD",
      naics: "541512",
      setAside: "Small Business",
      estimatedAward: "$1,000,000",
      deadline: "2027-01-08",
      url: "https://sam.gov",
      notes: "",
    },
  ]);
  assert.ok(csv.includes('"Cyber, IT & ""Cloud"" Support"'));
});
