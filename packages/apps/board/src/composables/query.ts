import { useRouteQueryWithoutParam } from "./useRouteQueryWithoutParam";

export function useQueryForSearch() {
  return useRouteQueryWithoutParam(
    "s",
    "",
    { transform: String },
  );
}

export function useQueryForDataSourceUrl() {
  return useRouteQueryWithoutParam(
    "data-source",
    "",
    { transform: String },
  );
}

export function useQueryForGroup() {
  return useRouteQueryWithoutParam(
    "group",
    "all",
    { transform: String },
  );
}

export function useQueryForReplayStartTime() {
  return useRouteQueryWithoutParam(
    "replay-start-time",
    "0",
    { transform: Number },
  );
}

export function useQueryForProgressRatio() {
  return useRouteQueryWithoutParam(
    "progress-ratio",
    -1,
    { transform: Number },
  );
}

export function useQueryForBattleOfGiants() {
  return useRouteQueryWithoutParam(
    "battle-of-giants",
    "",
    { transform: String },
  );
}

export function useQueryForComponent() {
  return useRouteQueryWithoutParam(
    "component",
    "board",
    { transform: String },
  );
}

export const STATISTICS_TABS = ["overview", "problems", "submissions", "languages", "teams"] as const;
export type StatisticsTab = (typeof STATISTICS_TABS)[number];

export function useQueryForStatisticsTab() {
  return useRouteQueryWithoutParam<string, StatisticsTab>(
    "tab",
    "overview",
    {
      transform: {
        get: value => (STATISTICS_TABS.includes(value as StatisticsTab) ? (value as StatisticsTab) : "overview"),
        set: value => value,
      },
    },
  );
}

export type PendingPageTab = "teams" | "seat-map";

export function useQueryForPendingPageTab() {
  return useRouteQueryWithoutParam<string, PendingPageTab>(
    "tab",
    "teams",
    {
      transform: {
        get: value => (value === "seat-map" ? "seat-map" : "teams"),
        set: value => value,
      },
    },
  );
}
