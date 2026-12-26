"""Optional local launcher for the offline AquaMOTU edition."""
from pathlib import Path
import webbrowser


def main():
    app = Path(__file__).resolve().parent / "dist" / "index.html"
    if not app.is_file():
        raise SystemExit("Extract the full kit before starting the application.")
    if not webbrowser.open(app.as_uri()):
        print("Open this file in a browser", app)


if __name__ == "__main__":
    main()

