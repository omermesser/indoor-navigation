# ⚙️ Indoor Navigation Backend API

The core REST API and data synchronization service powering both the **Web Map Editor** and the **Mobile Navigation App**. Built with Express, TypeScript, and MongoDB.

---

## 🌟 What This Service Does

1. **Map Retrieval**: Serves map graphs (nodes, edges, walls, rooms, POIs) to navigation clients.
2. **Web App Hosting**: Serves the built static files of the Web Map Editor with HTML routing fallback.
3. **Security & Permissions**:
   * **Public Read Endpoints**: Allows visitors to load building maps and navigate floors.
   * **Protected Mutations (`requireAuth`)**: Secures map creation and building editing behind JWT sessions.
   * **Ownership Check (`requireOwnership`)**: Ensures users can only modify map data they explicitly own.

---

## 🚀 Running in Development

Start the backend in development (watch) mode:

```bash
npm run dev
```

**Pair Testing Across PCs in Dev Mode:** If you start `npm run dev` on your main PC (e.g. `192.168.1.45`) and open the Vite web editor from a second PC on your network (`http://192.168.1.45:5173`), the browser sends a cross-origin request. You MUST manually update your backend `.env` file to authorize the second PC's browser:
```env
WEB_ORIGIN=http://192.168.1.45:5173
```

---

## 🛠️ Environment Configuration (`.env`)

Create a `.env` file in `apps/backend/` (or specify via shell environment):

```env
# Server Port (Default: 3001)
PORT=3001

# MongoDB Connection String
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=indoor_navigation

# Allowed Web Editor CORS Origin (Only required for split domain hosting)
WEB_ORIGIN=http://localhost:5173

# Demo Data Seeding (Optional)
SEED_DB_ON_STARTUP=false
```

### IP Resolution Note for Physical Device Testing
If physical mobile phones cannot connect to your backend:
1. Verify Windows Defender / OS Firewall allows incoming traffic on TCP Port `3001`.
2. Ensure your phone and PC are connected to the exact same Wi-Fi subnet.

---

## 📦 Production Build & Deployment

```bash
npm run build
npm run start
```

---

## 🗄️ Database Seeding

To populate MongoDB with our hardcoded demo building (Central Hospital) and sample floor plan:

```bash
npm run seed
```

---

## 📡 Key API Endpoints

### Public Read API (Mobile Client)
* `GET /health` — Service status check
* `GET /buildings` — List all available indoor navigation buildings
* `GET /buildings/:buildingId/floors` — List floors for a specific building
* `GET /floors/:floorId/map` — Get complete floor graph and POIs

### Protected Admin API (Web Editor)
* `POST /api/auth/login` | `logout` | `signup` — Authentication session management
* `GET /buildings/mine` — List buildings owned by the active user
* `POST /buildings` | `PUT /buildings/:id` | `DELETE /buildings/:id` — Building CRUD
* `POST /floors/:floorId/nodes` | `edges` | `walls` | `rooms` — Map graph mutation APIs


