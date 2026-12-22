import fs from "node:fs";
import { resolve } from "node:path";
import { createContest, createSubmissions, createTeams, ICPCEventFeedConverter, Rank } from "@xcpcio/core";

import { describe, expect, it } from "vitest";

interface Event {
  token: string;
  type: string;
  id: string | null;
  data: Record<string, any>;
}

function buildFeed() {
  const base = resolve(__dirname, "test-data/2023_ccpc_final");
  const contest = createContest(JSON.parse(fs.readFileSync(resolve(base, "config.json"), "utf8")));
  const teams = createTeams(JSON.parse(fs.readFileSync(resolve(base, "team.json"), "utf8")));
  const submissions = createSubmissions(JSON.parse(fs.readFileSync(resolve(base, "run.json"), "utf8")), contest);

  const rank = new Rank(contest, teams, submissions);
  rank.buildRank();

  // The converter should export the full contest even when the current board is filtered.
  rank.options.setGroup("official");
  rank.buildRank();

  const ndjson = new ICPCEventFeedConverter().convert(rank);
  const events: Event[] = ndjson.trim().split("\n").map(line => JSON.parse(line));

  return { events, ndjson };
}

describe("icpc event feed", () => {
  const { events, ndjson } = buildFeed();
  const eventsOfType = (type: string) => events.filter(event => event.type === type);

  it("emits one JSON event per line", () => {
    expect(ndjson.endsWith("\n")).toBe(true);
    expect(events.length).toBeGreaterThan(0);

    for (const event of events) {
      expect(event.token).toMatch(/^\d+$/);
      expect(typeof event.type).toBe("string");
      expect(event).toHaveProperty("id");
      expect(event).toHaveProperty("data");
    }
  });

  it("emits contest metadata for the 2023-06 spec", () => {
    const contestEvent = eventsOfType("contest")[0];

    expect(contestEvent.id).toBeNull();
    expect(contestEvent.data).toMatchObject({
      id: "contest",
      name: "第八届中国大学生程序设计竞赛总决赛（正式赛）",
      duration: "5:00:00.000",
      scoreboard_freeze_duration: "1:00:00.000",
      scoreboard_type: "pass-fail",
      penalty_time: 20,
    });
    expect(contestEvent.data.start_time).toMatch(/Z$/);
  });

  it("exports all teams even when the rank is filtered", () => {
    expect(eventsOfType("teams")).toHaveLength(132);
    expect(eventsOfType("problems")).toHaveLength(13);
    expect(eventsOfType("submissions")).toHaveLength(1900);
    expect(eventsOfType("judgements")).toHaveLength(1900);
    expect(eventsOfType("runs")).toHaveLength(1900);
  });

  it("maps submission statuses to judgment types", () => {
    const judgementTypes = new Set(eventsOfType("judgement-types").map(event => event.id));
    const judgementTypeCounts = new Map<string, number>();

    for (const event of eventsOfType("judgements")) {
      const judgementTypeId = event.data.judgement_type_id;
      expect(judgementTypeId).not.toBeNull();
      expect(judgementTypes.has(judgementTypeId)).toBe(true);
      judgementTypeCounts.set(judgementTypeId, (judgementTypeCounts.get(judgementTypeId) ?? 0) + 1);
    }

    expect(judgementTypeCounts.get("AC")).toBe(579);
    expect(judgementTypeCounts.get("RE")).toBe(1321);
  });

  it("keeps all event references valid", () => {
    const idsByType = new Map<string, Set<string>>();
    for (const event of events) {
      if (event.id !== null) {
        const ids = idsByType.get(event.type) ?? new Set<string>();
        ids.add(event.id);
        idsByType.set(event.type, ids);
      }
    }

    for (const event of eventsOfType("submissions")) {
      expect(idsByType.get("teams")?.has(event.data.team_id)).toBe(true);
      expect(idsByType.get("problems")?.has(event.data.problem_id)).toBe(true);
      expect(idsByType.get("languages")?.has(event.data.language_id)).toBe(true);
    }

    for (const event of eventsOfType("judgements")) {
      expect(idsByType.get("submissions")?.has(event.data.submission_id)).toBe(true);
      if (event.data.judgement_type_id !== null) {
        expect(idsByType.get("judgement-types")?.has(event.data.judgement_type_id)).toBe(true);
      }
    }

    for (const event of eventsOfType("runs")) {
      expect(idsByType.get("judgements")?.has(event.data.judgement_id)).toBe(true);
      expect(idsByType.get("judgement-types")?.has(event.data.judgement_type_id)).toBe(true);
    }

    for (const event of eventsOfType("teams")) {
      for (const groupId of event.data.group_ids ?? []) {
        expect(idsByType.get("groups")?.has(groupId)).toBe(true);
      }
      if (event.data.organization_id) {
        expect(idsByType.get("organizations")?.has(event.data.organization_id)).toBe(true);
      }
    }
  });

  it("keeps pending submissions as unfinished judgements", () => {
    const contest = createContest({
      contest_name: "Test Contest",
      start_time: 0,
      end_time: 3600,
      penalty: 1200,
      problems: [{ id: "0", label: "A" }],
      group: {
        official: "Official",
      },
    });
    const teams = createTeams([
      {
        id: "t1",
        name: "Team 1",
        group: ["official"],
      },
    ]);
    const submissions = createSubmissions([
      {
        team_id: "t1",
        problem_id: "0",
        timestamp: 60,
        status: "PENDING",
        language: "C++",
      },
    ], contest);

    const rank = new Rank(contest, teams, submissions);
    rank.buildRank();

    const pendingEvents: Event[] = new ICPCEventFeedConverter()
      .convert(rank)
      .trim()
      .split("\n")
      .map(line => JSON.parse(line));

    const judgement = pendingEvents.find(event => event.type === "judgements");

    expect(judgement?.data.judgement_type_id).toBeNull();
    expect(judgement?.data.end_time).toBeNull();
    expect(pendingEvents.some(event => event.type === "runs")).toBe(false);
  });

  it("emits awards and a final state", () => {
    const awards = eventsOfType("awards");
    expect(awards.map(event => event.data.citation)).toEqual([
      "Gold Medal",
      "Silver Medal",
      "Bronze Medal",
      "Honorable Mention",
    ]);
    expect(awards[0].data.team_ids).toHaveLength(4);

    const state = eventsOfType("state")[0];
    expect(state.id).toBeNull();
    expect(state.data).toMatchObject({
      started: "2023-05-14T01:10:00.000Z",
      ended: "2023-05-14T06:10:00.000Z",
      frozen: "2023-05-14T05:10:00.000Z",
      thawed: "2023-05-14T06:10:00.001Z",
      finalized: "2023-05-14T06:10:00.001Z",
      end_of_updates: "2023-05-14T06:10:00.002Z",
    });

    expect(Date.parse(state.data.started)).toBeLessThan(Date.parse(state.data.frozen));
    expect(Date.parse(state.data.frozen)).toBeLessThan(Date.parse(state.data.ended));
    expect(Date.parse(state.data.ended)).toBeLessThan(Date.parse(state.data.thawed));
    expect(Date.parse(state.data.ended)).toBeLessThan(Date.parse(state.data.finalized));
    expect(Date.parse(state.data.thawed)).toBeLessThan(Date.parse(state.data.end_of_updates));
    expect(Date.parse(state.data.finalized)).toBeLessThan(Date.parse(state.data.end_of_updates));
  });
});
