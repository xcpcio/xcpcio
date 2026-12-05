import fs from "node:fs";
import { resolve } from "node:path";
import { createSubmissions } from "@xcpcio/core";

import { describe, expect, it } from "vitest";

describe("submission", () => {
  it("parses submission runs", () => {
    const [submission] = createSubmissions([
      {
        id: "1",
        team_id: "team-1",
        problem_id: "0",
        timestamp: 60,
        status: "wrong_answer",
        runs: [
          { ordinal: 2, status: "AC", run_time: 0.2 },
          { ordinal: 1, status: "WA", run_time: 0.1 },
        ],
      },
    ]);

    expect(submission.runs?.map(run => ({
      ordinal: run.ordinal,
      status: run.status,
      runTime: run.runTime,
      isAccepted: run.isAccepted(),
    }))).toEqual([
      { ordinal: 1, status: "WRONG_ANSWER", runTime: 0.1, isAccepted: false },
      { ordinal: 2, status: "ACCEPTED", runTime: 0.2, isAccepted: true },
    ]);
    expect(submission.runs?.map(run => run.current)).toEqual([undefined, undefined]);
  });

  it("keeps runs from multiple judgements of the same submission apart", () => {
    const [submission] = createSubmissions([
      {
        id: "1",
        team_id: "team-1",
        problem_id: "0",
        timestamp: 60,
        status: "accepted",
        runs: [
          { judgement_id: "10", current: false, ordinal: 1, status: "WA", run_time: 0.1 },
          { judgement_id: "10", current: false, ordinal: 2, status: "AC", run_time: 0.2 },
          { judgement_id: "12", current: true, ordinal: 1, status: "AC", run_time: 0.3 },
          { judgement_id: "12", current: true, ordinal: 2, status: null, run_time: 0.4 },
        ],
      },
    ]);

    expect(submission.runs?.map(run => ({
      judgementId: run.judgementId,
      current: run.current,
      ordinal: run.ordinal,
      status: run.status,
    }))).toEqual([
      { judgementId: "10", current: false, ordinal: 1, status: "WRONG_ANSWER" },
      { judgementId: "12", current: true, ordinal: 1, status: "ACCEPTED" },
      { judgementId: "10", current: false, ordinal: 2, status: "ACCEPTED" },
      { judgementId: "12", current: true, ordinal: 2, status: "UNKNOWN" },
    ]);
  });

  it("leaves runs undefined when absent", () => {
    const [submission] = createSubmissions([
      {
        id: "1",
        team_id: "team-1",
        problem_id: "0",
        timestamp: 60,
        status: "correct",
      },
    ]);

    expect(submission.runs).toBeUndefined();
  });

  it("2023_ccpc_final", () => {
    const data = fs.readFileSync(resolve(__dirname, "test-data/2023_ccpc_final/run.json"));
    const submissionsJSON = JSON.parse(data.toString());
    const submissions = createSubmissions(submissionsJSON);

    expect(submissions[0]).toMatchInlineSnapshot(`
      Submission {
        "id": "0",
        "isFirstSolved": false,
        "isIgnore": false,
        "isSolved": false,
        "problemId": "4",
        "status": "ACCEPTED",
        "teamId": "3000202305140002",
        "timestamp": 240,
        "timestampUnit": "second",
      }
    `);
    expect(submissions[1]).toMatchInlineSnapshot(`
      Submission {
        "id": "1",
        "isFirstSolved": false,
        "isIgnore": false,
        "isSolved": false,
        "problemId": "4",
        "status": "ACCEPTED",
        "teamId": "3000202305140003",
        "timestamp": 300,
        "timestampUnit": "second",
      }
    `);
    expect(submissions[submissions.length - 1]).toMatchInlineSnapshot(`
      Submission {
        "id": "1899",
        "isFirstSolved": false,
        "isIgnore": false,
        "isSolved": false,
        "problemId": "0",
        "status": "REJECTED",
        "teamId": "3000202305140116",
        "timestamp": 17940,
        "timestampUnit": "second",
      }
    `);
    expect(submissions.length).toMatchInlineSnapshot("1900");
    expect(JSON.stringify(submissions)).toMatchSnapshot();
  });
});
