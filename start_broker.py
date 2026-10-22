"""Generate a local Mosquitto configuration, then run the installed broker."""
import os
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).parent
config = dict(line.split("=", 1) for line in (root / ".env").read_text().splitlines()
              if "=" in line and not line.startswith("#"))
binary = shutil.which("mosquitto") or str(Path(os.environ.get("PROGRAMFILES", "C:/Program Files")) / "mosquitto/mosquitto.exe")
if not Path(binary).is_file():
    sys.exit("Mosquitto belum terpasang. Unduh installer Windows: https://mosquitto.org/download/ lalu jalankan lagi.")
passwd = Path(binary).with_name("mosquitto_passwd.exe")
if not passwd.is_file():
    sys.exit("mosquitto_passwd.exe tidak ditemukan. Pasang Mosquitto beserta utility-nya.")
password_file = root / "mosquitto.passwd"
subprocess.run([str(passwd), "-b", "-c", str(password_file), config["MQTT_USERNAME"], config["MQTT_PASSWORD"]], check=True)
acl = root / "mosquitto.acl"
acl.write_text(f'user {config["MQTT_USERNAME"]}\ntopic readwrite {config["MQTT_PREFIX"]}/#\n')
broker_config = root / "mosquitto.conf"
broker_config.write_text(
    f'listener {config["MQTT_PORT"]} 0.0.0.0\nallow_anonymous false\n'
    f'password_file {password_file.as_posix()}\nacl_file {acl.as_posix()}\n'
    'persistence false\nconnection_messages true\nlog_dest stdout\n', encoding="utf-8")
print("Broker MQTT lokal berjalan. Biarkan terminal ini terbuka. Ctrl+C untuk berhenti.", flush=True)
try:
    subprocess.run([binary, "-c", str(broker_config), "-v"], check=True)
except KeyboardInterrupt:
    pass
