import type { Image, Text } from "./basic-types";
import type { ContestLink } from "./contest";

export interface ContestIndexConfig {
  contest_name: Text;
  start_time: number;
  end_time: number;
  frozen_time: number;
  logo: Image;
  link?: ContestLink;
}

export interface ContestIndex {
  config: ContestIndexConfig;
  board_link: string;
}
