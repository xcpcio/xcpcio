# 数据格式

Board 通常从一个 JSON 文件目录读取比赛数据：先请求 `config.json`，再根据它解析其余文件。

| 文件                 | 是否必需     | 内容                                                        |
| -------------------- | ------------ | ----------------------------------------------------------- |
| `config.json`        | 必需         | 比赛配置                                                    |
| `team.json`          | 默认队伍来源 | 队伍；当 `config.json` 没有内嵌 `team` 或指向其他文件时使用 |
| `run.json`           | 必需         | 提交记录                                                    |
| `organizations.json` | 可选         | 组织（学校）；被 `config.json` 引用时读取                   |
| `seat_map.json`      | 可选         | 座位图；被 `config.json` 引用时读取                         |

`config.json` 中的 `team`、`organizations`、`seat_map` 可以内嵌数据，也可以用 `{ "url": "..." }` 引用：

```json
{
  "team": { "url": "team.json" },
  "organizations": { "url": "organizations.json" },
  "seat_map": { "url": "seat_map.json" }
}
```

相对路径基于比赛目录解析，绝对 `http(s)` URL 原样使用。热身赛可以指向同级正式赛的文件来复用数据，例如 `"team": { "url": "../shanghai/team.json" }`。

## config.json

[配置生成脚本](https://github.com/XCPCIO/XCPCIO-Board-Spider/blob/main/generate-config/gen-config.py) 是一个实际生成该文件的例子。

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

### 字段

| 字段                      | 类型                       | 说明                                                                                                       |
| ------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `contest_name`            | Text                       | 必需。比赛名称，显示为榜单标题。                                                                           |
| `description`             | Text                       | 可选。比赛描述。                                                                                           |
| `og_image`                | Image                      | 可选。供元数据使用的 Open Graph 图片。                                                                     |
| `start_time` / `end_time` | number 或 ISO 8601 字符串  | 必需。10 位 Unix 秒级时间戳，或 `2026-11-21T09:00:00+08:00` 这样的 ISO 8601 字符串。其他数字会按毫秒解释。 |
| `penalty`                 | number                     | 必需。每次错误提交的罚时，单位为秒（`1200` 即 20 分钟）。                                                  |
| `freeze_time`             | number 或 ISO 8601 字符串  | 可选。封榜的绝对时间。                                                                                     |
| `frozen_time`             | number                     | 可选。封榜时长，单位为秒，从 `end_time` 往前计算。两者同时存在时 `freeze_time` 优先。                      |
| `problems`                | Problem 数组               | 必需。题目对象数组。见[题目](#题目)。                                                                      |
| `status_time_display`     | 对象                       | 可选。`{ "correct", "incorrect", "pending" }` 布尔值，默认全部为 `true`。见[状态时间显示](#状态时间显示)。 |
| `group`                   | 对象                       | 可选。分组键 → 分组筛选器中的显示名。见[分组](#分组)。                                                     |
| `medal`                   | 字符串或对象               | 可选。`"ccpc"` 或自定义奖牌表。见[奖牌](#奖牌)。                                                           |
| `logo`                    | Image                      | 可选。比赛 logo。                                                                                          |
| `banner`                  | Image                      | 可选。榜单上方的 banner。                                                                                  |
| `banner_mode`             | `"ALL"` 或 `"ONLY_BANNER"` | 可选，默认 `"ALL"`。`"ONLY_BANNER"` 会隐藏可见的比赛标题，仅为读屏软件保留。                               |
| `social_media`            | 对象                       | 可选。`{ "bilibili": "https://...", "youtube": "https://..." }`，显示在榜单工具栏中。                      |
| `board_link`              | string                     | 可选。比赛索引使用的公开榜单链接。                                                                         |
| `version`                 | string                     | 可选。数据版本信息。                                                                                       |
| `options`                 | 对象                       | 可选。见 [options](#options)。                                                                             |

### 题目

`problems` 是题目对象数组：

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

`id` 和 `label` 必需；`name`、`time_limit`、`memory_limit`、`test_data_count`、`balloon_color` 可选。`id` 是 `run.json` 引用的内部标识，`label` 是榜单上显示的题号。气球上的文字颜色由 `background_color` 自动计算。

### 状态时间显示

`status_time_display` 控制榜单格子中是否显示提交时间。提交次数始终显示，只有 `/分钟` 部分受该配置影响：

```json
{
  "status_time_display": {
    "correct": true,
    "incorrect": true,
    "pending": true
  }
}
```

该对象存在时，未写出的键默认为 `false`。

### 分组

`group` 把分组键映射为分组筛选器中的显示名。默认的「所有队伍」分组始终存在。

```json
{
  "group": {
    "official": "正式队伍",
    "unofficial": "打星队伍",
    "girl": "女队"
  }
}
```

`official`、`unofficial`、`girl`/`girls` 有内置的英文名，配置值作为中文名使用。自定义键会原样显示配置值。`team.json` 中使用的每个自定义分组都要在这里声明，否则不会出现在筛选器中。

### 奖牌

`medal` 支持预设或自定义奖牌表：

- `"ccpc"`：有效队伍（至少通过一题）的前 10% 获得金牌，前 30% 获得银牌，前 60% 获得铜牌，其余通过题目的队伍获得优胜奖。
- 按分组定义的自定义对象：

```json
{
  "medal": {
    "official": { "gold": 4, "silver": 4, "bronze": 4 }
  }
}
```

自定义奖牌在分组内从第 1 名开始按金 → 银 → 铜的顺序依次分配，最后一名奖牌之后的队伍都获得优胜奖。榜单筛选到对应分组时才会显示该分组的奖牌。

### 文本与图片

类型为 `Text` 的字段接受普通字符串或 i18n 对象。支持的语言为 `en` 和 `zh-CN`：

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

类型为 `Image` 的字段接受 URL、内嵌 base64 图片或内置预设：

```json
{ "url": "https://cdn.example.com/logo.png", "width": 1200, "height": 630 }
```

```json
{ "base64": "iVBORw0K...", "type": "png" }
```

```json
{ "preset": "ICPC" }
```

可用预设为 `ICPC`、`CCPC`、`HUNAN_CPC`。相对 `url` 会基于数据域名解析。

### options

`options` 配置排名细节和 URL 模板：

| 配置项                                           | 类型    | 说明                                                                                                                     |
| ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| `enable_organization`                            | boolean | 显示组织相关的列和视图。没有 `organizations` 文件时，会根据队伍的 `organization_id` 生成组织。                           |
| `calculation_of_penalty`                         | string  | `"in_minutes"`（默认）、`"in_seconds"` 或 `"accumulate_in_seconds_and_finally_to_the_minute"`。见[罚时计算](#罚时计算)。 |
| `submission_timestamp_unit`                      | string  | `run.json` 时间戳单位：`"second"`（默认）、`"millisecond"`、`"microsecond"`、`"nanosecond"`。                            |
| `organization_logo_template`                     | Image   | 组织 logo 的 URL 模板，支持 `${organization_id}` 占位符。                                                                |
| `has_reaction_videos`                            | boolean | 启用提交自带的 `reaction` 链接及对应的操作入口。                                                                         |
| `reaction_video_url_template`                    | string  | 反应视频 URL 模板，支持 `${submission_id}` 占位符。                                                                      |
| `reaction_video_width` / `reaction_video_height` | number  | 播放器的固有尺寸，用于视频元数据加载前占位。                                                                             |
| `team_photo_url_template`                        | Image   | 队伍照片 URL 模板，支持 `${team_id}` 占位符。                                                                            |
| `team_webcam_stream_url_template`                | string  | 队伍摄像头直播 URL 模板，支持 `${team_id}` 和 `${team_ip}`。                                                             |
| `team_screen_stream_url_template`                | string  | 队伍屏幕直播 URL 模板，支持 `${team_id}` 和 `${team_ip}`。                                                               |
| `submission_external_url_template`               | string  | 提交外部链接模板，支持 `${submission_id}` 占位符。                                                                       |
| `realtime_reaction_webcam_stream_url_template`   | string  | 实时反应摄像头模板。见[实时反应占位符](#实时反应占位符)。                                                                |
| `realtime_reaction_screen_stream_url_template`   | string  | 实时反应屏幕模板。见[实时反应占位符](#实时反应占位符)。                                                                  |
| `disable_pending_page`                           | boolean | 隐藏比赛开始前的页面（队伍列表和座位图）。                                                                               |

#### 罚时计算

- `in_minutes`：每道通过题目的通过时间向下取整到分钟，再加上错误提交次数 × `penalty`。
- `in_seconds`：使用精确的提交秒数。
- `accumulate_in_seconds_and_finally_to_the_minute`：按秒累计整支队伍的罚时，最后再把总罚时向下取整到分钟。

#### 实时反应占位符

实时反应模板支持 `${submission_id}`、`${team_id}`、`${team_ip}`、`${problem_id}`、`${submit_time}`（RFC 3339）和 `${reaction_start_time}`（RFC 3339）。反应开始时间默认为提交时间前 5 秒；可以用 `${reaction_start_time:-10}` 指定其他秒数偏移。

## team.json

队伍是一个 JSON 数组。兼容旧数据时也接受以队伍 id 为键的 map 形式（`{ "<id>": { ... } }`）。

```json
[
  {
    "id": "1",
    "name": "队名",
    "organization_id": "pku",
    "group": ["official", "girl"],
    "tag": ["Star Team"],
    "members": ["Alice", "Bob", "Carol"],
    "coaches": ["Dave"],
    "location": "A-01"
  }
]
```

### 队伍属性

| 字段              | 类型                      | 说明                                                                                     |
| ----------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `id`              | string                    | 队伍标识。请使用 string，`run.json` 会按该值精确匹配队伍。`team_id` 是兼容旧数据的别名。 |
| `name`            | Text                      | 队名。`team_name` 是兼容旧数据的别名。                                                   |
| `description`     | Text                      | 可选。队伍描述，显示在队伍信息中。                                                       |
| `organization_id` | string                    | 组织 id，对应 `organizations.json`。                                                     |
| `organization`    | string                    | 兼容旧数据的 `organization_id` 替代写法；没有 `organizations` 文件时也用作组织名。       |
| `group`           | string 数组               | 队伍所属分组。见[队伍分组](#队伍分组)。                                                  |
| `tag`             | string 数组               | 队伍卡片上显示的标签。                                                                   |
| `members`         | Text、Text 数组或人员数组 | 队员。                                                                                   |
| `coaches`         | Text、Text 数组或人员数组 | 教练。`coach` 是兼容旧数据的别名。                                                       |
| `badge`           | Image                     | 队伍卡片上的队徽。                                                                       |
| `photo`           | Image                     | 队伍信息中的队伍照片。                                                                   |
| `missing_photo`   | boolean                   | 隐藏队伍照片。                                                                           |
| `location`        | string                    | 座位 id，与座位图对应，也用于位置筛选。                                                  |
| `icpc_id`         | string                    | ICPC 队伍 id。                                                                           |
| `ip`              | string                    | 队伍机器 IP，可用于直播 URL 模板。                                                       |

`members` 和 `coaches` 接受单个字符串（按空格、逗号、`、` 或 `|` 拆分）、名字数组，或 `{ "name": "...", "cf_id": "...", "icpc_id": "..." }` 对象数组。

### 队伍分组

常用的 group 有 `official`、`unofficial`、`girl`：

- `unofficial` 会有一个雪花标志。
- `girl` 会有一个女生标志。
- 自定义 group 直接加进数组即可，但记得在比赛的 `group` 配置中声明。
- 如果队伍不属于某个组，不要在数组里写它即可。

board 也会把旧的 `official` / `unofficial` / `girl` 布尔值以及任何值为真的自定义 flag（例如 `undergraduate: 1`）合并进 `group`。新数据请使用 `id` 和 `group` 数组。

## organizations.json

组织是一个 JSON 数组。队伍通过 `organization_id` 引用其中的 `id`。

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

`id` 和 `name` 必需；`icpc_id` 和 `logo` 可选。

## seat_map.json

座位图由一个或多个区域组成。每个非空单元格是一个座位 id，`null` 表示空位。座位 id 与队伍的 `location` 相同，即视为该队伍的座位。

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

`title`（Text）、`rowLabels` 和 `grid` 都是可选的；没有标题的区域按位置显示编号。

## run.json

提交记录是一个 JSON 数组。也接受以提交 id 为键的 map 形式。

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

### 提交属性

| 字段               | 类型             | 说明                                                                                  |
| ------------------ | ---------------- | ------------------------------------------------------------------------------------- |
| `id`               | string           | 可选。提交标识，供 URL 模板使用。缺省为数组下标。`submission_id` 是兼容旧数据的别名。 |
| `team_id`          | string 或 number | 必需。对应队伍 `id`。                                                                 |
| `problem_id`       | string 或 number | 必需。对应题目 `id`。                                                                 |
| `timestamp`        | number           | 必需。距离比赛开始的相对时间，单位由 `submission_timestamp_unit` 决定，默认秒。       |
| `status`           | string           | 必需。见[状态值](#状态值)。                                                           |
| `time`             | number           | 可选。运行时间，单位毫秒，显示在 Time 列。                                            |
| `language`         | string           | 可选。语言名称，显示在 Answer 列。                                                    |
| `runs`             | 数组             | 可选。每次评测的 run，提交被多次评测时使用。                                          |
| `is_ignore`        | boolean          | 可选。从榜单计算中排除该提交。                                                        |
| `reaction`         | 对象             | 可选。该提交的反应视频 `{ "url": "..." }`。                                           |
| `missing_reaction` | boolean          | 可选。不根据 `reaction_video_url_template` 生成反应视频链接。                         |

run 对象支持：

| 字段           | 类型    | 说明                                          |
| -------------- | ------- | --------------------------------------------- |
| `judgement_id` | string  | 可选。相同 judgement id 的 run 会分到同一组。 |
| `ordinal`      | number  | 必需。run 的排序序号。                        |
| `status`       | string  | 可选。状态值与提交相同。                      |
| `run_time`     | number  | 可选。运行时间，单位秒。                      |
| `current`      | boolean | 可选。标记当前 judgement 的 run。             |

### 状态值

状态匹配不区分大小写，`correct`、`CORRECT`、`Correct` 等价。board 支持标准 ICPC/CCPC 状态名和常用缩写：

| 分类                 | 取值                                                                                                                                                                                                                                                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 通过                 | `ACCEPTED`、`CORRECT`、`AC`、`OK`                                                                                                                                                                                                                                                                                        |
| 错误（计入罚时次数） | `WRONG_ANSWER`（`WA`）、`RUNTIME_ERROR`（`RE`、`RT`、`RTE`）、`TIME_LIMIT_EXCEEDED`（`TL`、`TLE`）、`MEMORY_LIMIT_EXCEEDED`（`ML`、`MLE`）、`OUTPUT_LIMIT_EXCEEDED`（`OL`、`OLE`）、`IDLENESS_LIMIT_EXCEEDED`（`IL`、`ILE`）、`REJECTED`（`RJ`、`INCORRECT`）、`NO_OUTPUT`（`NO`）、`JUDGEMENT_FAILED`（`JE`）、`HACKED` |
| 等待评测             | `PENDING`（`PD`）、`WAITING`、`JUDGING`、`FROZEN`                                                                                                                                                                                                                                                                        |
| 不计罚时             | `COMPILATION_ERROR`（`CE`）、`PRESENTATION_ERROR`（`PE`）、`CONFIGURATION_ERROR`、`SYSTEM_ERROR`（`SE`）、`CANCELED`、`SKIPPED`、`SECURITY_VIOLATED`、`DENIAL_OF_JUDGEMENT`                                                                                                                                              |
| 其他                 | `PARTIALLY_CORRECT`                                                                                                                                                                                                                                                                                                      |

无法识别的值会按 `UNKNOWN` 处理，同样不计罚时。`pending` 状态的提交会在榜单中显示为待评测，不计罚时的状态只会出现在提交列表中。`PARTIALLY_CORRECT` 的提交会被列出，但既不算通过，也不增加罚时次数。

### 时间戳

`timestamp` 是距离 `start_time` 的相对时间，默认单位为秒，可用 `options.submission_timestamp_unit` 修改。它不是墙上时钟时间。以整分钟导出的数据需要先换算成秒；目前没有 `"minute"` 单位。

计入罚时的时间取决于 `options.calculation_of_penalty`，见[罚时计算](#罚时计算)。

## 类型定义

权威定义位于 [`@xcpcio/types`](https://github.com/xcpcio/xcpcio/tree/main/packages/libs/types/src)：`Contest`、`ContestOptions`、`Team`、`Submission`、`Problem`、`Organization` 和 `SeatMap`。
