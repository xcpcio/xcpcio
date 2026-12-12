import { fetchBoardData, isBoardDataNotFound } from "@board/composables/useQueryBoardData";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DATA_HOST = "https://data.test/";
const DATA_ROOT = `${DATA_HOST}data/icpc/51st`;
const WARMUP = "/data/icpc/51st/shanghai-warmup";
const WARMUP_URL = `${DATA_ROOT}/shanghai-warmup`;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (url: string) => handler(url));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  window.RUNTIME_CONFIG = { dataHost: DATA_HOST };
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.RUNTIME_CONFIG;
});

describe("fetchBoardData", () => {
  it("fetches config, team and run from the contest directory by default", async () => {
    const fetchMock = stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({ contest_name: "warmup" });
      }
      if (url.endsWith("/team.json")) {
        return jsonResponse([{ id: "1" }]);
      }
      if (url.endsWith("/run.json")) {
        return jsonResponse([{ team_id: "1", problem_id: "A", status: "correct" }]);
      }
      return jsonResponse({}, 404);
    });

    await expect(fetchBoardData(WARMUP)).resolves.toMatchObject({
      contest: { contest_name: "warmup" },
      teams: [{ id: "1" }],
      submissions: [{ team_id: "1", problem_id: "A", status: "correct" }],
    });

    expect(fetchMock).toHaveBeenCalledWith(`${WARMUP_URL}/config.json`);
    expect(fetchMock).toHaveBeenCalledWith(`${WARMUP_URL}/team.json`);
    expect(fetchMock).toHaveBeenCalledWith(`${WARMUP_URL}/run.json`);
  });

  it("resolves a relative team reference against the contest directory", async () => {
    const fetchMock = stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({
          contest_name: "warmup",
          team: { url: "../shanghai/team.json" },
        });
      }
      if (url.endsWith("/run.json")) {
        return jsonResponse([]);
      }
      if (new URL(url).pathname === "/data/icpc/51st/shanghai/team.json") {
        return jsonResponse([{ id: "official" }]);
      }
      return jsonResponse({}, 404);
    });

    await expect(fetchBoardData(WARMUP)).resolves.toMatchObject({
      teams: [{ id: "official" }],
    });

    const requestedPaths = fetchMock.mock.calls.map(([url]) => new URL(url).pathname);
    expect(requestedPaths).toContain("/data/icpc/51st/shanghai/team.json");
    expect(requestedPaths).not.toContain("/data/icpc/51st/shanghai-warmup/team.json");
  });

  it("uses an absolute team reference as-is", async () => {
    const fetchMock = stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({
          contest_name: "warmup",
          team: { url: "https://teams.test/official.json" },
        });
      }
      if (url.endsWith("/run.json")) {
        return jsonResponse([]);
      }
      if (url === "https://teams.test/official.json") {
        return jsonResponse([{ id: "official" }]);
      }
      return jsonResponse({}, 404);
    });

    await expect(fetchBoardData(WARMUP)).resolves.toMatchObject({
      teams: [{ id: "official" }],
    });

    expect(fetchMock).toHaveBeenCalledWith("https://teams.test/official.json");
    expect(fetchMock).not.toHaveBeenCalledWith(`${WARMUP_URL}/team.json`);
  });

  it("uses inline teams without fetching team.json", async () => {
    const fetchMock = stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({
          contest_name: "warmup",
          team: [{ id: "inline" }],
        });
      }
      if (url.endsWith("/run.json")) {
        return jsonResponse([]);
      }
      return jsonResponse({}, 404);
    });

    await expect(fetchBoardData(WARMUP)).resolves.toMatchObject({
      teams: [{ id: "inline" }],
    });

    expect(fetchMock).not.toHaveBeenCalledWith(`${WARMUP_URL}/team.json`);
  });

  it("returns the combined payload without resolving team references for allInOne", async () => {
    const payload = {
      contest: { contest_name: "warmup" },
      teams: [{ id: "1" }],
      submissions: [],
    };
    const fetchMock = stubFetch((url) => {
      if (url === WARMUP_URL) {
        return jsonResponse(payload);
      }
      return jsonResponse({}, 404);
    });

    await expect(fetchBoardData(`${WARMUP}#allInOne=true`)).resolves.toEqual(payload);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(WARMUP_URL);
  });

  it("assigns organizations and seat map references", async () => {
    stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({
          contest_name: "warmup",
          organizations: { url: "../shanghai/organizations.json" },
          seat_map: { url: "../shanghai/seat_map.json" },
        });
      }
      if (url.endsWith("/team.json") || url.endsWith("/run.json")) {
        return jsonResponse([]);
      }
      if (url.endsWith("/shanghai/organizations.json")) {
        return jsonResponse([{ id: "org" }]);
      }
      if (url.endsWith("/shanghai/seat_map.json")) {
        return jsonResponse({ 1: "A-1" });
      }
      return jsonResponse({}, 404);
    });

    const data = await fetchBoardData(WARMUP);
    expect(data.contest.organizations).toEqual([{ id: "org" }]);
    expect(data.contest.seat_map).toEqual({ 1: "A-1" });
  });

  it("reports a missing config as a BoardDataError", async () => {
    stubFetch(() => jsonResponse({}, 404));

    let error: unknown;
    try {
      await fetchBoardData(WARMUP);
    } catch (e) {
      error = e;
    }

    expect(isBoardDataNotFound(error)).toBe(true);
  });

  it("does not report a missing referenced team file as a missing contest", async () => {
    stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({
          contest_name: "warmup",
          team: { url: "../shanghai/team.json" },
        });
      }
      if (url.endsWith("/run.json")) {
        return jsonResponse([]);
      }
      return jsonResponse({}, 404);
    });

    let error: unknown;
    try {
      await fetchBoardData(WARMUP);
    } catch (e) {
      error = e;
    }

    expect(error).toBeInstanceOf(Error);
    expect(isBoardDataNotFound(error)).toBe(false);
  });

  it("does not report a missing run file as a missing contest", async () => {
    stubFetch((url) => {
      if (url.endsWith("/config.json")) {
        return jsonResponse({ contest_name: "warmup" });
      }
      if (url.endsWith("/team.json")) {
        return jsonResponse([]);
      }
      return jsonResponse({}, 404);
    });

    let error: unknown;
    try {
      await fetchBoardData(WARMUP);
    } catch (e) {
      error = e;
    }

    expect(error).toBeInstanceOf(Error);
    expect(isBoardDataNotFound(error)).toBe(false);
  });
});
