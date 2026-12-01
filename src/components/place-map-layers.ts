import type { Map as MapboxMap } from "mapbox-gl";
import { ROUTE_LAYERS, ROUTE_SOURCE, TRAFFIC_LAYER, TRAFFIC_SOURCE } from "@/components/place-map-parts";
import { TRAFFIC_COLORS, type DirectionsRoute } from "@/lib/map-route";

// The place map's own lines: live traffic and the route (moved out of
// PlaceMap.tsx in the code review of 2026-11-30). They go in the "middle"
// slot: over the roads, under the names and the buildings. Style layers, so
// both are drawn again after every layer switch ("style.load"), the route
// on top. Full brightness whatever the map's lighting
// ("line-emissive-strength").

// Mapbox's live congestion lines, coloured green / amber / orange / red.
export function drawTrafficLines(m: MapboxMap) {
  if (m.getLayer(TRAFFIC_LAYER)) return;
  if (!m.getSource(TRAFFIC_SOURCE)) m.addSource(TRAFFIC_SOURCE, { type: "vector", url: "mapbox://mapbox.mapbox-traffic-v1" });
  m.addLayer(
    {
      id: TRAFFIC_LAYER,
      type: "line",
      slot: "middle",
      source: TRAFFIC_SOURCE,
      "source-layer": "traffic",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": [
          "match",
          ["get", "congestion"],
          "low",
          TRAFFIC_COLORS.low,
          "moderate",
          TRAFFIC_COLORS.moderate,
          "heavy",
          TRAFFIC_COLORS.heavy,
          "severe",
          TRAFFIC_COLORS.severe,
          "#94a3b8",
        ],
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 14, 3, 17, 6],
        "line-emissive-strength": 1,
      },
    },
    m.getLayer(ROUTE_LAYERS[0]) ? ROUTE_LAYERS[0] : undefined,
  );
}

export function removeTrafficLines(m: MapboxMap) {
  if (m.getLayer(TRAFFIC_LAYER)) m.removeLayer(TRAFFIC_LAYER);
  if (m.getSource(TRAFFIC_SOURCE)) m.removeSource(TRAFFIC_SOURCE);
}

// Draws (or redraws) the route: a dark casing under a bright line, so it
// stands out on streets and on satellite photos alike.
export function drawRouteLine(m: MapboxMap, geometry: DirectionsRoute["geometry"]) {
  const data = { type: "Feature" as const, properties: {}, geometry };
  const source = m.getSource(ROUTE_SOURCE);
  if (source && "setData" in source) {
    source.setData(data);
    return;
  }
  m.addSource(ROUTE_SOURCE, { type: "geojson", data });
  const join = { "line-join": "round" as const, "line-cap": "round" as const };
  m.addLayer({ id: ROUTE_LAYERS[0], type: "line", slot: "middle", source: ROUTE_SOURCE, layout: join, paint: { "line-color": "#1e3a8a", "line-width": 9, "line-opacity": 0.55, "line-emissive-strength": 1 } });
  m.addLayer({ id: ROUTE_LAYERS[1], type: "line", slot: "middle", source: ROUTE_SOURCE, layout: join, paint: { "line-color": "#3b82f6", "line-width": 5, "line-emissive-strength": 1 } });
}

export function removeRouteLine(m: MapboxMap) {
  ROUTE_LAYERS.forEach((id) => m.getLayer(id) && m.removeLayer(id));
  if (m.getSource(ROUTE_SOURCE)) m.removeSource(ROUTE_SOURCE);
}
