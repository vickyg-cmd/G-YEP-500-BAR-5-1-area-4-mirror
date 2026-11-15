import uvicorn

from .environment import read_port, read_required
from .main import create_app


def main() -> None:
    port = read_port()
    app = create_app(
        mongo_url=read_required("MONGO_URL"),
        db_name=read_required("DB_NAME"),
        web_client_address=read_required("WEB_CLIENT_ADDRESS"),
    )
    uvicorn.run(app, host="0.0.0.0", port=port, server_header=False)


if __name__ == "__main__":
    main()
