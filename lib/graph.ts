import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import type { GraphEdge, GraphNode } from "./types";

export interface PositionedNode extends SimulationNodeDatum {
  id: string;
  data: GraphNode;
  radius: number;
  color: string;
}

export interface PositionedEdge extends SimulationLinkDatum<PositionedNode> {
  source: string | PositionedNode;
  target: string | PositionedNode;
  data: GraphEdge;
}

const PALETTE = ["#F5A623", "#6C63FF", "#22C7A0", "#E5484D", "#3B82F6", "#EC4899"];

function colorForTag(tag: string | undefined): string {
  if (!tag) return "#8B8B8B";
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = (hash * 31 + tag.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

/**
 * Run a D3 force simulation to convergence and return positioned nodes/edges.
 */
export function layoutGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  width: number,
  height: number,
  iterations = 200,
): { nodes: PositionedNode[]; edges: PositionedEdge[] } {
  if (nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  // Edge count per node — drives node radius.
  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }

  const simNodes: PositionedNode[] = nodes.map((n) => ({
    id: n.id,
    data: n,
    radius: 10 + Math.min(20, (degree.get(n.id) ?? 0) * 2),
    color: colorForTag(n.tags[0]),
  }));

  const simEdges: PositionedEdge[] = edges
    .filter((e) => simNodes.some((n) => n.id === e.source) && simNodes.some((n) => n.id === e.target))
    .map((e) => ({ source: e.source, target: e.target, data: e }));

  const sim = forceSimulation<PositionedNode>(simNodes)
    .force(
      "link",
      forceLink<PositionedNode, PositionedEdge>(simEdges)
        .id((d) => d.id)
        .distance((d) => 80 + (1 - d.data.strength) * 60)
        .strength((d) => Math.min(1, d.data.strength)),
    )
    .force("charge", forceManyBody().strength(-180))
    .force("center", forceCenter(width / 2, height / 2))
    .force("collide", forceCollide<PositionedNode>().radius((d) => d.radius + 6))
    .stop();

  for (let i = 0; i < iterations; i++) sim.tick();

  return { nodes: simNodes, edges: simEdges };
}
