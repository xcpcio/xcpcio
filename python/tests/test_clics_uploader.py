import pytest

from xcpcio.app.clics_uploader import resolve_xcpcio_api_url

XCPCIO_API_URL = "https://api.xcpcio.com"
XCPCIO_API_I18N_URL = "https://api-i18n.xcpcio.com"


@pytest.mark.parametrize(
    ("token", "expected"),
    [
        ("TOKEN-SH", XCPCIO_API_URL),
        ("token-sh", XCPCIO_API_URL),
        ("TOKEN-HK", XCPCIO_API_I18N_URL),
        ("token-hk", XCPCIO_API_I18N_URL),
        ("TOKEN", XCPCIO_API_URL),
        ("SH", XCPCIO_API_URL),
        ("", XCPCIO_API_URL),
    ],
)
def test_resolve_xcpcio_api_url_from_token(token, expected):
    assert resolve_xcpcio_api_url(token) == expected


def test_resolve_xcpcio_api_url_prefers_explicit_url():
    assert resolve_xcpcio_api_url("TOKEN-HK", "https://example.com/api") == "https://example.com/api"
