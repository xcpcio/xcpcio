<!-- markdownlint-disable MD024 -->

# Clics Utility

XCPCIO provides 3 powerful Python CLI tools for working with CCS (Contest Control System) contest data.

## Installation

### pip

```bash
pip install xcpcio

# For users in Mainland China, use Tsinghua mirror for faster installation:
pip install xcpcio -i https://pypi.tuna.tsinghua.edu.cn/simple
```

### uv

[uv](https://docs.astral.sh/uv/) can install the CLI tools in an isolated environment or run them without installing:

```bash
# Install xcpcio as a uv tool; this puts clics-uploader, clics-archiver and clics-server on PATH
uv tool install xcpcio

# Or run a tool directly without installing it
uvx --from xcpcio clics-uploader --help
```

`--from xcpcio` is required with `uvx` because the command names differ from the package name.
Upgrade an installed tool later with `uv tool upgrade xcpcio`.

For users in Mainland China, point uv at the Tsinghua PyPI mirror:

```bash
# Set the mirror for all uv commands in the current shell
export UV_DEFAULT_INDEX="https://pypi.tuna.tsinghua.edu.cn/simple"

# Or pass the mirror per command
uv tool install xcpcio --default-index https://pypi.tuna.tsinghua.edu.cn/simple
uvx --default-index https://pypi.tuna.tsinghua.edu.cn/simple --from xcpcio clics-uploader --help
```

## clics-uploader

Upload CLICS Contest API data to XCPCIO with continuous polling support.

### Basic Usage

```bash
clics-uploader \
  --base-url https://domjudge/api \
  --contest-id contest123 \
  -u admin -p secret \
  --xcpcio-api-token YOUR_TOKEN
```

With uv, you can run the uploader without installing it:

```bash
uvx --from xcpcio clics-uploader \
  --base-url https://domjudge/api \
  --contest-id contest123 \
  -u admin -p secret \
  --xcpcio-api-token YOUR_TOKEN
```

### Options

| Option               | Short | Description                                              |
| -------------------- | ----- | -------------------------------------------------------- |
| `--base-url`         |       | Base URL of the CLICS API (required)                     |
| `--contest-id`       |       | Contest ID to upload (required)                          |
| `--username`         | `-u`  | HTTP Basic Auth username for CLICS API (required)        |
| `--password`         | `-p`  | HTTP Basic Auth password for CLICS API (required)        |
| `--xcpcio-api-url`   |       | XCPCIO API URL (default: derived from the token suffix)  |
| `--xcpcio-api-token` |       | XCPCIO API token (required)                              |
| `--cache-dir`        |       | Directory for checksum cache files (default: ~/.xcpcio/) |
| `--timeout`          |       | Request timeout in seconds (default: 30)                 |
| `--max-concurrent`   |       | Max concurrent requests for CLICS API (default: 10)      |
| `--log-level`        |       | Log level: DEBUG, INFO, WARNING, ERROR (default: INFO)   |
| `--verbose`          | `-v`  | Enable verbose logging (same as --log-level DEBUG)       |
| `--upload-logo`      |       | Fetch and upload organization logos (default: enabled)   |
| `--upload-banner`    |       | Fetch and upload the contest banner (default: enabled)   |

When `--xcpcio-api-url` is omitted, the uploader picks the endpoint from the last two characters of the token:
`SH` uses `https://api.xcpcio.com`, `HK` uses `https://api-i18n.xcpcio.com`, and any other suffix falls back to
`https://api.xcpcio.com`. Pass `--xcpcio-api-url` to override the selection explicitly.

### How It Works

The uploader:

1. Fetches contest data from the CLICS API
2. Computes SHA256 checksums for all data
3. Uploads only changed data to XCPCIO
4. Polls every 5 seconds for updates
5. Continues until interrupted (Ctrl+C)

Organization logos are uploaded by default (disable with `--no-upload-logo`). Logos are fetched from the CLICS API
and uploaded to XCPCIO as `organizations/{organization_id}/{filename}`. Logos are revalidated on every poll with
HTTP conditional requests (`If-None-Match` / `If-Modified-Since`) and uploaded only when they change. If the CLICS
API does not provide validators, logos are re-fetched when the organizations data changes.

The contest banner is uploaded by default (disable with `--no-upload-banner`). The banner is fetched from the CLICS
API and uploaded to XCPCIO as `contest/{filename}`. Banners are revalidated on every poll with HTTP conditional
requests, the same as logos.

### Advanced Usage

**Custom XCPCIO API endpoint:**

```bash
clics-uploader \
  --base-url https://domjudge/api \
  --contest-id contest123 \
  -u admin -p secret \
  --xcpcio-api-url https://your-instance.com/api \
  --xcpcio-api-token YOUR_TOKEN
```

**Custom cache directory:**

```bash
clics-uploader \
  --base-url https://domjudge/api \
  --contest-id contest123 \
  -u admin -p secret \
  --xcpcio-api-token YOUR_TOKEN \
  --cache-dir /path/to/cache
```

**Verbose logging for debugging:**

```bash
clics-uploader \
  --base-url https://domjudge/api \
  --contest-id contest123 \
  -u admin -p secret \
  --xcpcio-api-token YOUR_TOKEN \
  --verbose
```

### Integration Workflow

The uploader is designed for real-time contest data synchronization:

```bash
# Start the uploader during a live contest
clics-uploader \
  --base-url https://contest.example.com/api \
  --contest-id icpc2024 \
  -u admin -p secret \
  --xcpcio-api-token YOUR_TOKEN

# The uploader will:
# - Continuously monitor the CLICS API
# - Upload new submissions, judgements, and updates
# - Skip unchanged data using checksums
# - Run until manually stopped
```

This enables:

- Real-time leaderboard updates on XCPCIO
- Efficient bandwidth usage (only uploads changes)
- Automatic synchronization during live contests
- Integration with XCPCIO hosting services

## clics-archiver

Archive CCS Contest API data to the standard contest package format.

### Basic Usage

```bash
# Archive to a directory
clics-archiver --base-url https://domjudge/api --contest-id contest123 -o ./output -u admin -p secret

# Archive to a ZIP file
clics-archiver --base-url https://domjudge/api --contest-id contest123 -o contest.zip --token abc123

# Archive to tar.gz
clics-archiver --base-url https://domjudge/api --contest-id contest123 -o contest.tar.gz -u admin -p secret

# Archive to tar.zst (Zstandard compression)
clics-archiver --base-url https://domjudge/api --contest-id contest123 -o contest.tar.zst -u admin -p secret
```

### Options

| Option             | Short | Description                                            |
| ------------------ | ----- | ------------------------------------------------------ |
| `--base-url`       |       | Base URL of the CCS API (required)                     |
| `--contest-id`     |       | Contest ID to archive (required)                       |
| `--output`         | `-o`  | Output path: directory or archive file (required)      |
| `--username`       | `-u`  | HTTP Basic Auth username                               |
| `--password`       | `-p`  | HTTP Basic Auth password                               |
| `--token`          | `-t`  | Bearer token for authentication                        |
| `--no-files`       |       | Skip downloading files                                 |
| `--no-event-feed`  |       | Skip event-feed dump (large aggregated data)           |
| `--endpoints`      | `-e`  | Specific endpoints to dump (repeatable)                |
| `--timeout`        |       | Request timeout in seconds (default: 30)               |
| `--max-concurrent` |       | Max concurrent requests (default: 10)                  |
| `--log-level`      |       | Log level: DEBUG, INFO, WARNING, ERROR (default: INFO) |
| `--verbose`        | `-v`  | Enable verbose logging (same as --log-level DEBUG)     |

### Advanced Usage

**Archive specific endpoints only:**

```bash
clics-archiver --base-url https://domjudge/api \
  --contest-id contest123 \
  -o ./output -u admin -p secret \
  -e teams -e problems -e submissions
```

**Skip file downloads for faster archiving:**

```bash
clics-archiver --base-url https://domjudge/api \
  --contest-id contest123 \
  -o contest.zip --no-files -u admin -p secret
```

**Adjust performance settings:**

```bash
clics-archiver --base-url https://domjudge/api \
  --contest-id contest123 \
  -o ./output -u admin -p secret \
  --timeout 60 --max-concurrent 20
```

### Output Formats

The tool supports multiple output formats:

- **Directory**: Uncompressed contest package in a directory structure
- **ZIP**: Standard ZIP compression (`.zip`)
- **tar.gz**: Gzip-compressed tarball (`.tar.gz`)
- **tar.zst**: Zstandard-compressed tarball (`.tar.zst`) - recommended for best compression

When creating an archive file, the tool automatically generates checksums (MD5, SHA1, SHA256, SHA512) for verification.

### Authentication

The tool supports two authentication methods:

1. **HTTP Basic Auth**: Use `--username` and `--password`
2. **Bearer Token**: Use `--token`

If no authentication is provided, some endpoints may not be accessible.

## clics-server

Start a local CCS API server from a contest package.

### Basic Usage

```bash
# Start server with a contest directory
clics-server -p /path/to/contest

# Start server with an archive file
clics-server -p /path/to/contest.zip
clics-server -p /path/to/contest.tar.gz
clics-server -p /path/to/contest.tar.zst
```

### Options

| Option              | Short | Description                                                      |
| ------------------- | ----- | ---------------------------------------------------------------- |
| `--contest-package` | `-p`  | Contest package directory or archive file (required)             |
| `--host`            |       | Host to bind to (default: 0.0.0.0)                               |
| `--port`            |       | Port to bind to (default: 8000)                                  |
| `--reload`          |       | Enable auto-reload for development                               |
| `--log-level`       |       | Log level: debug, info, warning, error, critical (default: info) |
| `--verbose`         | `-v`  | Enable verbose logging (same as --log-level debug)               |

### Advanced Usage

**Custom host and port:**

```bash
clics-server -p /path/to/contest --host 127.0.0.1 --port 9000
```

**Development mode with auto-reload:**

```bash
clics-server -p /path/to/contest --reload --verbose
```

**Production deployment:**

```bash
clics-server -p /path/to/contest.tar.zst --host 0.0.0.0 --port 8000
```

### Supported Archive Formats

The server can directly serve contest data from:

- Uncompressed directories
- ZIP files (`.zip`)
- Gzip-compressed tarballs (`.tar.gz`)
- Zstandard-compressed tarballs (`.tar.zst`)

Archive files are automatically extracted to a temporary directory on startup and cleaned up on exit.

### API Endpoints

Once started, the server provides standard CCS API endpoints:

- `GET /contests` - List contests
- `GET /contests/{id}` - Get contest details
- `GET /contests/{id}/teams` - Get teams
- `GET /contests/{id}/problems` - Get problems
- `GET /contests/{id}/submissions` - Get submissions
- And more...

Access the API at `http://localhost:8000` (or your configured host:port).

## Workflow Example

A typical workflow for archiving and serving contest data:

```bash
# 1. Archive contest data from a live CCS API
clics-archiver \
  --base-url https://contest.example.com/api \
  --contest-id icpc2024 \
  -o icpc2024.tar.zst \
  --token your-api-token

# 2. Start a local API server from the archived data
clics-server -p icpc2024.tar.zst --port 8000

# 3. Access the API at http://localhost:8000
```

This allows you to:

- Create portable contest data snapshots
- Serve contest data offline
- Test and develop against archived contest data
- Share contest data with others
