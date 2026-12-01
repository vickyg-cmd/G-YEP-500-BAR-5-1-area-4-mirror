import pytest


def test_saved_area_is_listed(client):
    created = client.post("/areas", json={"everySeconds": 2, "message": "drink water"})
    assert created.status_code == 201
    assert created.json()["message"] == "drink water"
    assert client.get("/areas").json() == [created.json()]


def test_list_is_empty_at_start(client):
    assert client.get("/areas").json() == []


@pytest.mark.parametrize(
    "body",
    [
        {"everySeconds": 0, "message": "x"},
        {"everySeconds": 2, "message": ""},
        {"everySecond": 2, "message": "x"},
        {"everySeconds": "abc", "message": "x"},
        {"everySeconds": 2.5, "message": "x"},
        {"everySeconds": 2, "message": "x", "extra": True},
    ],
)
def test_invalid_area_is_refused_and_not_saved(client, body):
    response = client.post("/areas", json=body)
    assert response.status_code == 400
    assert response.json()["error"] == "invalid request"
    assert response.json()["details"]
    assert client.get("/areas").json() == []


def test_broken_json_is_refused(client):
    response = client.post("/areas", content=b'{"everySeconds": 2, "mess', headers={"Content-Type": "application/json"})
    assert response.status_code == 400


def test_cors_allows_only_the_web_client(client):
    allowed = client.get("/ping", headers={"Origin": "http://localhost:5173"})
    other = client.get("/ping", headers={"Origin": "http://evil.example"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "access-control-allow-origin" not in other.headers
