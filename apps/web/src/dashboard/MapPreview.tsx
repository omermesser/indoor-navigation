import {
  getEdgeStrokeColor,
  getNodeFillColor,
  getRoomFillColor,
  getRoomStrokeColor,
  getWallStrokeColor,
} from "../editor/constants/colors";

type Point = [number, number];
// [x, y, kind] where kind is 0 = point, 1 = poi, 2 = portal.
type Node = [number, number, number];

type MapPreviewProps = {
  nodes: Node[];
  edges: [number, number][];
  walls: Point[][];
  rooms: Point[][];
};

// 16:9 drawing space; the plan is fit inside with this much padding.
const VIEW_W = 160;
const VIEW_H = 90;
const PADDING = 14;

// A tiny floor-plan "fingerprint" drawn with the editor's exact colors (from
// colors.ts) and matching shapes: points are dark-teal dots, portals sky
// diamonds (connectors), POIs emerald triangles (landmarks) on top. Auto-fit
// (aspect-preserving, centered) into the banner; coords are floor pixels.
export const MapPreview = ({ nodes, edges, walls, rooms }: MapPreviewProps) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const extend = ([x, y]: Point) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  nodes.forEach((n) => extend([n[0], n[1]]));
  walls.forEach((w) => w.forEach(extend));
  rooms.forEach((r) => r.forEach(extend));

  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const scale = Math.min(
    (VIEW_W - PADDING * 2) / spanX,
    (VIEW_H - PADDING * 2) / spanY,
  );
  const offsetX = (VIEW_W - spanX * scale) / 2;
  const offsetY = (VIEW_H - spanY * scale) / 2;
  const project = ([x, y]: Point): Point => [
    offsetX + (x - minX) * scale,
    offsetY + (y - minY) * scale,
  ];
  const toPathPoints = (pts: Point[]) =>
    pts.map((p) => project(p).join(",")).join(" ");

  const points = nodes.map((n) => project([n[0], n[1]]));

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      aria-hidden="true"
    >
      {/* Rooms (filled) */}
      <g>
        {rooms.map((room, i) => (
          <polygon
            key={i}
            points={toPathPoints(room)}
            fill={getRoomFillColor(false)}
            stroke={getRoomStrokeColor(false)}
            strokeWidth={1}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {/* Walls (stroked) */}
      <g>
        {walls.map((wall, i) => (
          <polyline
            key={i}
            points={toPathPoints(wall)}
            fill="none"
            stroke={getWallStrokeColor(false)}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {/* Edges */}
      <g>
        {edges.map(([a, b], i) => {
          const p = points[a];
          const q = points[b];
          if (!p || !q) return null;
          return (
            <line
              key={i}
              x1={p[0]}
              y1={p[1]}
              x2={q[0]}
              y2={q[1]}
              stroke={getEdgeStrokeColor(false)}
              strokeWidth={1.2}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </g>
      {/* Points: small dark dots. */}
      <g>
        {points.map(([x, y], i) =>
          nodes[i][2] === 0 ? (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={1.3}
              fill={getNodeFillColor(false, false, "point")}
              stroke="#ffffff"
              strokeWidth={0.5}
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
      </g>
      {/* Portals: sky diamonds (connectors). */}
      <g>
        {points.map(([x, y], i) =>
          nodes[i][2] === 2 ? (
            <polygon
              key={i}
              points={`${x},${y - 2.6} ${x + 2.6},${y} ${x},${y + 2.6} ${x - 2.6},${y}`}
              fill={getNodeFillColor(false, false, "portal")}
              stroke="#ffffff"
              strokeWidth={0.7}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
      </g>
      {/* POIs: emerald triangles (apex up), on top. */}
      <g>
        {points.map(([x, y], i) =>
          nodes[i][2] === 1 ? (
            <polygon
              key={i}
              points={`${x},${y - 2.8} ${x + 2.8},${y + 2.8} ${x - 2.8},${y + 2.8}`}
              fill={getNodeFillColor(false, false, "poi")}
              stroke="#ffffff"
              strokeWidth={0.7}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
      </g>
    </svg>
  );
};

// Shown when a map has no geometry yet, while previews are loading, or on error —
// so every card's banner still reads as a map.
export const MapPreviewFallback = () => (
  <span
    className="material-symbols-outlined text-[34px] text-brand-300"
    aria-hidden="true"
  >
    map
  </span>
);
