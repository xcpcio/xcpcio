import type { BalloonColor, Text } from "./basic-types";

export interface Problem {
  id: string;
  label: string;

  name?: Text;

  time_limit?: string;
  memory_limit?: string;

  test_data_count?: number;

  balloon_color?: BalloonColor;
}

export type Problems = Array<Problem>;
