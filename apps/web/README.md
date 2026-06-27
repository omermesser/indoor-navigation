# 💻 Indoor Map Editor & Dashboard (Web)

A web dashboard and editor for managing buildings, floor plans, and navigation QR codes. Built with React, TypeScript, Vite, and CSS.

---

## 🌟 Key Capabilities

* **Map & Floor Management**: Dashboard to create new buildings, define floor levels, and draw floor plans.
* **QR Sticker Sharing**: Generate and export QR code stickers for specific map locations, allowing visitors to scan and instantly load the correct building and floor.

---

## 🚀 Running in Development

Start the Vite dev server (usually available at `http://localhost:5173`):

```bash
npm run dev
```

---

## 🛠️ Environment Configuration (`.env`)

To connect the Web Editor to your local or remote backend API, create a `.env` file in `apps/web/`:

```env
# Backend API URL (Default fallback in code: http://localhost:3001)
VITE_API_BASE_URL=http://localhost:3001
```

### Network Testing Across Other Computers / Mobile Browsers (Dev Mode)
If accessing Vite's dev server from another computer on your network:
1. Start Vite with the host flag: `vite --host`
2. Set `VITE_API_BASE_URL` in `apps/web/.env` to your host computer's LAN IP (e.g., `http://192.168.1.50:3001`) so the client browser knows where to send API requests.
3. **Important CORS Setup:** You MUST also set `WEB_ORIGIN=http://192.168.1.50:5173` in `apps/backend/.env` so the backend API accepts the cross-origin requests coming from the second computer!

---

## 📦 Production Build & Deployment

Compile optimized static HTML/JS/CSS assets into `dist/`:

```bash
npm run build
```
**Note on Unified Deployment:** When built for production without specifying `VITE_API_BASE_URL`, Axios automatically makes API calls using relative paths (`/api/...`). The **Express Backend (`apps/backend`)** automatically serves the `dist/` folder, enabling a single backend process to host both the API and the web app seamlessly!

---

## 🧠 Local-First Synchronization Engine (`useMapSync`)

To deliver zero-latency drawing mechanics, the editor runs on an **Optimistic UI + Sync Later** architecture:

1. **Instant Feedback**: Dragging nodes or drawing walls updates the canvas immediately without waiting for network round-trips.
2. **Virtual Waiting Room**: Newly spawned entities receive temporary IDs (`node_temp_123`) until the backend assigns permanent MongoDB ObjectIds.
3. **Smart Dependency Resolution**: If drawing an edge between two unsaved nodes, the edge intelligently defers network transmission until parent nodes finish persisting.
4. **Debounced Movement**: Drag operations batch position updates over a 400ms window to eliminate server spam.
5. **Air-Tight Zombie Cleanup**: Deleting an entity while its creation request is in-flight triggers an automatic post-creation deletion to ensure database cleanliness.
