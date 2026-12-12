import type { Image, Text } from "./basic-types";
import type { Persons } from "./person";

export interface Team {
  id?: string;
  /** @deprecated Use `id` instead. */
  team_id?: string;

  name?: Text;
  /** @deprecated Use `name` instead. */
  team_name?: Text;

  description?: Text;

  organization?: string;
  organization_id?: string;

  group?: Array<string>;
  tag?: Array<string>;

  /** @deprecated Use `coaches` instead. */
  coach?: Text | Array<Text> | Persons;
  coaches?: Text | Array<Text> | Persons;
  members?: Text | Array<Text> | Persons;

  /** @deprecated Use `group` instead. */
  official?: boolean;
  /** @deprecated Use `group` instead. */
  unofficial?: boolean;
  /** @deprecated Use `group` instead. */
  girl?: boolean;

  badge?: Image;

  missing_photo?: boolean;
  photo?: Image;

  location?: string;
  icpc_id?: string;

  ip?: string;
}

export type Teams = Array<Team> | Record<string /* id */, Team>;
