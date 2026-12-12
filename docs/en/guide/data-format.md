# Data Format

Board configuration consists of three JSON files:

- `config.json`
- `team.json`
- `run.json`

## config.json

- [Configuration Generation Script](https://github.com/XCPCIO/XCPCIO-Board-Spider/blob/main/generate-config/gen-config.py)
- All configuration for a contest is stored in this file. You can refer to the configuration generation script to understand available configuration options.

### Referenced data

`config.json` can point at separate JSON files instead of embedding the data. Relative URLs are resolved against the contest directory; absolute `http(s)` URLs are used as-is.

```json
{
  "team": { "url": "team.json" },
  "organizations": { "url": "organizations.json" },
  "seat_map": { "url": "seat_map.json" }
}
```

- **`team`** is optional and defaults to `team.json` in the contest directory. It accepts either a URL reference or an inline array of teams. When the board is loaded with `#allInOne=true`, the combined payload already contains teams and this field is ignored.
- **`organizations`** and **`seat_map`** are optional; omit them when the contest has no such data.

Warm-up contests can reuse the official contest's files by pointing at the sibling directory, for example `"team": { "url": "../shanghai/team.json" }`.

### Contest links

`link` stores optional external links for the contest index:

```json
{
  "link": {
    "homepage": "https://example.com/contest",
    "registration": "https://example.com/contest/register"
  }
}
```

## team.json

This file stores information for all teams as a JSON array.

```json
[
  {
    "id": "1",
    "name": "Team Name",
    "organization": "Organization Name",
    "group": ["official", "girl"]
  }
]
```

### Team Properties

- **`id`**: Team identifier. Use a string; numeric identifiers are converted to strings.
- **`name`**: Team name.
- **`group`**: Array of group names. Common groups are `official`, `unofficial`, and `girl`.
  - `unofficial` displays a snowflake icon
  - `girl` displays a female icon
  - Add contest-specific groups as additional strings; see the Zhejiang Provincial Contest configuration files for examples
  - If the team doesn't belong to a group, omit it from the array
- **Legacy fields**: the board also accepts `team_id` / `team_name` and the map form `{ "<id>": { ... } }` for older datasets. It also folds the legacy `official` / `unofficial` / `girl` booleans and any truthy custom flag (for example `undergraduate: 1`) into `group`. New data should use `id` and the `group` array.

## run.json

This file stores all submission information.

```json
[
  {
    "id": "12345",
    "team_id": "1",
    "problem_id": 0,
    "timestamp": 60,
    "status": "correct"
  }
]
```

### Submission Properties

- **`id`**: Submission identifier (optional). It is available to URL templates such as `reaction_video_url_template` as `${submission_id}`.
- **`team_id`**: Team identifier; references the team's `id`.
- **`problem_id`**: Problem identifier
- **`timestamp`**: Relative time in seconds from contest start
- **`status`**: Submission result, can only be:
  - `"correct"` - Accepted submission
  - `"incorrect"` - Wrong answer/runtime error/etc
  - `"pending"` - Still being judged
- **Legacy fields**: the board also accepts `submission_id` as an alias for `id`.

### Timestamp Handling

- **DOMjudge**: Uses seconds as timestamp unit
- **Some Systems**: May use minutes, requiring conversion for accurate ranking calculations

::: tip
When implementing data conversion, ensure timestamp units are consistent with your judging system to maintain accurate ranking calculations.
:::

## Example Configuration

For complete configuration examples, check the [XCPCIO Board Spider repository](https://github.com/XCPCIO/XCPCIO-Board-Spider) which contains sample configurations and generation scripts for various contest scenarios.
