import axios from "axios";
import type {
  ID,
  MapEdge,
  MapNode,
  Room,
  Wall,
  FloorMap,
  Building,
  Floor,
  BuildingsResponse,
  FloorsResponse,
} from "@indoor/map-types";

type FloorInput = Omit<Floor, "id" | "buildingId">;

const baseUrl = "http://localhost:3001";

const axiosInstance = axios.create({
  baseURL: baseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {
  // Buildings & floors
  fetchBuildings: async (): Promise<Building[]> => {
    const res = await axiosInstance.get<BuildingsResponse>("/api/buildings");
    return res.data.buildings;
  },
  fetchFloors: async (buildingId: string): Promise<Floor[]> => {
    const res = await axiosInstance.get<FloorsResponse>(
      `/api/buildings/${encodeURIComponent(buildingId)}/floors`,
    );
    return res.data.floors;
  },
  createFloor: async (buildingId: string, floor: FloorInput) => {
    const res = await axiosInstance.post<Floor>(
      `/api/buildings/${encodeURIComponent(buildingId)}/floors`,
      floor,
    );
    return res.data;
  },
  updateFloor: async (floorId: string, patch: Partial<FloorInput>) => {
    const res = await axiosInstance.put<Floor>(
      `/api/floors/${encodeURIComponent(floorId)}`,
      patch,
    );
    return res.data;
  },
  deleteFloor: async (floorId: string) => {
    await axiosInstance.delete(`/api/floors/${encodeURIComponent(floorId)}`);
  },

  // Fetch full map
  fetchFloorMap: async (floorId: string) => {
    const res = await axiosInstance.get<FloorMap>(
      `/api/floors/${encodeURIComponent(floorId)}/map`,
    );
    return res.data;
  },

  // Nodes
  createNode: async (floorId: string, node: MapNode) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, floorId: _, ...payload } = node;
    const res = await axiosInstance.post<MapNode>(
      `/api/floors/${encodeURIComponent(floorId)}/nodes`,
      payload,
    );
    return res.data;
  },
  updateNode: async (node: MapNode) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, floorId, ...payload } = node;
    const res = await axiosInstance.put<MapNode>(
      `/api/nodes/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data;
  },
  deleteNode: async (nodeId: ID) => {
    await axiosInstance.delete(`/api/nodes/${encodeURIComponent(nodeId)}`);
  },

  // Edges
  createEdge: async (floorId: string, edge: MapEdge) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, distanceMeters, ...payload } = edge;
    const res = await axiosInstance.post<MapEdge>(
      `/api/floors/${encodeURIComponent(floorId)}/edges`,
      payload,
    );
    return res.data;
  },
  updateEdge: async (edge: MapEdge) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, distanceMeters, fromNodeId, toNodeId, floorId, ...payload } =
      edge;
    const res = await axiosInstance.put<MapEdge>(
      `/api/edges/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data;
  },
  deleteEdge: async (edgeId: ID) => {
    await axiosInstance.delete(`/api/edges/${encodeURIComponent(edgeId)}`);
  },

  // Walls
  createWall: async (floorId: string, wall: Wall) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, ...payload } = wall;
    const res = await axiosInstance.post<Wall>(
      `/api/floors/${encodeURIComponent(floorId)}/walls`,
      payload,
    );
    return res.data;
  },
  updateWall: async (wall: Wall) => {
    const { id, ...payload } = wall;
    const res = await axiosInstance.put<Wall>(
      `/api/walls/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data;
  },
  deleteWall: async (wallId: ID) => {
    await axiosInstance.delete(`/api/walls/${encodeURIComponent(wallId)}`);
  },

  // Rooms
  createRoom: async (floorId: string, room: Room) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, ...payload } = room;
    const res = await axiosInstance.post<Room>(
      `/api/floors/${encodeURIComponent(floorId)}/rooms`,
      payload,
    );
    return res.data;
  },
  updateRoom: async (room: Room) => {
    const { id, ...payload } = room;
    const res = await axiosInstance.put<Room>(
      `/api/rooms/${encodeURIComponent(id)}`,
      payload,
    );
    return res.data;
  },
  deleteRoom: async (roomId: ID) => {
    await axiosInstance.delete(`/api/rooms/${encodeURIComponent(roomId)}`);
  },
};
