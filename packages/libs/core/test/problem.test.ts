import { createProblem } from "@xcpcio/core";
import { describe, expect, it } from "vitest";

describe("problem", () => {
  it("parses test data count", () => {
    const problem = createProblem({
      id: "0",
      label: "A",
      test_data_count: 12,
    });

    expect(problem.testDataCount).toBe(12);
  });

  it("leaves test data count undefined when absent", () => {
    const problem = createProblem({
      id: "0",
      label: "A",
    });

    expect(problem.testDataCount).toBeUndefined();
  });
});
