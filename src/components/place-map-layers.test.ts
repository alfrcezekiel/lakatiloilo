import type { Map as MapboxMap } from "mapbox-gl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { drawRouteLine, drawTrafficLines, removeRouteLine, removeTrafficLines } from "./place-map-layers";
import { ROUTE_LAYERS, ROUTE_SOURCE, TRAFFIC_LAYER, TRAFFIC_SOURCE } from "./place-map-parts";

// The map's own lines (ticket 159; bright at night since 181), on a pretend
// map that keeps its sources and layers in order.
type Layer = { id: string; slot?: string; paint?: Record<string, unknown> };
let sources: Map<string, { setData: ReturnType<typeof vi.fn> }>;
let layers: Layer[];
let map: MapboxMap;

beforeEach(() => {
  sources = new Map();
  layers = [];
  map = {
    getSource: (id: string) => sources.get(id),
    addSource: (id: string) => {
      if (sources.has(id)) throw new Error(`source ${id} twice`);
      sources.set(id, { setData: vi.fn() });
    },
    removeSource: (id: string) => sources.delete(id),
    getLayer: (id: string) => layers.find((layer) => layer.id === id),
    addLayer: (layer: Layer, before?: string) => {
      if (layers.some(({ id }) => id === layer.id)) throw new Error(`layer ${layer.id} twice`);
      layers.splice(before ? layers.findIndex(({ id }) => id === before) : layers.length, 0, layer);
    },
    removeLayer: (id: string) => {
      layers = layers.filter((layer) => layer.id !== id);
    },
  } as unknown as MapboxMap;
});

const line = { type: "LineString" as const, coordinates: [[122.1, 10.7], [122.2, 10.8]] as [number, number][] };
const ids = () => layers.map(({ id }) => id);

describe("the map's own lines", () => {
  it("the route stays on top of the traffic, whichever came first", () => {
    drawRouteLine(map, line);
    drawTrafficLines(map);
    expect(ids()).toEqual([TRAFFIC_LAYER, ...ROUTE_LAYERS]);

    removeTrafficLines(map);
    removeRouteLine(map);
    drawTrafficLines(map);
    drawRouteLine(map, line);
    expect(ids()).toEqual([TRAFFIC_LAYER, ...ROUTE_LAYERS]);
  });

  it("stay bright at night, over the roads and under the names", () => {
    drawTrafficLines(map);
    drawRouteLine(map, line);

    for (const layer of layers) {
      expect(layer.slot).toBe("middle");
      expect(layer.paint?.["line-emissive-strength"]).toBe(1);
    }
  });

  it("a new route updates the line instead of adding another", () => {
    drawRouteLine(map, line);
    drawRouteLine(map, line);

    expect(sources.get(ROUTE_SOURCE)?.setData).toHaveBeenCalledWith(expect.objectContaining({ geometry: line }));
    expect(ids()).toEqual([...ROUTE_LAYERS]);
  });

  it("drawing the traffic twice adds it once", () => {
    drawTrafficLines(map);
    drawTrafficLines(map);

    expect(ids()).toEqual([TRAFFIC_LAYER]);
  });

  it("removing leaves nothing behind, and is safe when there is nothing", () => {
    drawTrafficLines(map);
    drawRouteLine(map, line);

    for (let i = 0; i < 2; i++) {
      removeTrafficLines(map);
      removeRouteLine(map);
    }

    expect(ids()).toEqual([]);
    expect([sources.has(ROUTE_SOURCE), sources.has(TRAFFIC_SOURCE)]).toEqual([false, false]);
  });
});
