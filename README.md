# SmartDoor — Node.js

A web-based SmartDoor system developed by Hasna Tya Muthya (24051204180). The application provides RFID-based access management with separate admin and user dashboards, card registration, access history, user management, and device configuration. The backend uses Node.js 24+, SQLite, and MQTT to communicate with an ESP32-based door access prototype.

## 1. Situation

Traditional door access systems often require manual access management and provide limited visibility into access activities. SmartDoor addresses this by integrating RFID-based authentication with a web application for managing users, access cards, and door activity.

The system combines a web-based management interface with an ESP32 microcontroller, RC522 RFID reader, and SG90 servo motor. MQTT is used as the communication protocol between the Node.js backend and the hardware device.

The application provides separate access for administrators and regular users, allowing centralized device and card management while maintaining user-specific access history.

## 2. Task & Action

The project implements several main components:

### A. Web Application & User Management

- Developed the web interface based on the provided Figma design.
- Implemented login and authentication for administrators and users.
- Created separate admin and user dashboards.
- Added user registration and web account management.
- Implemented session-based access and role authorization.
- Stored account passwords as hashes in SQLite.

### B. RFID Card Management

- Implemented RFID card registration using the RC522 reader.
- Added manual UID registration and simulation for environments without hardware.
- Developed RFID management features, including search, filtering, editing, blocking, and card reactivation.
- Supported card ownership assignment to web accounts.
- Maintained access history independently when a card changes ownership.

### C. Backend & Database

- Built the backend using Node.js 24+.
- Implemented HTTP API, authentication, authorization, and static asset serving.
- Used SQLite for persistent application data.
- Implemented safe migration of the previous database into `data/door.db`.
- Added password hashing, event logging, and database migration handling.

### D. MQTT & ESP32 Integration

- Integrated MQTT communication using `mqtt.js`.
- Implemented access requests and card enrollment communication between the backend and ESP32.
- Configured Mosquitto as the local MQTT broker.
- Added a broker launcher using `start_broker.py`, including ACL configuration based on environment variables.
- Implemented device connection settings through the web application.
- Added heartbeat monitoring to detect device connectivity.

### E. Testing & Validation

- Created automated Node.js tests using a temporary database.
- Tested authentication, authorization, RFID management, database migration, MQTT events, enrollment sessions, and account isolation.
- Prepared desktop and mobile browser screenshots using dedicated test data.

## 3. Measurable Impact

The project provides an integrated web-based interface for managing RFID access and monitoring device activity.

### Implemented Capabilities

- Separate administrator and user dashboards.
- User account and RFID card management.
- Manual UID registration and hardware-based enrollment.
- Card blocking, reactivation, and ownership management.
- Access history with user-specific data isolation.
- MQTT communication between Node.js and ESP32.
- Device connection configuration and heartbeat monitoring.
- Persistent storage using SQLite.

### Verification Results

| Verification | Result |
|---|---|
| Node.js automated tests | 7 tests passed |
| C++ door logic tests | Passed |
| Admin and user workflows | Tested |
| Browser layout at 440px | Tested |
| Login and logout | Passed |
| Migrated database inspection | 0 cards, 1 log |
| MQTT physical hardware transport | Not yet verified |
| Complete Arduino compilation and upload | Not yet verified |
| ESP32 connection during verification | Offline |

The automated tests cover database migration, UID and password validation, blocked cards, event deduplication, retained MQTT messages, enrollment sessions, login and logout, request origin validation, access log filtering, and account isolation during card ownership changes.

The application uses a 16-second heartbeat timeout to identify an offline device. An offline status does not indicate that the door is locked, and the servo status represents a commanded position rather than independently verified physical movement.

The prototype uses RFID UID authentication and an SG90 servo motor. Physical device calibration and hardware validation are still required before practical deployment.

## 4. How to Run

### Prerequisites

- Node.js 24 or later.
- npm.
- Mosquitto MQTT Broker.
- `mosquitto_passwd.exe` utility for broker ACL setup.
- Python for the existing broker launcher.
- ESP32 and RC522 RFID hardware for physical testing.

### Step 1 – Navigate to the Project

```powershell
cd C:\1.ace.worktrees\iot\smartdoor-web
```

### Step 2 – Configure Environment Variables

For a new installation, copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables, including:

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- MQTT broker connection settings.

Do not commit or share the actual `.env` file or production credentials.

The first administrator account is created during application startup. Subsequent login information is stored securely as password hashes in SQLite.

### Step 3 – Install Dependencies

```powershell
npm install
```

### Step 4 – Start the Application

```powershell
npm start
```

Open the application in your browser:

[http://localhost:3001](http://localhost:3001)

### Step 5 – Start the MQTT Broker

Make sure Mosquitto is installed. Open a separate terminal in the project directory:

```powershell
cd C:\1.ace.worktrees\iot\smartdoor-web
python .\start_broker.py
```

The launcher uses the `.env` configuration to generate ACL settings and start the local Mosquitto broker. The broker is not started automatically by the web application.

Stop the previous Python backend before connecting the Node.js backend to the same MQTT topic prefix to avoid conflicting responses from different access whitelists.

### Step 6 – Configure ESP32

The firmware is located at:

`firmware/SmartDoor/SmartDoor.ino`

Configure the Wi-Fi and MQTT credentials in `config.h`.

Make sure the MQTT prefix, username, and password match the broker configuration.

For ESP32 connectivity, use the laptop's LAN IPv4 address as `MQTT_HOST`, not `localhost`. The web application can still use localhost when the broker runs on the same computer.

### Step 7 – Manage Devices and RFID Cards

After starting the application:

1. Log in as administrator.
2. Open **Tambah Pengguna** to register a card owner.
3. Create a web account if the user needs to access the application.
4. Use **Tambahkan Kartu** when the ESP32 is online and the door is closed and locked.
5. Present the RFID card to the RC522 reader and confirm **Simpan kartu**.
6. If hardware is unavailable, use manual UID registration and simulation.
7. Manage registered cards through **Manajemen RFID**.

Regular users can log in using accounts created by the administrator and view only their own cards and access history.

### Step 8 – Run Automated Tests

```powershell
npm test
```

The tests use a temporary database and do not modify the active application database.

## Project Structure

```text
server.js              HTTP API, authentication, authorization, static assets
store.js               SQLite, migrations, password hashing, access logs
mqtt.js                Access protocol and ESP32 enrollment
public/                HTML, CSS, JavaScript, Figma assets and local fonts
data/door.db           Operational database (ignored by Git)
firmware/SmartDoor/    ESP32 firmware and door control logic
start_broker.py        Mosquitto broker launcher
docs/PRD.md            Latest product requirements and API documentation
tests/                 Node.js tests using a temporary database
```

## Additional Documentation

- [Product Requirements Document](https://github.com/hasnatya/smartdoor/blob/main/docs/PRD.md)
- Previous wiring documentation and project notes are available in `../README.md` and `../RESUME_LENGKAP_SMART_DOOR_RFID.md`. The Python web backend described there is retained as an archive.

**Project:** SmartDoor — Node.js

**Developer:** Hasna Tya Muthya

**Student ID:** 24051204180
