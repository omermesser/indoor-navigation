# Indoor Map Editor (Web)

The web editor is the command center for building and managing indoor maps. It's built for speed and reliability using a "Local-First, Sync-Later" approach.

## 🧠 How Data Flows

We use a custom synchronization engine (`useMapSync`) that keeps the UI fast while ensuring the backend stays consistent.

### 1. The "Optimistic" UI
When you move a node or draw a wall, the change happens **instantly** in the browser. We don't wait for the server to say "OK" before showing you the result.

### 2. The Waiting Room (`pendingCreates`)
New entities (Nodes, Edges, etc.) are born with a temporary ID (e.g., `node_123-temp`). They hang out in a virtual "Waiting Room" until the backend gives them a permanent MongoDB ID.

### 3. Smart Dependencies (The "Edge" Case)
Edges are smart. If you draw an Edge between two brand-new Nodes, the Edge will **wait** for the Nodes to finish saving and get their real IDs before it even tries to talk to the server. No more "Foreign Key" errors!

### 4. Patient Updates (Debouncing)
When you drag a node, we don't spam the server with 60 requests per second. We wait for a brief pause in movement (400ms) before sending the final position.

### 5. Air-Tight Deletions (Zombie Cleanup)
If you delete an entity while its creation is still "in-flight," we don't just forget about it. We wait for the server to finish creating it, grab the brand-new ID, and **immediately fire a follow-up delete**. This ensures the database stays clean and "Zombies" never haunt your refresh.

## 🛠 Tech Stack
- **Frontend**: React + Vite + Vanilla CSS
- **State**: Context API for UI state + Custom Hook for Sync logic
- **Communication**: Axios + Zod for type-safe API calls
