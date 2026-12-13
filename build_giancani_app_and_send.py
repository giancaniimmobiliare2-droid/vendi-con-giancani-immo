"""
Aggiorna i file modificati di Immobiliare Giancani App su giancaniimmobiliare2-droid/immobiliare-giancani-app
e lancia la compilazione APK + invio Telegram tramite build_apk_e_invia_telegram.yml.
"""
import base64
import os
import time
import requests
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_DIR = os.path.dirname(BASE_DIR)
load_dotenv(os.path.join(WORKSPACE_DIR, ".env"))

GH_TOKEN = os.getenv("GITHUB_TOKEN_DROID", "")
FULL_REPO = "giancaniimmobiliare2-droid/immobiliare-giancani-app"


def headers():
    return {
        "Authorization": f"token {GH_TOKEN}",
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "ImmobiliareGiancani-Updater",
    }


def main():
    if not GH_TOKEN:
        raise RuntimeError("GITHUB_TOKEN_DROID mancante")

    files_to_push = [
        ("index.html", os.path.join(WORKSPACE_DIR, "pwa_android", "index.html")),
        ("pwa_android/index.html", os.path.join(WORKSPACE_DIR, "pwa_android", "index.html")),
        ("js/app.js", os.path.join(WORKSPACE_DIR, "pwa_android", "js", "app.js")),
        ("pwa_android/js/app.js", os.path.join(WORKSPACE_DIR, "pwa_android", "js", "app.js")),
        ("js/pubblicazioni_venditori_ui.js", os.path.join(WORKSPACE_DIR, "pwa_android", "js", "pubblicazioni_venditori_ui.js")),
        ("pwa_android/js/pubblicazioni_venditori_ui.js", os.path.join(WORKSPACE_DIR, "pwa_android", "js", "pubblicazioni_venditori_ui.js")),
    ]

    ref_url = f"https://api.github.com/repos/{FULL_REPO}/git/refs/heads/main"
    parent_sha = requests.get(ref_url, headers=headers(), timeout=20).json()["object"]["sha"]
    base_tree = requests.get(
        f"https://api.github.com/repos/{FULL_REPO}/git/commits/{parent_sha}",
        headers=headers(),
        timeout=20,
    ).json()["tree"]["sha"]

    tree_entries = []
    for remote_path, local_path in files_to_push:
        with open(local_path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("utf-8")
        r_blob = requests.post(
            f"https://api.github.com/repos/{FULL_REPO}/git/blobs",
            headers=headers(),
            json={"content": b64, "encoding": "base64"},
            timeout=20,
        )
        r_blob.raise_for_status()
        tree_entries.append({
            "path": remote_path,
            "mode": "100644",
            "type": "blob",
            "sha": r_blob.json()["sha"],
        })

    r_tree = requests.post(
        f"https://api.github.com/repos/{FULL_REPO}/git/trees",
        headers=headers(),
        json={"base_tree": base_tree, "tree": tree_entries},
        timeout=20,
    )
    r_tree.raise_for_status()

    r_commit = requests.post(
        f"https://api.github.com/repos/{FULL_REPO}/git/commits",
        headers=headers(),
        json={
            "message": "feat: aggiunta pagina Monitor Pubblicazioni Clienti Venditori",
            "tree": r_tree.json()["sha"],
            "parents": [parent_sha],
        },
        timeout=20,
    )
    r_commit.raise_for_status()

    requests.patch(
        ref_url,
        headers=headers(),
        json={"sha": r_commit.json()["sha"]},
        timeout=20,
    ).raise_for_status()
    print("OK | Push su immobiliare-giancani-app completato:", r_commit.json()["sha"][:8])

    # Trigger workflow_dispatch
    before_runs = requests.get(
        f"https://api.github.com/repos/{FULL_REPO}/actions/runs?per_page=3",
        headers=headers(),
        timeout=20,
    ).json().get("workflow_runs", [])
    before_ids = {r["id"] for r in before_runs}

    r_disp = requests.post(
        f"https://api.github.com/repos/{FULL_REPO}/actions/workflows/build_apk_e_invia_telegram.yml/dispatches",
        headers=headers(),
        json={"ref": "main"},
        timeout=20,
    )
    if r_disp.status_code not in (200, 204):
        raise RuntimeError(f"Errore dispatch: {r_disp.status_code} {r_disp.text}")

    run_id = None
    for _ in range(18):
        time.sleep(5)
        try:
            runs = requests.get(
                f"https://api.github.com/repos/{FULL_REPO}/actions/runs?per_page=5",
                headers=headers(),
                timeout=20,
            ).json().get("workflow_runs", [])
            for r in runs:
                if r["id"] not in before_ids:
                    run_id = r["id"]
                    break
            if run_id:
                break
        except Exception:
            pass

    if not run_id:
        raise RuntimeError("Workflow run immobiliare-giancani-app non trovato.")

    print(f"WAIT | Workflow run #{run_id} avviato per Immobiliare Giancani App...")
    run_url = f"https://api.github.com/repos/{FULL_REPO}/actions/runs/{run_id}"
    conclusion = None
    info = {}
    for _ in range(40):
        try:
            info = requests.get(run_url, headers=headers(), timeout=20).json()
            if info.get("status") == "completed":
                conclusion = info.get("conclusion")
                break
        except Exception:
            pass
        time.sleep(15)

    if conclusion != "success":
        raise RuntimeError(f"Build Immobiliare Giancani App fallita: {conclusion} ({info.get('html_url')})")
    print(f"OK | Build Immobiliare Giancani App completata e inviata su Telegram! ({info.get('html_url')})")


if __name__ == "__main__":
    main()
