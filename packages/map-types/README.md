# 📦 @indoor/map-types

Shared TypeScript types and Zod validation schemas used across the frontend apps and backend services.

---

## 🌟 What This Package Contains

* **Data Models**: TypeScript interfaces for buildings, floors, nodes, and map elements.
* **Validation Schemas**: Zod validation schemas for forms and API requests.
* **API Payloads**: Consistent request/response structures and error shapes for network requests.

---

## 🚀 Building & Development

This package is consumed by workspaces as a compiled TypeScript module. Whenever you update types or schemas, rebuild it:

```bash
npm run build
```

---

## 📥 Consumption in Workspaces

Import directly in `apps/web`, `apps/mobile`, or `apps/backend`:

```typescript
import { FloorMap, NodeKind, PoiCategory } from "@indoor/map-types";
```
