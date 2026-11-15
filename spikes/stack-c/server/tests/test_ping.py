def test_ping_answers_the_exact_body(client):
    response = client.get("/ping")
    assert response.status_code == 200
    assert response.content == b'{"status":"ok"}'


def test_ping_refuses_other_methods(client):
    assert client.post("/ping").status_code == 405


def test_no_server_header(client):
    assert "server" not in {k.lower() for k in client.get("/ping").headers}
