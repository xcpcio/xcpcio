import type { Rank } from "../rank";
import type { Submission } from "../submission";

import { SubmissionStatus } from "@xcpcio/types";
import _ from "lodash";

import { MedalType } from "../award";
import { isPending } from "../submission-status";
import { Team } from "../team";
import dayjs from "../utils/dayjs";

interface Event {
  token: string;
  type: string;
  id: string | null;
  data: Record<string, unknown>;
}

interface JudgementTypeDefinition {
  id: string;
  name: string;
  penalty: boolean;
  solved: boolean;
}

const JUDGEMENT_TYPES: JudgementTypeDefinition[] = [
  { id: "AC", name: "Accepted", penalty: false, solved: true },
  { id: "WA", name: "Wrong Answer", penalty: true, solved: false },
  { id: "TLE", name: "Time Limit Exceeded", penalty: true, solved: false },
  { id: "MLE", name: "Memory Limit Exceeded", penalty: true, solved: false },
  { id: "OLE", name: "Output Limit Exceeded", penalty: true, solved: false },
  { id: "RTE", name: "Runtime Error", penalty: true, solved: false },
  { id: "CE", name: "Compilation Error", penalty: false, solved: false },
  { id: "PE", name: "Presentation Error", penalty: false, solved: false },
  { id: "NO", name: "No Output", penalty: true, solved: false },
  { id: "ILE", name: "Idleness Limit Exceeded", penalty: true, solved: false },
  { id: "RE", name: "Rejected", penalty: true, solved: false },
  { id: "JE", name: "Judgement Failed", penalty: false, solved: false },
  { id: "SE", name: "System Error", penalty: false, solved: false },
  { id: "IF", name: "Internal Failure", penalty: false, solved: false },
  { id: "SV", name: "Security Violation", penalty: false, solved: false },
  { id: "CTL", name: "Cancelled", penalty: false, solved: false },
];

const LANGUAGE_ALIASES: Record<string, string> = {
  "c": "c",
  "c++": "cpp",
  "cpp": "cpp",
  "g++": "cpp",
  "gcc": "c",
  "go": "go",
  "java": "java",
  "javascript": "javascript",
  "js": "javascript",
  "kotlin": "kotlin",
  "pypy": "python3",
  "pypy3": "python3",
  "python": "python3",
  "python3": "python3",
  "rust": "rust",
  "typescript": "typescript",
  "ts": "typescript",
};

const LANGUAGE_EXTENSIONS: Record<string, string[]> = {
  c: ["c"],
  cpp: ["cpp", "cc", "cxx", "c++"],
  go: ["go"],
  java: ["java"],
  javascript: ["js"],
  kotlin: ["kt"],
  python3: ["py"],
  rust: ["rs"],
  typescript: ["ts"],
};

function formatReltime(seconds: number): string {
  const sign = seconds < 0 ? "-" : "";
  const totalMilliseconds = Math.round(Math.abs(seconds) * 1000);
  const milliseconds = totalMilliseconds % 1000;
  const totalSeconds = Math.floor(totalMilliseconds / 1000);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600);

  return `${sign}${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`;
}

function formatAbstime(timestamp: number): string {
  return dayjs(timestamp).toISOString();
}

function sanitizeIdentifier(value: string | undefined, fallback: string): string {
  let identifier = String(value ?? "").trim().replace(/[^\w.-]/g, "-");
  identifier = identifier.replace(/^\W+/, "").replace(/[^\w-]+$/, "");

  if (!identifier) {
    identifier = fallback;
  }

  identifier = identifier.slice(0, 36);

  if (!/^\w/.test(identifier)) {
    identifier = `x${identifier}`.slice(0, 36);
  }

  if (!/[\w-]$/.test(identifier)) {
    identifier = `${identifier}x`.slice(0, 36);
  }

  return identifier;
}

function createIdentifierFactory() {
  const used = new Set<string>();

  return (value: string | undefined, fallback: string): string => {
    const base = sanitizeIdentifier(value, fallback);
    let candidate = base;
    let suffix = 1;

    while (used.has(candidate)) {
      suffix += 1;
      const suffixText = `-${suffix}`;
      candidate = `${base.slice(0, 36 - suffixText.length)}${suffixText}`;
    }

    used.add(candidate);
    return candidate;
  };
}

