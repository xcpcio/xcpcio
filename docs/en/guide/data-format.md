# Data Format

A contest board is normally served from a directory of JSON files. The board fetches `config.json` first, then resolves the remaining files from the contest directory:

| File                 | Required            | Content                                                                          |
| -------------------- | ------------------- | -------------------------------------------------------------------------------- |
| `config.json`        | Yes                 | Contest configuration                                                            |
| `team.json`          | Default team source | Teams; used when `config.json` does not embed `team` or point it at another file |
| `run.json`           | Yes                 | Submissions                                                                      |
| `organizations.json` | No                  | Organizations; read when referenced by `config.json`                             |
| `seat_map.json`      | No                  | Seat map; read when referenced by `config.json`                                  |

In `config.json`, `team`, `organizations` and `seat_map` accept inline data or a `{ "url": "..." }` reference:

```json
{
  "team": { "url": "team.json" },
  "organizations": { "url": "organizations.json" },
  "seat_map": { "url": "seat_map.json" }
}
```

Relative URLs are resolved against the contest directory; absolute `http(s)` URLs are used as-is. Warm-up contests can reuse the official contest's files by pointing at a sibling directory, for example `"team": { "url": "../shanghai/team.json" }`.

## config.json

The [configuration generation script](https://github.com/XCPCIO/XCPCIO-Board-Spider/blob/main/generate-config/gen-config.py) is a practical example of generating this file.

```json
{
  "contest_name": "2026 ICPC Asia Shanghai Regional Contest",
  "start_time": "2026-11-21T09:00:00+08:00",
  "end_time": "2026-11-21T14:00:00+08:00",
  "penalty": 1200,
  "problems": [
    { "id": "A", "label": "A", "balloon_color": { "background_color": "#BD0E0E" } },
    { "id": "B", "label": "B", "balloon_color": { "background_color": "#951FD9" } },
    { "id": "C", "label": "C", "balloon_color": { "background_color": "#30C83C" } },
    { "id": "D", "label": "D", "balloon_color": { "background_color": "#EFD909" } }
  ],
  "group": {
    "official": "正式队伍",
    "unofficial": "打星队伍",
    "girl": "女队"
  },
  "status_time_display": {
    "correct": true,
    "incorrect": true,
    "pending": true
  },
  "medal": {
    "official": { "gold": 4, "silver": 4, "bronze": 4 }
  },
  "logo": { "preset": "ICPC" },
  "options": {
    "enable_organization": true
  }
}
```

### Fields

| Field                     | Type                       | Description                                                                                                                                                    |
| ------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contest_name`            | Text                       | Required. Contest name, shown as the board title.                                                                                                              |
| `description`             | Text                       | Optional. Contest description.                                                                                                                                 |
| `og_image`                | Image                      | Optional. Open Graph image for metadata consumers.                                                                                                             |
| `start_time` / `end_time` | number or ISO 8601 string  | Required. Ten-digit Unix timestamps in seconds, or ISO 8601 strings such as `2026-11-21T09:00:00+08:00`. Other numeric values are interpreted as milliseconds. |
| `penalty`                 | number                     | Required. Penalty added for each rejected submission, in seconds (`1200` = 20 minutes).                                                                        |
| `freeze_time`             | number or ISO 8601 string  | Optional. Absolute time when the scoreboard freezes.                                                                                                           |
| `frozen_time`             | number                     | Optional. Freeze duration in seconds, counted back from `end_time`. `freeze_time` wins if both are set.                                                        |
| `problems`                | Problem array              | Required. Array of problem objects. See [Problems](#problems).                                                                                                 |
| `status_time_display`     | object                     | Optional. `{ "correct", "incorrect", "pending" }` booleans, all default to `true`. See [Status time display](#status-time-display).                            |
| `group`                   | object                     | Optional. Group key → display name for the group filter. See [Groups](#groups).                                                                                |
| `medal`                   | string or object           | Optional. `"ccpc"` or a custom medal table. See [Medals](#medals).                                                                                             |
| `logo`                    | Image                      | Optional. Contest logo.                                                                                                                                        |
| `banner`                  | Image                      | Optional. Banner shown above the standings.                                                                                                                    |
| `banner_mode`             | `"ALL"` or `"ONLY_BANNER"` | Optional, default `"ALL"`. `"ONLY_BANNER"` hides the visible contest title and keeps it for screen readers.                                                    |
| `social_media`            | object                     | Optional. `{ "bilibili": "https://...", "youtube": "https://..." }` links shown in the board toolbar.                                                          |
| `board_link`              | string                     | Optional. Public board URL used by the contest index.                                                                                                          |
| `version`                 | string                     | Optional. Data version metadata.                                                                                                                               |
| `options`                 | object                     | Optional. See [options](#options).                                                                                                                             |

### Problems

`problems` is an array of problem objects:

```json
{
  "problems": [
    {
      "id": "A",
      "label": "A",
      "name": "Problem Name",
      "time_limit": "2s",
      "memory_limit": "1024MB",
      "test_data_count": 20,
      "balloon_color": { "background_color": "#BD0E0E" }
    }
  ]
}
```

`id` and `label` are required; `name`, `time_limit`, `memory_limit`, `test_data_count` and `balloon_color` are optional. `id` is the identifier referenced by `run.json`, while `label` is the letter shown on the board. The text color on a balloon is computed from `background_color`.

### Status time display

`status_time_display` controls whether the submission time is shown in each standings cell. Attempt counts are always shown; only the `/minute` part depends on this setting:

```json
{
  "status_time_display": {
    "correct": true,
    "incorrect": true,
    "pending": true
  }
}
```

When the object is present, omitted keys default to `false`.

### Groups

`group` maps group keys to the display names used by the group filter. The default "All" group is always available.

```json
{
  "group": {
    "official": "正式队伍",
    "unofficial": "打星队伍",
    "girl": "女队"
  }
}
```

`official`, `unofficial` and `girl`/`girls` have built-in English labels; the configured value is used as the Chinese label. Custom keys display the configured value as-is. Add a key here for every custom group used in `team.json`, otherwise it will not appear in the filter.

### Medals

`medal` accepts a preset or a custom table:

- `"ccpc"`: gold medals for the top 10% of effective teams (teams that solved at least one problem), silver up to 30%, bronze up to 60%, then honorable mentions for the remaining teams that solved a problem.
- A custom object keyed by group:

```json
{
  "medal": {
    "official": { "gold": 4, "silver": 4, "bronze": 4 }
  }
}
```

Custom medals are assigned in the order gold → silver → bronze starting from rank 1 within the group; every team after the last listed medal receives an honorable mention. Medals are displayed when the standings are filtered to the matching group.

### Text and images

Fields typed as `Text` accept a plain string or an i18n object. Supported languages are `en` and `zh-CN`:

```json
{
  "contest_name": {
    "texts": {
      "en": "Shanghai Regional Contest",
      "zh-CN": "上海站"
    },
    "fallback": "Shanghai Regional Contest",
    "fallback_lang": "en"
  }
}
```

Fields typed as `Image` accept a URL, an embedded base64 image, or a built-in preset:

```json
{ "url": "https://cdn.example.com/logo.png", "width": 1200, "height": 630 }
```

```json
{ "base64": "iVBORw0K...", "type": "png" }
```

```json
{ "preset": "ICPC" }
```

Available presets are `ICPC`, `CCPC` and `HUNAN_CPC`. A relative `url` is resolved against the data host.

### options

`options` configures ranking details and URL templates:

| Option                                           | Type    | Description                                                                                                                                       |
| ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enable_organization`                            | boolean | Show organization columns and views. Without an `organizations` file, organizations are built from the teams' `organization_id`.                  |
| `calculation_of_penalty`                         | string  | `"in_minutes"` (default), `"in_seconds"` or `"accumulate_in_seconds_and_finally_to_the_minute"`. See [Penalty calculation](#penalty-calculation). |
| `submission_timestamp_unit`                      | string  | Unit of `run.json` timestamps: `"second"` (default), `"millisecond"`, `"microsecond"` or `"nanosecond"`.                                          |
| `organization_logo_template`                     | Image   | Logo URL template with the `${organization_id}` placeholder.                                                                                      |
| `has_reaction_videos`                            | boolean | Enables the reaction action for submissions that carry their own `reaction` URL.                                                                  |
| `reaction_video_url_template`                    | string  | Reaction video URL template with the `${submission_id}` placeholder.                                                                              |
| `reaction_video_width` / `reaction_video_height` | number  | Intrinsic player size, used before the video metadata loads.                                                                                      |
| `team_photo_url_template`                        | Image   | Team photo URL template with the `${team_id}` placeholder.                                                                                        |
| `team_webcam_stream_url_template`                | string  | Team webcam URL template; supports `${team_id}` and `${team_ip}`.                                                                                 |
| `team_screen_stream_url_template`                | string  | Team screen URL template; supports `${team_id}` and `${team_ip}`.                                                                                 |
| `submission_external_url_template`               | string  | External submission URL template with the `${submission_id}` placeholder.                                                                         |
| `realtime_reaction_webcam_stream_url_template`   | string  | Realtime reaction webcam template. See [Realtime reaction placeholders](#realtime-reaction-placeholders).                                         |
| `realtime_reaction_screen_stream_url_template`   | string  | Realtime reaction screen template. See [Realtime reaction placeholders](#realtime-reaction-placeholders).                                         |
| `disable_pending_page`                           | boolean | Hide the page shown before the contest starts (team list and seat map).                                                                           |

#### Penalty calculation

- `in_minutes`: the solve time of each accepted problem is truncated to the minute, then rejected attempts × `penalty` are added.
- `in_seconds`: exact submission seconds are used.
- `accumulate_in_seconds_and_finally_to_the_minute`: exact seconds are accumulated for the whole team, and the final penalty is truncated to the minute.

#### Realtime reaction placeholders

The realtime reaction templates support `${submission_id}`, `${team_id}`, `${team_ip}`, `${problem_id}`, `${submit_time}` (RFC 3339) and `${reaction_start_time}` (RFC 3339). The reaction start defaults to 5 seconds before the submission; use `${reaction_start_time:-10}` to choose another offset in seconds.

## team.json

Teams are a JSON array. A map keyed by team id (`{ "<id>": { ... } }`) is also accepted for older datasets.

```json
[
  {
    "id": "1",
    "name": "Team Name",
    "organization_id": "pku",
    "group": ["official", "girl"],
    "tag": ["Star Team"],
    "members": ["Alice", "Bob", "Carol"],
    "coaches": ["Dave"],
    "location": "A-01"
  }
]
```

### Team properties

| Field             | Type                             | Description                                                                                                       |
| ----------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `id`              | string                           | Team identifier. Use a string; `run.json` references this exact value. `team_id` is accepted as a legacy alias.   |
| `name`            | Text                             | Team name. `team_name` is accepted as a legacy alias.                                                             |
| `description`     | Text                             | Optional. Team description shown in the team overview.                                                            |
| `organization_id` | string                           | Organization id, matching `organizations.json`.                                                                   |
| `organization`    | string                           | Legacy alternate to `organization_id`; also used as the organization name when no `organizations` file is loaded. |
| `group`           | string array                     | Groups the team belongs to. See [Team groups](#team-groups).                                                      |
| `tag`             | string array                     | Free-form labels shown on the team card.                                                                          |
| `members`         | Text, Text array or person array | Team members.                                                                                                     |
| `coaches`         | Text, Text array or person array | Coaches. `coach` is accepted as a legacy alias.                                                                   |
| `badge`           | Image                            | Team badge shown on cards.                                                                                        |
| `photo`           | Image                            | Team photo shown in the team overview.                                                                            |
| `missing_photo`   | boolean                          | Hide the team photo.                                                                                              |
| `location`        | string                           | Seat id, matched against the seat map and used by the location filter.                                            |
| `icpc_id`         | string                           | ICPC team id.                                                                                                     |
| `ip`              | string                           | Team machine IP, available to the stream URL templates.                                                           |

`members` and `coaches` accept a single string (split on spaces, commas, `、` or `|`), an array of names, or an array of `{ "name": "...", "cf_id": "...", "icpc_id": "..." }` objects.

### Team groups

Common groups are `official`, `unofficial` and `girl`:

- `unofficial` displays a snowflake icon.
- `girl` displays a female icon.
- Add contest-specific groups as additional strings; remember to declare them in the contest's `group` map.
- Omit groups the team does not belong to.

The board also folds the legacy `official` / `unofficial` / `girl` booleans and any truthy custom flag (for example `undergraduate: 1`) into `group`. New data should use `id` and the `group` array.

## organizations.json

Organizations are a JSON array. The `id` is what teams reference through `organization_id`.

```json
[
  {
    "id": "pku",
    "name": "Peking University",
    "icpc_id": "ICPC-PKU",
    "logo": { "url": "https://cdn.example.com/orgs/pku.png" }
  }
]
```

`id` and `name` are required; `icpc_id` and `logo` are optional.

## seat_map.json

A seat map has one or more sections. Every non-null cell is a seat id; `null` is an empty slot. A seat is linked to the team whose `location` equals the seat id.

```json
{
  "sections": [
    {
      "title": "Hall A",
      "rowLabels": ["Row 1", "Row 2"],
      "grid": [
        ["A-01", "A-02", null],
        [null, "A-04", "A-05"]
      ]
    }
  ]
}
```

`title` (Text), `rowLabels` and `grid` are all optional; a section without a title is labeled by its position.

## run.json

Submissions are a JSON array. A map keyed by submission id is also accepted.

```json
[
  {
    "id": "12345",
    "team_id": "1",
    "problem_id": "A",
    "timestamp": 60,
    "status": "correct"
  }
]
```

### Submission properties

| Field              | Type             | Description                                                                                                                         |
| ------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`               | string           | Optional. Submission identifier, used by URL templates. Defaults to the array index. `submission_id` is accepted as a legacy alias. |
| `team_id`          | string or number | Required. References the team's `id`.                                                                                               |
| `problem_id`       | string or number | Required. References the problem's `id`.                                                                                            |
| `timestamp`        | number           | Required. Time since contest start in `submission_timestamp_unit`, seconds by default.                                              |
| `status`           | string           | Required. See [Status values](#status-values).                                                                                      |
| `time`             | number           | Optional. Run time in milliseconds, shown in the Time column.                                                                       |
| `language`         | string           | Optional. Language name, shown in the Answer column.                                                                                |
| `runs`             | array            | Optional. Per-judgement runs, shown when a submission was judged more than once.                                                    |
| `is_ignore`        | boolean          | Optional. Exclude the submission from the standings.                                                                                |
| `reaction`         | object           | Optional. `{ "url": "..." }` reaction video for this submission.                                                                    |
| `missing_reaction` | boolean          | Optional. Suppress the reaction URL built from `reaction_video_url_template`.                                                       |

A run object accepts:

| Field          | Type    | Description                                                 |
| -------------- | ------- | ----------------------------------------------------------- |
| `judgement_id` | string  | Optional. Runs sharing a judgement id are grouped together. |
| `ordinal`      | number  | Required. Sort order of the run.                            |
| `status`       | string  | Optional. Uses the same status values as submissions.       |
| `run_time`     | number  | Optional. Run time in seconds.                              |
| `current`      | boolean | Optional. Marks the runs of the current judgement.          |

### Status values

Status matching is case-insensitive, so `correct`, `CORRECT` and `Correct` are equivalent. The board understands the standard ICPC/CCPC status names and common short aliases:

| Category                          | Values                                                                                                                                                                                                                                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accepted                          | `ACCEPTED`, `CORRECT`, `AC`, `OK`                                                                                                                                                                                                                                                                               |
| Rejected (adds a penalty attempt) | `WRONG_ANSWER` (`WA`), `RUNTIME_ERROR` (`RE`, `RT`, `RTE`), `TIME_LIMIT_EXCEEDED` (`TL`, `TLE`), `MEMORY_LIMIT_EXCEEDED` (`ML`, `MLE`), `OUTPUT_LIMIT_EXCEEDED` (`OL`, `OLE`), `IDLENESS_LIMIT_EXCEEDED` (`IL`, `ILE`), `REJECTED` (`RJ`, `INCORRECT`), `NO_OUTPUT` (`NO`), `JUDGEMENT_FAILED` (`JE`), `HACKED` |
| Pending                           | `PENDING` (`PD`), `WAITING`, `JUDGING`, `FROZEN`                                                                                                                                                                                                                                                                |
| Not counted for penalty           | `COMPILATION_ERROR` (`CE`), `PRESENTATION_ERROR` (`PE`), `CONFIGURATION_ERROR`, `SYSTEM_ERROR` (`SE`), `CANCELED`, `SKIPPED`, `SECURITY_VIOLATED`, `DENIAL_OF_JUDGEMENT`                                                                                                                                        |
| Other                             | `PARTIALLY_CORRECT`                                                                                                                                                                                                                                                                                             |

Unrecognized values are treated as `UNKNOWN`, which is also not counted for penalty. `pending` submissions show as pending in the standings, while the not-counted statuses only appear in the submissions table. A `PARTIALLY_CORRECT` submission is listed but neither solves the problem nor adds a penalty attempt.

### Timestamps

`timestamp` is a relative time from `start_time`, in seconds unless `options.submission_timestamp_unit` says otherwise. It is not a wall-clock time. Data exported in whole minutes must be converted to seconds; there is no `"minute"` unit.

The timestamps used for the penalty depend on `options.calculation_of_penalty`; see [Penalty calculation](#penalty-calculation).

## Full type reference

The authoritative definitions live in [`@xcpcio/types`](https://github.com/xcpcio/xcpcio/tree/main/packages/libs/types/src): `Contest`, `ContestOptions`, `Team`, `Submission`, `Problem`, `Organization` and `SeatMap`.
