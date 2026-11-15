import pytest

from app.environment import read_port


def test_port_comes_from_the_environment(monkeypatch):
    monkeypatch.setenv("PORT", "8123")
    assert read_port() == 8123


@pytest.mark.parametrize("value", [None, "", "abc", "0", "70000"])
def test_missing_or_bad_port_stops_the_server(monkeypatch, value):
    if value is None:
        monkeypatch.delenv("PORT", raising=False)
    else:
        monkeypatch.setenv("PORT", value)
    with pytest.raises(SystemExit):
        read_port()