function getOrCreateId(
  ids: Map<string, string>,
  value: string,
  fallback: string,
  factory: (value: string | undefined, fallback: string) => string,
): string {
  const existing = ids.get(value);
  if (existing) {
    return existing;
  }

  const id = factory(value, fallback);
  ids.set(value, id);
  return id;
}

function getSubmissionTimestampInSeconds(submission: Submission): number {
  if (submission.timestampUnit === "nanosecond") {
    return submission.timestamp / 1_000_000_000;
  }

  if (submission.timestampUnit === "microsecond") {
    return submission.timestamp / 1_000_000;
  }

  if (submission.timestampUnit === "millisecond") {
    return submission.timestamp / 1_000;
  }

  return submission.timestamp;
}

function isPendingSubmission(status: SubmissionStatus): boolean {
  return isPending(status)
    || status === SubmissionStatus.PREPARING
    || status === SubmissionStatus.RUNNING;
}

function getJudgementTypeId(status: SubmissionStatus): string | null {
  if (isPendingSubmission(status)) {
    return null;
  }

  switch (status) {
    case SubmissionStatus.ACCEPTED:
    case SubmissionStatus.CORRECT:
      return "AC";
    case SubmissionStatus.WRONG_ANSWER:
    case SubmissionStatus.PARTIALLY_CORRECT:
    case SubmissionStatus.HACKED:
      return "WA";
    case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      return "TLE";
    case SubmissionStatus.MEMORY_LIMIT_EXCEEDED:
      return "MLE";
    case SubmissionStatus.OUTPUT_LIMIT_EXCEEDED:
      return "OLE";
    case SubmissionStatus.RUNTIME_ERROR:
      return "RTE";
    case SubmissionStatus.COMPILATION_ERROR:
    case SubmissionStatus.CONFIGURATION_ERROR:
      return "CE";
    case SubmissionStatus.PRESENTATION_ERROR:
      return "PE";
    case SubmissionStatus.NO_OUTPUT:
      return "NO";
    case SubmissionStatus.IDLENESS_LIMIT_EXCEEDED:
      return "ILE";
    case SubmissionStatus.JUDGEMENT_FAILED:
    case SubmissionStatus.DENIAL_OF_JUDGEMENT:
      return "JE";
    case SubmissionStatus.SYSTEM_ERROR:
      return "SE";
    case SubmissionStatus.FILE_ERROR:
      return "IF";
    case SubmissionStatus.SECURITY_VIOLATED:
      return "SV";
    case SubmissionStatus.CANCELED:
    case SubmissionStatus.SKIPPED:
      return "CTL";
    default:
      return "RE";
  }
}

function getLanguageAlias(name: string): string {
  const normalized = name.trim().toLowerCase();
  return sanitizeIdentifier(LANGUAGE_ALIASES[normalized] ?? normalized, "unknown");
}

function getMedalCitation(medalType: MedalType): string {
  switch (medalType) {
    case MedalType.GOLD:
      return "Gold Medal";
    case MedalType.SILVER:
      return "Silver Medal";
    case MedalType.BRONZE:
      return "Bronze Medal";
    case MedalType.HONORABLE:
      return "Honorable Mention";
    default:
      return "Award";
  }
}

function getProblemTimeLimit(timeLimit: string | undefined): number {
  const value = Number.parseFloat(timeLimit ?? "");
  if (!Number.isFinite(value) || value <= 0) {
    return 1;
  }

  return Math.round(value * 1000) / 1000;
}

function getProblemRGB(backgroundColor: string | undefined): string | undefined {
  if (backgroundColor && /^#[0-9A-F]{3}(?:[0-9A-F]{3})?$/i.test(backgroundColor)) {
    return backgroundColor;
  }

  return undefined;
}

