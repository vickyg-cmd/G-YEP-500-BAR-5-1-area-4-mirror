def test_api_description_lists_every_route(client):
    description = client.get("/openapi.json").json()
    assert set(description["paths"]) == {"/ping", "/areas"}
    assert client.get("/docs").status_code == 200


def test_documented_error_codes_match_what_the_server_sends(client):
    """The server answers 400 for a bad body. FastAPI documents 422 by default."""
    responses = client.get("/openapi.json").json()["paths"]["/areas"]["post"]["responses"]
    assert "400" in responses
    assert "422" not in responses
