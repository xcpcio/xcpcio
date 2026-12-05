from xcpcio.clics.contest_uploader import ContestUploader


def test_endpoints_to_fetch_includes_runs():
    assert "runs" in ContestUploader.ENDPOINTS_TO_FETCH


def make_uploader() -> ContestUploader:
    # Bypass __init__: the collectors only rely on the static path helper and the module logger.
    return ContestUploader.__new__(ContestUploader)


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
