## Backend API (Map Retrieval v1)

Read-only APIs for mobile map bootstrap.

### Environment

- `PORT` (optional, default: `3001`)
- `MONGODB_URI` (optional, default: `mongodb://localhost:27017`)
- `MONGODB_DB_NAME` (optional, default: `indoor_navigation`)
- `SEED_DB_ON_STARTUP` (optional, set `true` to seed tiny demo data at startup)

### Run

```bash
npm run build --workspace=apps/backend
npm run start --workspace=apps/backend
```

To seed a tiny hardcoded dataset:

```bash
npm run seed:tiny --workspace=apps/backend
```

### Endpoints

- `GET /health`
- `GET /api/buildings`
- `GET /api/buildings/:buildingId/floors`
- `GET /api/floors/:floorId/map-base`
- `GET /api/floors/:floorId/pois`
- `GET /api/floors/:floorId/map`

The `map` endpoint returns the editor-style `FloorMap` payload, including nodes, edges, walls, rooms, and POIs. Any node may carry a `hasQr` flag marking that a scannable QR sticker is placed at it.

### Collection Assumptions

The API currently reads these MongoDB collections:

- `buildings`
- `floors`
- `nodes`
- `edges`
- `pois`

It expects normalized documents with `id` fields used as cross-collection references (`buildingId`, `floorId`, `nodeId`, etc.).

### Seeded IDs (tiny demo)

- Building: `bldg-hq`
- Floor: `floor-hq-1`
- Nodes: `n-1 ... n-8`
- Edges: `e-1 ... e-8`
- POIs: `poi-reception`, `poi-cafe`, `poi-room-101`

`/api/floors/:floorId/anchors` is kept active and returns an empty `anchors` array for the tiny seed.

### Error Shape

All endpoint errors return:

```json
{
  "error": {
    "code": "BAD_REQUEST | NOT_FOUND | INTERNAL_ERROR",
    "message": "..."
  }
}
```

## Postman API Checks

Import these files into Postman:

- [apps/backend/postman/indoor-navigation.api-checks.postman_collection.json](apps/backend/postman/indoor-navigation.api-checks.postman_collection.json)
- [apps/backend/postman/indoor-navigation.local.postman_environment.json](apps/backend/postman/indoor-navigation.local.postman_environment.json)

Recommended run order:

1. Seed tiny data: `npm run seed:tiny --workspace=apps/backend`
2. Start backend: `npm run build --workspace=apps/backend` then `npm run start --workspace=apps/backend`
3. In Postman, select the `Indoor Navigation Local` environment.
4. Run the full collection `Indoor Navigation API Checks`.

What the checks validate:

- Health endpoint response
- Buildings/floors/map-base/pois/anchors payload shape
- Tiny seed counts (8 nodes, 8 edges, 3 POIs, 0 anchors)
- Edge-node referential integrity in map-base payload
- Negative case: unknown floor map-base returns `404` with `NOT_FOUND`
