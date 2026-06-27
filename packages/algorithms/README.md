# 🧭 @indoor/algorithms

Shared graph routing algorithms and step-by-step turn direction generators used by the web and mobile apps.

---

## 🌟 What This Package Contains

* **Shortest Path Routing (`dijkstra.ts`)**: Computes navigation routes across multiple building floors (elevators, stairs, escalators).
* **Step-by-Step Directions (`instructions.ts`)**: Translates coordinate paths into readable turn instructions (e.g., *"Turn left"*, *"Take elevator to Floor 3"*).

---

## 🚀 Building & Development

Whenever algorithm logic or routing weights are modified, compile the TypeScript bundle:

```bash
npm run build
```

---

## 📥 Consumption in Workspaces

```typescript
import { findShortestPath, generateRouteInstructions } from "@indoor/algorithms";
```
