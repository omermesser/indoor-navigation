# 🏛️ Indoor Navigation

An end-to-end, full-stack monorepo for creating, editing, and navigating multi-level indoor maps. Built with an offline-first mobile navigation app, a reactive web map editor, and a secured REST backend.

---

## 🏗️ Architecture

This project is structured as a monorepo powered by **npm workspaces** and **Turbo**:

```
indoor-navigation/
├── apps/
│   ├── web/           # 💻 Map Editor & Dashboard: React + Vite indoor map & building management
│   ├── mobile/        # 📱 Navigation Client: Expo + Skia navigation app
│   └── backend/       # ⚙️ Core API: Express + MongoDB REST service & auth engine
└── packages/
    ├── map-types/     # 📦 Shared data models, Zod schemas, and API contracts
    └── algorithms/    # 🧭 Shared Dijkstra routing & turn-by-turn instruction generator
```

---

## 🚀 Global Quick Start

### 1. Prerequisites

- **Node.js** (v24 recommended)
- **MongoDB** (Running locally on default port `27017` or via cloud URI)

### 2. Installation & Build

Install all workspace dependencies and compile project builds:

```bash
npm install
npm run build
```

### 3. Seed Demo Data

Populate your local MongoDB instance with our sample building map (Central Hospital):

```bash
npm run seed --workspace=apps/backend
```

### 4. Start Development Servers

You can start the core web and backend services in parallel:

```bash
npm run dev
```

_(Runs `apps/web` on `http://localhost:5173` and `apps/backend` on `http://localhost:3001`)_

To start the **Mobile App** (Expo), open a separate terminal:

```bash
npm run start --workspace=apps/mobile
```

---

## 📦 Production Unified Deployment (Single Server Mode)

The **Express Backend (`apps/backend`)** is configured to automatically detect, deploy, and serve the production static build of the **Web Map Editor (`apps/web/dist`)**.

To deploy the entire web platform as a unified full-stack server:

```bash
# 1. Compile production builds for shared packages, web editor, and backend
npm run build

# 2. Launch backend server (serves REST API + built Web App on port 3001)
npm run start --workspace=apps/backend
```

_(Now visiting `http://localhost:3001` serves the full React Web Editor with automated Single-Page-App routing!)_

---

## 🌐 Network Configuration & IP Resolution Guide

When running the platform across physical mobile devices, emulators, and local desktop browsers, configuring the correct backend API address is essential.

### Default Environments

- **Desktop Web Editor (`apps/web`)**: Runs on `http://localhost:5173` in development (connects to backend API at `http://localhost:3001`)
- **iOS Simulator (`apps/mobile`)**: Connects to `http://localhost:3001`
- **Android Emulator (`apps/mobile`)**: Automatically resolves `http://10.0.2.2:3001` (loopback to host PC)

### Physical Mobile Devices (Wi-Fi / LAN Testing)

To test the mobile app on a real phone scanning QR codes over Wi-Fi:

1. Find your computer's local IPv4 address (e.g., `192.168.1.45`).
2. Ensure your firewall allows traffic on port `3001`.
3. Start the **Mobile App** passing your machine's IP:

```bash
# Linux / macOS
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.45:3001 npm run start --workspace=apps/mobile

# Windows (PowerShell)
$env:EXPO_PUBLIC_API_BASE_URL="http://192.168.1.45:3001"; npm run start --workspace=apps/mobile
```

---

## 🛠️ Workspace Commands Reference

| Command                                 | Description                                                 |
| :-------------------------------------- | :---------------------------------------------------------- |
| `npm run dev`                           | Boots web editor and backend watch mode concurrently        |
| `npm run seed --workspace=apps/backend` | Seeds sample building, floor plan, POIs, and QR nodes       |
| `npm run build`                         | Compiles production builds for all apps and shared packages |

For detailed documentation, configuration options, and internal mechanics, check the individual README inside each workspace directory.
