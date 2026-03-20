# 🧭 Indoor Navigation System — Project Skill Description

## 🧠 Overview

This project is an **Indoor Navigation System** designed to provide real-time navigation inside buildings without relying on GPS or external hardware (e.g., Bluetooth beacons).

Instead, the system uses:

- **QR codes for localization**
- **Graph-based pathfinding (nodes + edges)**
- **Custom-rendered maps based on floor plan images**

The system is built as a **TypeScript monorepo** with shared logic across multiple applications.

---

## 🎯 Core Idea

Traditional navigation systems rely on GPS, which does not work indoors.

This project solves that by:

1. **Placing QR codes** at known locations in a building
2. When scanned, the QR code maps the user to a **known graph node**
3. The system calculates the **shortest path** to a destination using graph algorithms
4. The path is rendered visually on top of a floor plan

---

## 🧩 System Architecture

The system is structured as a **monorepo** with two main layers:

### 1. Applications (`apps/`)

#### 📱 Mobile App (Expo / React Native)

- Used by end users for navigation
- Responsibilities:
  - Scan QR codes to determine location
  - Fetch map data from backend
  - Run pathfinding on the server
  - Render navigation paths on top of a map

#### 🌐 Web Editor (React + Vite)

- Used by administrators to create and manage maps
- Responsibilities:
  - Visually create **nodes and edges**
  - Assign metadata (rooms, POIs, etc.)
  - Manage QR anchors and map structure

#### 🖥 Backend (Node.js / Express)

- Provides API and persistence layer
- Responsibilities:
  - Store maps (nodes, edges, floors, buildings)
  - Serve map data to clients
  - Handle CRUD operations
  - Executes pathfinding algorithms for navigation
  - Optionally validate graph integrity

---

### 2. Shared Packages (`packages/`)

#### 📦 `map-types`

- Defines all core data structures:
  - Nodes, Edges, Floors, Buildings
  - Points of Interest (POIs)
  - QR Anchors
- Ensures **type consistency across all apps**

#### 📦 `algorithms`

- Contains graph and pathfinding logic:
  - Dijkstra / A\*
  - Graph traversal utilities
- Used by backend

#### 📦 (Optional) `utils`

- Shared helpers:
  - Coordinate transformations
  - Distance calculations
  - Scaling utilities

---

## 🗺 Data Model

The system represents indoor space as a **graph**:

- **Nodes** → positions in space (hallways, rooms, entrances)
- **Edges** → connections between nodes (walkable paths)
- **Weights** → distance between nodes

Additional entities:

- **POIs (Points of Interest)** → searchable locations
- **QR Anchors** → link physical QR codes to graph nodes
- **Floors & Buildings** → hierarchical map structure

---

## 📏 Coordinate System & Mapping

The system operates on:

- **Image coordinates (pixels)** for rendering
- Converted into **real-world distances (meters)**

Key principles:

- Each map has its own scale
- Pathfinding is performed in **meters**, not pixels
- Rendering converts results back into screen space

---

## 🧭 Navigation Flow

1. User scans a QR code
2. QR → mapped to a graph node
3. User selects a destination (POI)
4. System runs pathfinding (Dijkstra/A\*) on the backend
5. Shortest path is returned as a sequence of nodes
6. Path is rendered visually on the map

---

## 🔗 Multi-Floor / Multi-Map Support

- Each floor is a separate graph
- Floors are connected via **portals**:
  - stairs
  - elevators
  - entrances

This enables navigation across:

- multiple floors
- multiple buildings

---

## 🧠 Key Design Decisions

- **No external map SDKs** → full control over rendering and logic
- **Remote pathfinding on backend** → low computational stress on the client
- **Monorepo architecture** → shared logic across all platforms
- **Custom graph model** → flexible and scalable

---

## 🚀 Summary

This project is a **full-stack indoor navigation system** that combines:

- Computer science concepts (graphs, pathfinding)
- Frontend rendering (mobile + web)
- Backend data management and navigation
- Real-world spatial mapping

It is designed to be:

- Scalable
- Platform-independent
- Hardware-light (QR-based instead of sensors)
