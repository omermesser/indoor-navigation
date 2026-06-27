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
  BuildingPreview,
  BuildingPreviewsResponse,
  FloorsResponse,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  AuthUser,
  MeResponse,
  ApiErrorPayload,
} from "@indoor/map-types";
type FloorInput = Omit<Floor, "id" | "buildingId">;
// The owner is taken from the authenticated session server-side, so callers
// only supply the descriptive fields.
type BuildingInput = Omit<Building, "id" | "ownerId">;

const baseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://localhost:3001" : "");

// withCredentials lets the browser store the httpOnly auth cookie from the
// login/register Set-Cookie response and send it on every subsequent request.
const axiosInstance = axios.create({
  baseURL: baseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/** Extracts the API error code (if any) from a failed axios request. */
export function getApiErrorCode(
  error: unknown,
): ApiErrorPayload["error"]["code"] | undefined {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorPayload | undefined;
    return data?.error?.code;
  }
  return undefined;
}

export const api = {
  // Auth
  login: async (req: LoginRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post<AuthResponse>("/api/auth/login", req);
    return res.data;
  },
  register: async (req: RegisterRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post<AuthResponse>(
      "/api/auth/register",
      req,
    );
    return res.data;
  },
  fetchMe: async (): Promise<AuthUser> => {
    const res = await axiosInstance.get<MeResponse>("/api/auth/me");
    return res.data.user;
  },
  logout: async (): Promise<void> => {
    await axiosInstance.post("/api/auth/logout");
  },

  // Buildings & floors
  fetchBuildings: async (): Promise<Building[]> => {
    const res = await axiosInstance.get<BuildingsResponse>("/api/buildings");
    return res.data.buildings;
  },
  // Buildings owned by the current user (powers the dashboard).
  fetchMyBuildings: async (): Promise<Building[]> => {
    const res =
      await axiosInstance.get<BuildingsResponse>("/api/buildings/mine");
    return res.data.buildings;
  },
  // Lightweight graph previews for the dashboard cards (one request, all maps).
  fetchMyBuildingPreviews: async (): Promise<BuildingPreview[]> => {
    const res = await axiosInstance.get<BuildingPreviewsResponse>(
      "/api/buildings/mine/previews",
    );
    return res.data.previews;
  },
  createBuilding: async (input: BuildingInput): Promise<Building> => {
    const res = await axiosInstance.post<Building>("/api/buildings", input);
    return res.data;
  },
  updateBuilding: async (
    buildingId: string,
    patch: Partial<BuildingInput>,
  ): Promise<Building> => {
    const res = await axiosInstance.put<Building>(
      `/api/buildings/${encodeURIComponent(buildingId)}`,
      patch,
    );
    return res.data;
  },
  deleteBuilding: async (buildingId: string): Promise<void> => {
    await axiosInstance.delete(
      `/api/buildings/${encodeURIComponent(buildingId)}`,
    );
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
