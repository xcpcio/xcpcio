from xcpcio.api.models import FileData, FileValidationResult, UploadBoardDataResp
from xcpcio.clics.contest_uploader import ContestUploader, FileChecksumCache


def make_uploader() -> ContestUploader:
    # Bypass __init__: the collectors only rely on the static path helper and the module logger.
    return ContestUploader.__new__(ContestUploader)


class RecordingChecksumCache:
    def __init__(self):
        self.updated: list[tuple[str, str]] = []

    def update_checksum_value(self, key, checksum, etag=None, last_modified=None):
        self.updated.append((key, checksum))


def test_stage_json_marks_changed_and_unchanged_files(tmp_path):
    uploader = make_uploader()
    uploader._cache = FileChecksumCache(cache_dir=tmp_path, contest_id="demo", version="test")

    api_files, changed, unchanged = {}, [], []
    assert uploader._stage_json("api.json", {"name": "中文"}, api_files, changed, unchanged) is True
    assert changed == ["api.json"]
    assert unchanged == []
    assert "中文" in api_files["api.json"].content

    uploader._cache.update_checksum_value("api.json", api_files["api.json"].checksum)

    api_files, changed, unchanged = {}, [], []
    assert uploader._stage_json("api.json", {"name": "中文"}, api_files, changed, unchanged) is False
    assert changed == []
    assert unchanged == ["api.json"]


def test_process_file_validations_reuses_staged_checksum():
    uploader = make_uploader()
    uploader._cache = RecordingChecksumCache()
    file_map = {"api.json": FileData(content="{}", checksum="precomputed")}
    response = UploadBoardDataResp(file_validations={"api.json": FileValidationResult(checksum_valid=True)})

    uploader._process_file_validations(file_map, ["api.json"], response)

    assert uploader._cache.updated == [("api.json", "precomputed")]


def test_collect_contest_banners():
    contest = {
        "banner": [
            {"href": "contests/demo/banner", "filename": "banner.jpg"},
            {"href": "contests/demo/other", "filename": "../banner.jpg"},
            {"href": None, "filename": "missing.jpg"},
        ]
    }

    assert make_uploader()._collect_contest_banners(contest) == [
        ("contest/banner.jpg", "contests/demo/banner"),
    ]


def test_collect_contest_banners_accepts_single_object():
    contest = {"banner": {"href": "contests/demo/banner", "filename": "banner.png"}}

    assert make_uploader()._collect_contest_banners(contest) == [
        ("contest/banner.png", "contests/demo/banner"),
    ]


def test_collect_contest_banners_without_banner():
    assert make_uploader()._collect_contest_banners({}) == []
