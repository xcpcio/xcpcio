import type { SubmissionStatus } from "./submission-status";

export interface SubmissionReaction {
  url: string;
}

export interface SubmissionRun {
  judgement_id?: string;
  ordinal: number;
  status?: SubmissionStatus | string | null;
  run_time?: number;
  // Judgement-level flag: whether the judgement this run belongs to is the current
  // one (DOMjudge `valid`). All runs of the same judgement share the same value.
  current?: boolean;
}

export interface Submission {
  id?: string;
  /** @deprecated Use `id` instead. */
  submission_id?: string;

  team_id: string;
  problem_id: number | string;
  timestamp: number; // unit: seconds
  status: SubmissionStatus | string;

  time?: number;
  language?: string;

  runs?: SubmissionRun[];

  is_ignore?: boolean;

  reaction?: SubmissionReaction;
  missing_reaction?: boolean;
}

export type Submissions = Array<Submission> | Record<string /* id */, Submission>;
