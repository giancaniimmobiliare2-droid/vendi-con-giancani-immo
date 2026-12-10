"""
Invia Vendi_Con_Giancani_Immo.apk al bot Telegram @AppVenditore_bot dopo che l'utente ha premuto /start.
Uso:
  python vendi_con_giancani_app/invia_su_appvenditore_bot.py --token "<BOT_TOKEN>"
"""
import argparse
import os
import sys
import requests

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_DIR = os.path.dirname(BASE_DIR)
APK_PATH = os.path.join(WORKSPACE_DIR, "Vendi_Con_Giancani_Immo.apk")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--token", default=os.getenv("TELEGRAM_VENDITORI_BOT_TOKEN", ""))
    parser.add_argument("--chat-id", default="")
    args = parser.parse_args()

    if not args.token:
        print("ERRORE: Specifica --token o TELEGRAM_VENDITORI_BOT_TOKEN", file=sys.stderr)
        sys.exit(1)
    if not os.path.exists(APK_PATH):
        print(f"ERRORE: APK non trovato in {APK_PATH}", file=sys.stderr)
        sys.exit(1)

    chat_ids = set()
    if args.chat_id:
        chat_ids.add(args.chat_id.strip())

    upd = requests.get(
        f"https://api.telegram.org/bot{args.token}/getUpdates", timeout=15
    ).json()
    for item in upd.get("result", []):
        msg = item.get("message") or item.get("edited_message") or {}
        if "chat" in msg and "id" in msg["chat"]:
            chat_ids.add(str(msg["chat"]["id"]))

    if not chat_ids:
        print("ATTESA: Premi /start su t.me/AppVenditore_bot e riprova.")
        sys.exit(2)

    caption = (
        "📱 Vendi Con Giancani Immo — v2026.12.10-b2 (APK Firmato)\n\n"
        "• Report Proprietari & Trasparenza Diretta\n"
        "• Fascicolo & Checklist 6 Documenti + Stanza DarIA + Incarico\n"
        "• Diretta Venditori 9:16 e 16:9\n\n"
        "— Immobiliare Giancani"
    )
    for cid in sorted(chat_ids):
        with open(APK_PATH, "rb") as f:
            resp = requests.post(
                f"https://api.telegram.org/bot{args.token}/sendDocument",
                data={"chat_id": cid, "caption": caption},
                files={"document": ("Vendi_Con_Giancani_Immo_v2026.12.10-b2.apk", f)},
                timeout=60,
            ).json()
        print(f"chat_id={cid} -> {resp}")


if __name__ == "__main__":
    main()
