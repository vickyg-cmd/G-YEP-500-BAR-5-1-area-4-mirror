import os


def read_required(name: str) -> str:
    """Return an environment variable, or stop with a clear message if it is missing."""
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"missing required environment variable {name}")
    return value


def read_port() -> int:
    raw = read_required("PORT")
    if not raw.isdigit() or not 0 < int(raw) < 65536:
        raise SystemExit(f"PORT must be a number between 1 and 65535, got {raw!r}")
    return int(raw)