export class ICPCEventFeedConverter {
  public convert(oriRank: Rank): string {
    const rank = _.cloneDeep(oriRank);

    rank.options.disableFilterTeamsByGroup();
    rank.options.disableFilterSubmissionByTimestamp();
    rank.buildRank();

    const contest = rank.contest;
    const contestId = sanitizeIdentifier(contest.id, "contest");
    const contestName = contest.name.getOrDefault() || "Contest";
    const startTime = contest.startTime.valueOf();
    const endTime = contest.endTime.valueOf();
    const durationSeconds = (endTime - startTime) / 1000;
    const freezeSeconds = contest.freezeDurationTimestamp;

    const events: Event[] = [];
    let token = 0;

    const emit = (type: string, id: string | null, data: Record<string, unknown>) => {
      token += 1;
      events.push({
        token: String(token),
        type,
        id,
        data,
      });
    };

    emit("contest", null, {
      id: contestId,
      name: contestName,
      formal_name: contestName,
      start_time: formatAbstime(startTime),
      duration: formatReltime(durationSeconds),
      scoreboard_freeze_duration: freezeSeconds > 0 ? formatReltime(freezeSeconds) : null,
      scoreboard_type: "pass-fail",
      penalty_time: Math.max(0, Math.round(contest.penalty / 60)),
    });

    for (const judgementType of JUDGEMENT_TYPES) {
      emit("judgement-types", judgementType.id, {
        ...judgementType,
      });
    }

    const languageFactory = createIdentifierFactory();
    const languageIdByAlias = new Map<string, string>();
    const languageAliasById = new Map<string, string>();
    const languageNameById = new Map<string, string>();

    const getLanguageId = (name: string | undefined): string => {
      const displayName = name?.trim() || "Unknown";
      const alias = getLanguageAlias(displayName);
      const existing = languageIdByAlias.get(alias);

      if (existing) {
        return existing;
      }

      const id = languageFactory(alias, "unknown");
      languageIdByAlias.set(alias, id);
      languageAliasById.set(id, alias);
      languageNameById.set(id, displayName);
      return id;
    };

    for (const submission of rank.submissions) {
      getLanguageId(submission.language);
    }

    for (const [id, name] of [...languageNameById.entries()].sort(([lhs], [rhs]) => lhs.localeCompare(rhs))) {
      const alias = languageAliasById.get(id) ?? "unknown";

      emit("languages", id, {
        id,
        name,
        entry_point_required: false,
        extensions: LANGUAGE_EXTENSIONS[alias] ?? [],
        compiler: {
          command: "unknown",
        },
        runner: {
          command: "unknown",
        },
      });
    }

    const groupFactory = createIdentifierFactory();
    const groupIdMap = new Map<string, string>();
    const groupNames = new Map<string, string>();

    for (const [key, group] of contest.group) {
      if (key !== "all") {
        groupNames.set(key, group.name.getOrDefault() || key);
      }
    }

    for (const team of rank.teamsMap.values()) {
      for (const group of team.group) {
        if (!groupNames.has(group)) {
          groupNames.set(group, group);
        }
      }
    }

    for (const group of [...groupNames.keys()].sort()) {
      const id = getOrCreateId(groupIdMap, group, "group", groupFactory);
      emit("groups", id, {
        id,
        name: groupNames.get(group) ?? group,
      });
    }

    const organizationFactory = createIdentifierFactory();
    const organizationIdMap = new Map<string, string>();

    for (const organization of rank.organizations) {
      const id = getOrCreateId(organizationIdMap, organization.id, "organization", organizationFactory);

      emit("organizations", id, {
        id,
        icpc_id: organization.icpcID || undefined,
        name: organization.name.getOrDefault() || id,
        formal_name: organization.name.getOrDefault() || id,
      });
    }

    const problemFactory = createIdentifierFactory();
    const problemIdMap = new Map<string, string>();

    for (const [index, problem] of contest.problems.entries()) {
      const id = getOrCreateId(problemIdMap, problem.id, `problem-${index + 1}`, problemFactory);

      emit("problems", id, {
        id,
        label: problem.label || String(index + 1),
        name: problem.name?.getOrDefault() || problem.label || id,
        ordinal: index,
        rgb: getProblemRGB(problem.balloonColor.background_color as string),
        time_limit: getProblemTimeLimit(problem.timeLimit),
        test_data_count: 1,
      });
    }

    const teamFactory = createIdentifierFactory();
    const teamIdMap = new Map<string, string>();

    for (const [index, team] of [...rank.teamsMap.values()].sort((lhs, rhs) => lhs.id.localeCompare(rhs.id)).entries()) {
      const id = getOrCreateId(teamIdMap, team.id, `team-${index + 1}`, teamFactory);
      const name = team.name.getOrDefault() || id;
      const organizationKey = team.organizationId ?? team.organization?.id;
      const organizationId = organizationKey ? organizationIdMap.get(organizationKey) : undefined;
      const groupIds = team.group.map(group => groupIdMap.get(group)).filter((group): group is string => Boolean(group));

      emit("teams", id, {
        id,
        icpc_id: team.icpcID || undefined,
        name,
        label: team.location || team.id || id,
        display_name: name,
        organization_id: organizationId,
        group_ids: groupIds.length > 0 ? groupIds : undefined,
      });
    }

    const submissionFactory = createIdentifierFactory();
    const judgementFactory = createIdentifierFactory();
    const runFactory = createIdentifierFactory();
    const awardFactory = createIdentifierFactory();

    for (const [index, submission] of rank.submissions.entries()) {
      const teamId = teamIdMap.get(submission.teamId);
      const problemId = problemIdMap.get(submission.problemId);

      if (!teamId || !problemId) {
        continue;
      }

      const submissionId = submissionFactory(submission.id, `submission-${index + 1}`);
      const languageId = getLanguageId(submission.language);
      const timestampSeconds = getSubmissionTimestampInSeconds(submission);
      const time = formatAbstime(startTime + timestampSeconds * 1000);
      const contestTime = formatReltime(timestampSeconds);
      const judgementTypeId = getJudgementTypeId(submission.status);

      emit("submissions", submissionId, {
        id: submissionId,
        language_id: languageId,
        problem_id: problemId,
        team_id: teamId,
        time,
        contest_time: contestTime,
        files: [
          {
            href: `contests/${contestId}/submissions/${submissionId}/files`,
            filename: "submission.zip",
            mime: "application/zip",
          },
        ],
      });

      const judgementId = judgementFactory(`judgement-${submissionId}`, `judgement-${index + 1}`);

      emit("judgements", judgementId, {
        id: judgementId,
        submission_id: submissionId,
        judgement_type_id: judgementTypeId,
        start_time: time,
        start_contest_time: contestTime,
        end_time: judgementTypeId ? time : null,
        end_contest_time: judgementTypeId ? contestTime : null,
      });

      if (judgementTypeId) {
        const runId = runFactory(`run-${submissionId}`, `run-${index + 1}`);

        emit("runs", runId, {
          id: runId,
          judgement_id: judgementId,
          ordinal: 1,
          judgement_type_id: judgementTypeId,
          time,
          contest_time: contestTime,
          run_time: 0,
        });
      }
    }

    if (contest.awards) {
      for (const [group, awards] of contest.awards) {
        const groupTeams = [...rank.teamsMap.values()]
          .filter(team => team.group.includes(group))
          .sort(Team.compare);

        let previousTeam: Team | undefined;
        let currentRank = 0;

        const rankedTeams = groupTeams.map((team, index) => {
          if (!previousTeam || !team.isEqualRank(previousTeam)) {
            currentRank = index + 1;
          }

          previousTeam = team;
          return { team, rank: currentRank };
        });

        for (const award of awards) {
          const teamIds = rankedTeams
            .filter(({ team, rank }) => team.solvedProblemNum > 0 && rank >= award.minRank && rank <= award.maxRank)
            .map(({ team }) => teamIdMap.get(team.id))
            .filter((teamId): teamId is string => Boolean(teamId));

          if (teamIds.length === 0) {
            continue;
          }

          const awardId = awardFactory(`${group}-${award.medalType.toLowerCase()}`, "award");

          emit("awards", awardId, {
            id: awardId,
            citation: getMedalCitation(award.medalType),
            team_ids: teamIds,
          });
        }
      }
    }

    // Board data does not carry thaw/finalization timestamps. Emit a synthetic
    // final snapshot while preserving the spec's strict ordering:
    // started < frozen < ended < thawed/finalized < end_of_updates.
    const thawedTime = endTime + 1;
    const finalizedTime = endTime + 1;
    const endOfUpdatesTime = endTime + 2;

    emit("state", null, {
      started: formatAbstime(startTime),
      ended: formatAbstime(endTime),
      frozen: freezeSeconds > 0 ? formatAbstime(contest.freezeTime.valueOf()) : null,
      thawed: freezeSeconds > 0 ? formatAbstime(thawedTime) : null,
      finalized: formatAbstime(finalizedTime),
      end_of_updates: formatAbstime(endOfUpdatesTime),
    });

    return `${events.map(event => JSON.stringify(event)).join("\n")}\n`;
  }
}
