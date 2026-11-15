import os

import pytest
from fastapi.testclient import TestClient
from pymongo import MongoClient

from app.main import create_app

TEST_DB = "area_test"


@pytest.fixture
def client():
    """A server on a separate test database, emptied before each test. The hook is off."""
    mongo_url = os.environ.get("MONGO_URL")
    if not mongo_url:
        pytest.skip("MONGO_URL is not set: start the database from compose.yaml and load .env")
    MongoClient(mongo_url).drop_database(TEST_DB)
    app = create_app(mongo_url, TEST_DB, "http://localhost:5173", start_hook=False)
    with TestClient(app) as test_client:
        yield test_client
