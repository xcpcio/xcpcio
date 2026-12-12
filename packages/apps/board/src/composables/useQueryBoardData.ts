import type { Contest, Submissions, Teams } from "@xcpcio/types";
import { useQuery } from "@tanstack/vue-query";
import { getRuntimeConfig } from "./runtimeConfig";

export interface BoardData {
  contest: Contest;
  teams: Teams;
  submissions: Submissions;
}

export class BoardDataError extends Error {
  readonly status: number;

  constructor(status: number, statusText: string) {
    super(`fetch data failed. [status=${status}] [statusText=${statusText}]`);
    this.name = "BoardDataError";
    this.status = status;
  }
}

export function isBoardDataNotFound(error: unknown): boolean {
  return error instanceof BoardDataError && error.status === 404;
}

function isDataItem(obj: unknown): obj is { url: string } {
  return obj !== null && typeof obj === "object" && "url" in obj && typeof (obj as { url: unknown }).url === "string";
}

function resolveDataUrl(url: string, baseUrl: string): string {
  return url.startsWith("http") ? url : `${baseUrl}/${url}`;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    // Deliberately not a BoardDataError: only a missing config.json means the contest does not exist.
    throw new Error(`fetch data failed. [url=${url}] [status=${res.status}] [statusText=${res.statusText}]`);
  }

  return await res.json() as T;
}

async function fetchTeams(contest: Contest, baseUrl: string): Promise<Teams> {
  if (contest.team && !isDataItem(contest.team)) {
    return contest.team;
  }

  const fetchUrl = contest.team ? resolveDataUrl(contest.team.url, baseUrl) : `${baseUrl}/team.json`;
  return await fetchJson<Teams>(fetchUrl);
}

async function fetchAndAssignOrganizations(contest: Contest, baseUrl: string): Promise<void> {
  if (!contest?.organizations || !isDataItem(contest.organizations)) {
    return;
  }

  const fetchUrl = resolveDataUrl(contest.organizations.url, baseUrl);
  const orgRes = await fetch(fetchUrl);
  if (orgRes.ok) {
    contest.organizations = await orgRes.json();
  }
}

async function fetchAndAssignSeatMap(contest: Contest, baseUrl: string): Promise<void> {
  if (!contest?.seat_map || !isDataItem(contest.seat_map)) {
    return;
  }

  const fetchUrl = resolveDataUrl(contest.seat_map.url, baseUrl);
  const seatMapRes = await fetch(fetchUrl);
  if (seatMapRes.ok) {
    contest.seat_map = await seatMapRes.json();
  }
}

export async function fetchBoardData(target: string): Promise<BoardData> {
  const endpoint = target.startsWith("/") ? target.slice(1) : target;
  let prefix = `${getRuntimeConfig().dataHost ?? ""}${endpoint}`;
  const options = {
    allInOne: false,
  };
  if (prefix.includes("#")) {
    const params = new URLSearchParams(prefix.split("#")[1]);
    options.allInOne = params.get("allInOne") === "true";
    prefix = prefix.split("#")[0];
  }

  if (target.startsWith("http")) {
    prefix = target;
  }

  if (prefix.endsWith("/")) {
    prefix = prefix.slice(0, -1);
  }

  const configRes = await fetch(options.allInOne ? prefix : `${prefix}/config.json`);

  const { status, statusText } = configRes;
  if (status >= 400 || status < 200) {
    throw new BoardDataError(status, statusText);
  }

  const configJson = await configRes.json();
  if (options.allInOne) {
    return configJson;
  }

  // The team source is defined in config.json, so it can only be resolved after the config is read.
  const [teams, submissions] = await Promise.all([
    fetchTeams(configJson, prefix),
    fetchJson<Submissions>(`${prefix}/run.json`),
  ]);

  const contest = configJson;
  await fetchAndAssignOrganizations(contest, prefix);
  await fetchAndAssignSeatMap(contest, prefix);

  return {
    contest,
    teams,
    submissions,
  };
}

export function useQueryBoardData(target: string, queryOnce = false) {
  const maxRetry = 3;
  const staleTime = 30_000;
  let refetchInterval: number | false = getRuntimeConfig().refetchInterval ?? 15_000;

  if (queryOnce) {
    refetchInterval = false;
  }

  return useQuery({
    queryKey: [target],
    queryFn: () => fetchBoardData(target),
    retry: (failureCount, error) => {
      if (error instanceof BoardDataError && error.status < 500) {
        return false;
      }

      return failureCount < maxRetry;
    },
    staleTime,
    refetchInterval,
  });
}
