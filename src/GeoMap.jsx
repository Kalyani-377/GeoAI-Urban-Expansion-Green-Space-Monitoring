import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { HYDERABAD_LOCALITIES } from "./localities";

const STUDY_BOUNDS = {
    west: 78.30,
    south: 17.30,
    east: 78.50,
    north: 17.50,
};

const STUDY_RECTANGLE = [
    [STUDY_BOUNDS.south, STUDY_BOUNDS.west],
    [STUDY_BOUNDS.north, STUDY_BOUNDS.east],
];

const PAN_MAX_BOUNDS = [
    [17.24, 78.24],
    [17.56, 78.56],
];

const DATASETS = {
    true2018: {
        name: "True Colour 2018",
        url: "/data/web/true_2018.png",
        type: "rgb",
        defaultOpacity: 1,
        legend: [
            { color: "#2d5a34", label: "Vegetation" },
            { color: "#9c856b", label: "Built-up / Bare soil" },
            { color: "#e5d5c3", label: "Bright rooftops / Concrete" },
            { color: "transparent", label: "Outside Study / NoData (Transparent)" },
        ],
    },
    true2025: {
        name: "True Colour 2025",
        url: "/data/web/true_2025.png",
        type: "rgb",
        defaultOpacity: 1,
        legend: [
            { color: "#2d5a34", label: "Vegetation" },
            { color: "#9c856b", label: "Built-up / Bare soil" },
            { color: "#e5d5c3", label: "Bright rooftops / Concrete" },
            { color: "transparent", label: "Outside Study / NoData (Transparent)" },
        ],
    },
    compare: {
        name: "Compare 2018 vs 2025",
        type: "compare",
        defaultOpacity: 1,
        legend: [
            { color: "#2d5a34", label: "2018 vs 2025 Vegetation" },
            { color: "#9c856b", label: "Built-up / Bare soil" },
            { color: "#e5d5c3", label: "New concrete / rooftops" },
        ],
    },
    ndvi2018: {
        name: "NDVI 2018",
        url: "/data/web/ndvi_2018.png",
        type: "ndviYear",
        defaultOpacity: 0.9,
        legend: [
            { color: "#3b82f6", label: "Water / Non-vegetated (< 0)" },
            { color: "#d6b88d", label: "Built-up / Bare (0–0.15)" },
            { color: "#a3e635", label: "Sparse vegetation (0.15–0.30)" },
            { color: "#22c55e", label: "Moderate vegetation (0.30–0.50)" },
            { color: "#15803d", label: "Dense vegetation (> 0.50)" },
            { color: "transparent", label: "NoData / Transparent" },
        ],
    },
    ndvi2025: {
        name: "NDVI 2025",
        url: "/data/web/ndvi_2025.png",
        type: "ndviYear",
        defaultOpacity: 0.9,
        legend: [
            { color: "#3b82f6", label: "Water / Non-vegetated (< 0)" },
            { color: "#d6b88d", label: "Built-up / Bare (0–0.15)" },
            { color: "#a3e635", label: "Sparse vegetation (0.15–0.30)" },
            { color: "#22c55e", label: "Moderate vegetation (0.30–0.50)" },
            { color: "#15803d", label: "Dense vegetation (> 0.50)" },
            { color: "transparent", label: "NoData / Transparent" },
        ],
    },
    ndviChange: {
        name: "NDVI Change 2018–2025",
        url: "/data/web/ndvi_change.png",
        type: "ndvi",
        defaultOpacity: 0.9,
        legend: [
            { color: "#ef4444", label: "NDVI decrease > 0.1" },
            { color: "#22c55e", label: "NDVI increase > 0.1" },
            { color: "#94a3b8", label: "Relatively little change (-0.1 to +0.1)" },
            { color: "transparent", label: "NoData / Excluded (Transparent)" },
        ],
    },
    ndbi2018: {
        name: "NDBI 2018",
        url: "/data/web/ndbi_2018.png",
        type: "ndbiYear",
        defaultOpacity: 0.9,
        legend: [
            { color: "#0ea5e9", label: "Water / Dense green (< -0.15)" },
            { color: "#64748b", label: "Mixed / Vegetated (-0.15–0.0)" },
            { color: "#f59e0b", label: "Moderate built-up / open (0.0–0.10)" },
            { color: "#ef4444", label: "High built-up / bare (> 0.10)" },
            { color: "transparent", label: "NoData / Transparent" },
        ],
    },
    ndbi2025: {
        name: "NDBI 2025",
        url: "/data/web/ndbi_2025.png",
        type: "ndbiYear",
        defaultOpacity: 0.9,
        legend: [
            { color: "#0ea5e9", label: "Water / Dense green (< -0.15)" },
            { color: "#64748b", label: "Mixed / Vegetated (-0.15–0.0)" },
            { color: "#f59e0b", label: "Moderate built-up / open (0.0–0.10)" },
            { color: "#ef4444", label: "High built-up / bare (> 0.10)" },
            { color: "transparent", label: "NoData / Transparent" },
        ],
    },
    landcover2018: {
        name: "Land Cover 2018",
        url: "/data/web/landcover_2018.png",
        type: "landcover",
        defaultOpacity: 0.9,
        legend: [
            { color: "#3b82f6", label: "Water (Class 0)" },
            { color: "#22c55e", label: "Vegetation (Class 1)" },
            { color: "#ef4444", label: "Built-up / Urban (Class 2)" },
            { color: "#eab308", label: "Bare / Open Land (Class 3)" },
        ],
    },
    landcover2025: {
        name: "Land Cover 2025",
        url: "/data/web/landcover_2025.png",
        type: "landcover",
        defaultOpacity: 0.9,
        legend: [
            { color: "#3b82f6", label: "Water (Class 0)" },
            { color: "#22c55e", label: "Vegetation (Class 1)" },
            { color: "#ef4444", label: "Built-up / Urban (Class 2)" },
            { color: "#eab308", label: "Bare / Open Land (Class 3)" },
        ],
    },
    hotspots: {
        name: "Potential Urban Expansion Hotspots",
        url: "/data/web/hotspots.png",
        type: "hotspots",
        defaultOpacity: 0.95,
        legend: [
            { color: "#e81cff", label: "Potential urban expansion hotspot" },
            { color: "transparent", label: "Non-hotspot / NoData (Transparent)" },
        ],
    },
};


function isInsideStudyBounds(lat, lon) {
    return (
        lat >= STUDY_BOUNDS.south &&
        lat <= STUDY_BOUNDS.north &&
        lon >= STUDY_BOUNDS.west &&
        lon <= STUDY_BOUNDS.east
    );
}

function parseCoordinates(input) {
    const match = input
        .trim()
        .match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!match) return null;
    const lat = Number.parseFloat(match[1]);
    const lon = Number.parseFloat(match[2]);
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
}

function clipPolygonAgainstEdge(points, insideFn, intersectFn) {
    if (!points.length) return [];
    const output = [];
    for (let i = 0; i < points.length; i++) {
        const curr = points[i];
        const prev = points[(i + points.length - 1) % points.length];
        const currIn = insideFn(curr);
        const prevIn = insideFn(prev);
        if (currIn) {
            if (!prevIn) output.push(intersectFn(prev, curr));
            output.push(curr);
        } else if (prevIn) {
            output.push(intersectFn(prev, curr));
        }
    }
    return output;
}

function intersectX(a, b, xEdge) {
    const t = (xEdge - a[1]) / (b[1] - a[1]);
    return [a[0] + t * (b[0] - a[0]), xEdge];
}

function intersectY(a, b, yEdge) {
    const t = (yEdge - a[0]) / (b[0] - a[0]);
    return [yEdge, a[1] + t * (b[1] - a[1])];
}

function buildClippedCircle(lat, lon, radiusKm, steps = 64) {
    const cosLat = Math.cos((lat * Math.PI) / 180);
    const ring = [];
    let wasClipped = false;

    for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * 2 * Math.PI;
        const pLat = lat + (radiusKm * Math.sin(angle)) / 110.57;
        const pLon = lon + (radiusKm * Math.cos(angle)) / (111.32 * cosLat);
        if (!isInsideStudyBounds(pLat, pLon)) wasClipped = true;
        ring.push([pLat, pLon]);
    }

    let clipped = clipPolygonAgainstEdge(
        ring,
        (p) => p[1] >= STUDY_BOUNDS.west,
        (a, b) => intersectX(a, b, STUDY_BOUNDS.west)
    );
    clipped = clipPolygonAgainstEdge(
        clipped,
        (p) => p[1] <= STUDY_BOUNDS.east,
        (a, b) => intersectX(a, b, STUDY_BOUNDS.east)
    );
    clipped = clipPolygonAgainstEdge(
        clipped,
        (p) => p[0] >= STUDY_BOUNDS.south,
        (a, b) => intersectY(a, b, STUDY_BOUNDS.south)
    );
    clipped = clipPolygonAgainstEdge(
        clipped,
        (p) => p[0] <= STUDY_BOUNDS.north,
        (a, b) => intersectY(a, b, STUDY_BOUNDS.north)
    );

    return { polygon: clipped, wasClipped };
}

function computeAreaChange(grid, lat, lon, radiusKm) {
    if (!grid) return null;

    const [[south, west], [north, east]] = grid.rasterBounds || grid.bounds;
    const { gridRows, gridCols, pixelAreaHa } = grid.utm;
    const cosLat = Math.cos((lat * Math.PI) / 180);

    let lossPixels = 0;
    let gainPixels = 0;
    let hotPixels = 0;
    let validPixels = 0;
    let ndviWeightedSum = 0;

    for (let r = 0; r < gridRows; r++) {
        const cellLat = north - ((r + 0.5) / gridRows) * (north - south);
        if (cellLat < STUDY_BOUNDS.south || cellLat > STUDY_BOUNDS.north) continue;
        const dLatKm = (cellLat - lat) * 110.57;
        if (Math.abs(dLatKm) > radiusKm + 0.15) continue;

        for (let c = 0; c < gridCols; c++) {
            const cellLon = west + ((c + 0.5) / gridCols) * (east - west);
            if (cellLon < STUDY_BOUNDS.west || cellLon > STUDY_BOUNDS.east) continue;
            const dLonKm = (cellLon - lon) * 111.32 * cosLat;
            if (Math.hypot(dLatKm, dLonKm) > radiusKm) continue;

            const idx = r * gridCols + c;
            const valid = grid.valid[idx];
            if (valid > 0) {
                validPixels += valid;
                lossPixels += grid.loss[idx];
                gainPixels += grid.gain[idx];
                ndviWeightedSum += (grid.ndviMeanScaled[idx] / 1000) * valid;
                hotPixels += grid.hot[idx];
            }
        }
    }

    if (validPixels === 0) {
        return { validPixels: 0 };
    }

    const analyzedHa = validPixels * pixelAreaHa;
    const vegLossHa = lossPixels * pixelAreaHa;
    const vegGainHa = gainPixels * pixelAreaHa;
    const hotspotHa = hotPixels * pixelAreaHa;

    return {
        validPixels,
        analyzedHa,
        vegLossHa,
        vegLossPct: (vegLossHa / analyzedHa) * 100,
        vegGainHa,
        vegGainPct: (vegGainHa / analyzedHa) * 100,
        hotspotHa,
        hotspotPct: (hotspotHa / analyzedHa) * 100,
        meanNdviChange: ndviWeightedSum / validPixels,
    };
}

function createMapInstance(container, onPickPoint, onHoverCoord) {
    const map = L.map(container, {
        preferCanvas: true,
        minZoom: 11,
        maxZoom: 17,
        maxBounds: PAN_MAX_BOUNDS,
        maxBoundsViscosity: 0.9,
    }).setView([17.4, 78.4], 12);

    map.createPane("rasterPane").style.zIndex = 410;
    map.createPane("rasterTopPane").style.zIndex = 415;
    const labelsPane = map.createPane("labelsPane");
    labelsPane.style.zIndex = 650;
    labelsPane.style.pointerEvents = "none";

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
        className: "geoai-basemap",
    }).addTo(map);

    L.control.scale({ imperial: false, metric: true }).addTo(map);

    // Dim region outside the supported 471.94 km² rectangular study area
    const outerFrame = [
        [16.0, 76.0],
        [16.0, 81.0],
        [19.0, 81.0],
        [19.0, 76.0],
    ];
    const studyHole = [
        [STUDY_BOUNDS.south, STUDY_BOUNDS.west],
        [STUDY_BOUNDS.south, STUDY_BOUNDS.east],
        [STUDY_BOUNDS.north, STUDY_BOUNDS.east],
        [STUDY_BOUNDS.north, STUDY_BOUNDS.west],
    ];
    L.polygon([outerFrame, studyHole], {
        stroke: false,
        fillColor: "#090e19",
        fillOpacity: 0.42,
        interactive: false,
    }).addTo(map);

    // Study-area boundary outline
    L.rectangle(STUDY_RECTANGLE, {
        color: "#b8f36b",
        weight: 2.2,
        dashArray: "7 5",
        fill: false,
        interactive: false,
    }).addTo(map);

    if (onPickPoint) {
        map.on("click", (event) => {
            onPickPoint(event.latlng.lat, event.latlng.lng);
        });
    }

    if (onHoverCoord) {
        map.on("mousemove", (event) => {
            onHoverCoord({ lat: event.latlng.lat, lon: event.latlng.lng });
        });
        map.on("mouseout", () => onHoverCoord(null));
    }

    return map;
}

function attachLabelsLayers(map, useLightLabels) {
    const localityGroup = L.layerGroup();
    const syncLabels = () => {
        localityGroup.clearLayers();
        const zoom = map.getZoom();
        for (const loc of HYDERABAD_LOCALITIES) {
            if (!isInsideStudyBounds(loc.lat, loc.lon)) continue;
            if (zoom <= 12 && !loc.primary) continue;
            const marker = L.marker([loc.lat, loc.lon], {
                pane: "labelsPane",
                interactive: false,
                icon: L.divIcon({
                    className: `geoai-area-label ${useLightLabels ? "on-dark" : "on-light"}`,
                    html: `<span>${loc.name}</span>`,
                    iconSize: null,
                }),
            });
            localityGroup.addLayer(marker);
        }
    };

    syncLabels();
    localityGroup.addTo(map);
    map.on("zoomend", syncLabels);

    return { localityGroup, syncLabels };
}

function updateFocusOverlay(layerGroup, area) {
    layerGroup.clearLayers();
    if (!area || !area.clippedPolygon?.length) return;

    L.polygon(area.clippedPolygon, {
        color: "#b8f36b",
        weight: 2.2,
        dashArray: "6 4",
        fillColor: "#b8f36b",
        fillOpacity: 0.14,
        interactive: false,
    }).addTo(layerGroup);

    L.circleMarker([area.lat, area.lon], {
        radius: 6,
        color: "#090e19",
        weight: 2,
        fillColor: "#b8f36b",
        fillOpacity: 1,
        interactive: false,
    }).addTo(layerGroup);
}

export default function GeoAIMap({
    selectedLayer = "true2018",
    onSelectLayer,
    theme = "dark",
    onRasterTotals,
    onAreaAnalyzed,
}) {
    const singleMapElement = useRef(null);
    const compareLeftElement = useRef(null);
    const compareRightElement = useRef(null);
    const singleMapRef = useRef(null);
    const singleLabelsRef = useRef(null);
    const singleFocusRef = useRef(null);
    const activeOverlaysRef = useRef([]);
    const swipeTopOverlayRef = useRef(null);

    const compareRefs = useRef({
        leftMap: null,
        rightMap: null,
        leftLabels: null,
        rightLabels: null,
        leftFocus: null,
        rightFocus: null,
        leftOverlay: null,
        rightOverlay: null,
    });

    const hasFittedBoundsRef = useRef(false);

    const [compareMode, setCompareMode] = useState("swipe");
    const [swipePct, setSwipePct] = useState(50);
    const [isDraggingSwipe, setIsDraggingSwipe] = useState(false);

    const [layerVisible, setLayerVisible] = useState(true);
    const [opacity, setOpacity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [status, setStatus] = useState("Loading map...");
    const [cursorCoord, setCursorCoord] = useState(null);

    const [analysisGrid, setAnalysisGrid] = useState(null);
    const [gridLoading, setGridLoading] = useState(true);
    const [gridError, setGridError] = useState("");

    const [searchQuery, setSearchQuery] = useState("");
    const [searching, setSearching] = useState(false);
    const [radiusKm, setRadiusKm] = useState(2);
    const [selectedArea, setSelectedArea] = useState(null);
    const [rejectedLocation, setRejectedLocation] = useState(null);

    const initialFocusRef = useRef({ area: null, radiusKm: 2 });
    const opacityRef = useRef(1);
    const swipePctRef = useRef(50);

    useEffect(() => {
        opacityRef.current = opacity;
    }, [opacity]);

    useEffect(() => {
        swipePctRef.current = swipePct;
    }, [swipePct]);

    // Load boundary-masked raster analytics grid
    useEffect(() => {
        let cancelled = false;
        fetch("/data/web/analysis-grid.json")
            .then((res) => {
                if (!res.ok) {
                    throw new Error("Analysis raster data is unavailable.");
                }
                return res.json();
            })
            .then((data) => {
                if (!cancelled) {
                    setAnalysisGrid(data);
                    setGridLoading(false);
                    if (data?.totals) onRasterTotals?.(data.totals);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setGridLoading(false);
                    setGridError(err.message || "Required raster data is unavailable.");
                }
            });
        return () => {
            cancelled = true;
        };
    }, [onRasterTotals]);

    const isSideBySide = selectedLayer === "compare" && compareMode === "sideBySide";
    const isSwipe = selectedLayer === "compare" && compareMode === "swipe";
    const currentDataset = DATASETS[selectedLayer] || DATASETS.true2018;

    const useLightLabels =
        theme === "dark" ||
        (layerVisible &&
            ["rgb", "compare", "ndviYear", "ndbiYear", "landcover"].includes(
                currentDataset.type
            ));

    // Compute clipped boundary & valid pixel stats whenever selectedArea or radius changes
    const acceptedArea = useMemo(() => {
        if (!selectedArea) return null;
        const { polygon, wasClipped } = buildClippedCircle(
            selectedArea.lat,
            selectedArea.lon,
            radiusKm
        );
        return {
            ...selectedArea,
            clippedPolygon: polygon,
            wasClipped,
        };
    }, [selectedArea, radiusKm]);

    useEffect(() => {
        initialFocusRef.current = { area: acceptedArea, radiusKm };
    }, [acceptedArea, radiusKm]);

    const areaStats = useMemo(() => {
        if (!acceptedArea || !analysisGrid) return null;
        return computeAreaChange(
            analysisGrid,
            acceptedArea.lat,
            acceptedArea.lon,
            radiusKm
        );
    }, [acceptedArea, analysisGrid, radiusKm]);

    useEffect(() => {
        onAreaAnalyzed?.(acceptedArea, areaStats);
    }, [acceptedArea, areaStats, onAreaAnalyzed]);

    const rejectOutsideLocation = (name, lat, lon) => {
        setSelectedArea(null);
        setRejectedLocation({
            name,
            lat,
            lon,
        });
    };

    const acceptInsideLocation = (area) => {
        setRejectedLocation(null);
        setSelectedArea(area);
        const zoom = radiusKm <= 1 ? 14 : radiusKm <= 2 ? 13 : 12;
        if (!isSideBySide && singleMapRef.current) {
            singleMapRef.current.setView([area.lat, area.lon], zoom, {
                animate: true,
            });
        } else if (
            isSideBySide &&
            compareRefs.current.leftMap &&
            compareRefs.current.rightMap
        ) {
            compareRefs.current.leftMap.setView([area.lat, area.lon], zoom, {
                animate: false,
            });
            compareRefs.current.rightMap.setView([area.lat, area.lon], zoom, {
                animate: false,
            });
        }
    };

    const handleLocationSelection = (name, lat, lon) => {
        if (!isInsideStudyBounds(lat, lon)) {
            rejectOutsideLocation(name, lat, lon);
            return;
        }
        acceptInsideLocation({ name, lat, lon });
    };

    const handlePickPoint = (lat, lon) => {
        handleLocationSelection(
            `Point (${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E)`,
            lat,
            lon
        );
    };

    const pickPointRef = useRef(handlePickPoint);
    useEffect(() => {
        pickPointRef.current = handlePickPoint;
    });

    const handleSearch = async (event) => {
        event.preventDefault();
        const trimmed = searchQuery.trim();
        if (!trimmed) return;

        const coords = parseCoordinates(trimmed);
        if (coords) {
            handleLocationSelection(
                `Coordinates (${coords.lat.toFixed(4)}°N, ${coords.lon.toFixed(4)}°E)`,
                coords.lat,
                coords.lon
            );
            return;
        }

        const lower = trimmed.toLowerCase();
        const localMatch = HYDERABAD_LOCALITIES.find(
            (loc) =>
                loc.name.toLowerCase() === lower ||
                loc.name.toLowerCase().includes(lower)
        );
        if (localMatch) {
            handleLocationSelection(localMatch.name, localMatch.lat, localMatch.lon);
            return;
        }

        setSearching(true);
        setRejectedLocation(null);
        try {
            const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
                `${trimmed}, Telangana, India`
            )}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error("Location lookup failed");
            const results = await res.json();
            if (!results.length) {
                setRejectedLocation({
                    name: trimmed,
                    reason: `No geocoding match found for "${trimmed}". Try a locality or coordinates inside 17.30°–17.50° N, 78.30°–78.50° E.`,
                });
                setSelectedArea(null);
                return;
            }
            const first = results[0];
            const lat = Number.parseFloat(first.lat);
            const lon = Number.parseFloat(first.lon);
            handleLocationSelection(first.display_name.split(",")[0], lat, lon);
        } catch {
            setRejectedLocation({
                name: trimmed,
                reason:
                    "Geocoding lookup is unavailable. Enter coordinates inside the study area (e.g. 17.4401, 78.3489) or click inside the highlighted boundary on the map.",
            });
            setSelectedArea(null);
        } finally {
            setSearching(false);
        }
    };

    const handleResetMap = () => {
        setLayerVisible(true);
        setOpacity(currentDataset.defaultOpacity ?? 1);
        setSelectedArea(null);
        setRejectedLocation(null);
        setSearchQuery("");
        if (isSwipe) setSwipePct(50);

        if (!isSideBySide) {
            singleMapRef.current?.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
        } else {
            compareRefs.current.leftMap?.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
            compareRefs.current.rightMap?.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
        }
    };

    const handleLayerChange = (nextKey) => {
        const nextDataset = DATASETS[nextKey];
        setOpacity(nextDataset?.defaultOpacity ?? 1);
        setLayerVisible(true);
        setLoadError("");
        setLoading(true);
        setStatus(`Loading ${nextDataset?.name || "layer"}...`);
        onSelectLayer?.(nextKey);
    };

    const updateSwipeClip = (pctValue) => {
        const map = singleMapRef.current;
        const overlay = swipeTopOverlayRef.current;
        if (!map || !overlay) return;
        const img = overlay.getElement();
        if (!img) return;

        const mapRect = map.getContainer().getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();
        if (imgRect.width <= 0) return;

        const splitViewportX = mapRect.left + mapRect.width * (pctValue / 100);
        const leftCutPx = Math.max(0, Math.min(imgRect.width, splitViewportX - imgRect.left));
        const leftPct = (leftCutPx / imgRect.width) * 100;
        img.style.clipPath = `inset(0 0 0 ${leftPct.toFixed(3)}%)`;
    };

    useEffect(() => {
        if (!singleMapElement.current || singleMapRef.current) return;
        const map = createMapInstance(
            singleMapElement.current,
            (lat, lon) => pickPointRef.current(lat, lon),
            setCursorCoord
        );
        singleFocusRef.current = L.layerGroup().addTo(map);
        singleMapRef.current = map;

        return () => {
            map.remove();
            singleMapRef.current = null;
            singleLabelsRef.current = null;
            singleFocusRef.current = null;
            activeOverlaysRef.current = [];
            swipeTopOverlayRef.current = null;
            hasFittedBoundsRef.current = false;
        };
    }, []);

    useEffect(() => {
        const map = singleMapRef.current;
        if (!map) return;

        if (singleLabelsRef.current) {
            map.off("zoomend", singleLabelsRef.current.syncLabels);
            map.removeLayer(singleLabelsRef.current.localityGroup);
        }
        singleLabelsRef.current = attachLabelsLayers(map, useLightLabels);
    }, [useLightLabels]);

    useEffect(() => {
        if (singleFocusRef.current) {
            updateFocusOverlay(singleFocusRef.current, acceptedArea);
        }
    }, [acceptedArea]);

    useEffect(() => {
        if (isSideBySide) return;
        const map = singleMapRef.current;
        if (!map) return;
        map.invalidateSize();
        for (const old of activeOverlaysRef.current) {
            if (map.hasLayer(old)) map.removeLayer(old);
        }
        activeOverlaysRef.current = [];
        swipeTopOverlayRef.current = null;
        setLoadError("");

        const dataset = DATASETS[selectedLayer];
        if (!layerVisible) {
            return;
        }

        let cancelled = false;
        if (isSwipe) {
            let loaded = 0;
            const onBothLoaded = () => {
                loaded += 1;
                if (!cancelled && loaded >= 2) {
                    setLoading(false);
                    setStatus("2018 vs 2025 swipe comparison ready");
                    updateSwipeClip(swipePctRef.current);
                }
            };
            const onError = () => {
                if (!cancelled) {
                    setLoading(false);
                    setLoadError("Raster unavailable: Could not load 2018 or 2025 imagery.");
                    setStatus("Raster unavailable");
                }
            };

            const overlay2018 = L.imageOverlay(DATASETS.true2018.url, STUDY_RECTANGLE, {
                opacity: opacityRef.current,
                pane: "rasterPane",
            })
                .on("load", onBothLoaded)
                .on("error", onError);

            const overlay2025 = L.imageOverlay(DATASETS.true2025.url, STUDY_RECTANGLE, {
                opacity: opacityRef.current,
                pane: "rasterTopPane",
            })
                .on("load", onBothLoaded)
                .on("error", onError);

            overlay2018.addTo(map);
            overlay2025.addTo(map);
            activeOverlaysRef.current = [overlay2018, overlay2025];
            swipeTopOverlayRef.current = overlay2025;
        } else {
            const overlay = L.imageOverlay(dataset.url, STUDY_RECTANGLE, {
                opacity: opacityRef.current,
                pane: "rasterPane",
            });

            overlay.on("load", () => {
                if (!cancelled) {
                    setLoading(false);
                    setStatus(`${dataset.name} loaded`);
                }
            });
            overlay.on("error", () => {
                if (!cancelled) {
                    setLoading(false);
                    setLoadError(
                        `Raster unavailable: Failed to load ${dataset.name} (${dataset.url}).`
                    );
                    setStatus(`Raster unavailable: ${dataset.name}`);
                }
            });

            overlay.addTo(map);
            activeOverlaysRef.current = [overlay];
        }

        if (!hasFittedBoundsRef.current) {
            map.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
            hasFittedBoundsRef.current = true;
        }
        return () => {
            cancelled = true;
        };
    }, [selectedLayer, isSideBySide, isSwipe, layerVisible]);

    useEffect(() => {
        for (const overlay of activeOverlaysRef.current) {
            overlay.setOpacity(opacity);
        }
        if (compareRefs.current.leftOverlay) {
            compareRefs.current.leftOverlay.setOpacity(opacity);
        }
        if (compareRefs.current.rightOverlay) {
            compareRefs.current.rightOverlay.setOpacity(opacity);
        }
    }, [opacity]);

    useEffect(() => {
        if (!isSwipe || !layerVisible) return;
        const map = singleMapRef.current;
        if (!map) return;

        const syncClip = () => updateSwipeClip(swipePct);
        syncClip();
        map.on("move zoom viewreset moveend zoomend", syncClip);
        return () => {
            map.off("move zoom viewreset moveend zoomend", syncClip);
        };
    }, [isSwipe, swipePct, layerVisible]);

    useEffect(() => {
        if (!isSideBySide) {
            singleMapRef.current?.invalidateSize();
            return;
        }

        const leftEl = compareLeftElement.current;
        const rightEl = compareRightElement.current;
        if (!leftEl || !rightEl) return;

        const leftMap = createMapInstance(
            leftEl,
            (lat, lon) => pickPointRef.current(lat, lon),
            setCursorCoord
        );
        const rightMap = createMapInstance(
            rightEl,
            (lat, lon) => pickPointRef.current(lat, lon),
            setCursorCoord
        );
        const leftFocus = L.layerGroup().addTo(leftMap);
        const rightFocus = L.layerGroup().addTo(rightMap);

        setLoadError("");

        let leftOverlay = null;
        let rightOverlay = null;

        if (layerVisible) {
            let loadedCount = 0;
            const markLoaded = () => {
                loadedCount += 1;
                if (loadedCount >= 2) {
                    setLoading(false);
                    setStatus("2018 vs 2025 side-by-side comparison loaded");
                }
            };
            const onErr = () => {
                setLoading(false);
                setLoadError("Raster unavailable: Could not load 2018 or 2025 imagery.");
                setStatus("Raster unavailable");
            };

            leftOverlay = L.imageOverlay(DATASETS.true2018.url, STUDY_RECTANGLE, {
                opacity: opacityRef.current,
                pane: "rasterPane",
            })
                .on("load", markLoaded)
                .on("error", onErr)
                .addTo(leftMap);

            rightOverlay = L.imageOverlay(DATASETS.true2025.url, STUDY_RECTANGLE, {
                opacity: opacityRef.current,
                pane: "rasterPane",
            })
                .on("load", markLoaded)
                .on("error", onErr)
                .addTo(rightMap);
        }

        const initial = initialFocusRef.current;
        if (initial.area) {
            const zoom = initial.radiusKm <= 1 ? 14 : initial.radiusKm <= 2 ? 13 : 12;
            leftMap.setView([initial.area.lat, initial.area.lon], zoom);
            rightMap.setView([initial.area.lat, initial.area.lon], zoom);
        } else {
            leftMap.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
            rightMap.fitBounds(STUDY_RECTANGLE, { padding: [16, 16] });
        }

        const leftLabels = attachLabelsLayers(leftMap, true);
        const rightLabels = attachLabelsLayers(rightMap, true);
        updateFocusOverlay(leftFocus, initial.area);
        updateFocusOverlay(rightFocus, initial.area);

        let syncing = false;
        const syncMaps = (source, target) => {
            if (syncing) return;
            syncing = true;
            target.setView(source.getCenter(), source.getZoom(), {
                animate: false,
            });
            syncing = false;
        };

        const onLeftMove = () => syncMaps(leftMap, rightMap);
        const onRightMove = () => syncMaps(rightMap, leftMap);
        leftMap.on("move zoom", onLeftMove);
        rightMap.on("move zoom", onRightMove);

        compareRefs.current = {
            leftMap,
            rightMap,
            leftLabels,
            rightLabels,
            leftFocus,
            rightFocus,
            leftOverlay,
            rightOverlay,
        };

        return () => {
            leftMap.off("zoomend", leftLabels.syncLabels);
            rightMap.off("zoomend", rightLabels.syncLabels);
            leftMap.off("move zoom", onLeftMove);
            rightMap.off("move zoom", onRightMove);
            leftMap.remove();
            rightMap.remove();
            compareRefs.current = {
                leftMap: null,
                rightMap: null,
                leftLabels: null,
                rightLabels: null,
                leftFocus: null,
                rightFocus: null,
                leftOverlay: null,
                rightOverlay: null,
            };
        };
    }, [isSideBySide, layerVisible]);

    useEffect(() => {
        const { leftFocus, rightFocus } = compareRefs.current;
        if (leftFocus && rightFocus) {
            updateFocusOverlay(leftFocus, acceptedArea);
            updateFocusOverlay(rightFocus, acceptedArea);
        }
    }, [acceptedArea]);

    const handleSwipePointer = (clientX) => {
        const container = singleMapElement.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        const pct = ((clientX - rect.left) / rect.width) * 100;
        setSwipePct(Math.max(5, Math.min(95, pct)));
    };

    // Determine explicit feedback state for location search & analysis
    let feedbackBanner = null;
    if (rejectedLocation) {
        feedbackBanner = {
            kind: "outside",
            title: "Location outside the supported study area",
            message:
                rejectedLocation.reason ||
                `"${rejectedLocation.name}" (${rejectedLocation.lat.toFixed(4)}° N, ${rejectedLocation.lon.toFixed(4)}° E) lies outside the supported study boundary (17.30°–17.50° N, 78.30°–78.50° E). Analysis was not run and no statistics are shown for this location.`,
        };
    } else if (gridError && acceptedArea) {
        feedbackBanner = {
            kind: "error",
            title: "Raster unavailable",
            message: gridError,
        };
    } else if (acceptedArea && gridLoading) {
        feedbackBanner = {
            kind: "loading",
            title: "Location accepted · Analysis loading",
            message: `Accepted "${acceptedArea.name}" inside the study region. Loading valid raster pixels...`,
        };
    } else if (acceptedArea && areaStats && areaStats.validPixels === 0) {
        feedbackBanner = {
            kind: "empty",
            title: "Location accepted · No valid raster pixels found",
            message: `"${acceptedArea.name}" is inside the bounding box, but no valid (non-NoData) raster pixels were found within the selected ${radiusKm} km boundary.`,
        };
    } else if (acceptedArea && areaStats && areaStats.validPixels > 0) {
        feedbackBanner = {
            kind: "accepted",
            title: "Location accepted · Analysis completed",
            message: acceptedArea.wasClipped
                ? `Selected ${radiusKm} km radius around "${acceptedArea.name}" was clipped to the study boundary (${areaStats.validPixels.toLocaleString()} valid 20 m pixels analyzed).`
                : `Analyzed ${areaStats.validPixels.toLocaleString()} valid 20 m raster pixels inside the ${radiusKm} km radius around "${acceptedArea.name}".`,
        };
    }

    return (
        <section className="map-section">
            <div className="map-heading">
                <div>
                    <span className="eyebrow">GEOSPATIAL EXPLORER · SAMPLE STUDY REGION (471.94 KM²)</span>
                    <h2>Interactive Satellite Map</h2>
                    <p>
                        Restricted to the 78.30°–78.50° E, 17.30°–17.50° N Hyderabad sample region. Switch layers, compare 2018 vs 2025, or search a location inside the boundary.
                    </p>
                </div>

                <div className="map-controls-bar">
                    <label className="control-group">
                        <span>Layer</span>
                        <select
                            value={selectedLayer}
                            onChange={(e) => handleLayerChange(e.target.value)}
                            aria-label="Select map raster layer"
                        >
                            {Object.entries(DATASETS).map(([key, ds]) => (
                                <option key={key} value={key}>
                                    {ds.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="visibility-check">
                        <input
                            type="checkbox"
                            checked={layerVisible}
                            onChange={(e) => setLayerVisible(e.target.checked)}
                        />
                        <span>Show layer</span>
                    </label>

                    <label className="opacity-control">
                        <span>Opacity {Math.round(opacity * 100)}%</span>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={Math.round(opacity * 100)}
                            onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                            disabled={!layerVisible}
                            aria-label="Layer opacity"
                        />
                    </label>

                    <button
                        type="button"
                        className="reset-map-btn"
                        onClick={handleResetMap}
                    >
                        Reset map
                    </button>
                </div>
            </div>

            {selectedLayer === "compare" && (
                <div className="compare-toolbar">
                    <div className="compare-mode-switch" role="group" aria-label="Comparison mode">
                        <button
                            type="button"
                            className={`layer-tab ${compareMode === "swipe" ? "active" : ""}`}
                            onClick={() => setCompareMode("swipe")}
                        >
                            Swipe Slider
                        </button>
                        <button
                            type="button"
                            className={`layer-tab ${compareMode === "sideBySide" ? "active" : ""}`}
                            onClick={() => setCompareMode("sideBySide")}
                        >
                            Side-by-Side
                        </button>
                    </div>

                    {isSwipe && (
                        <div className="swipe-range-wrap">
                            <span>2018</span>
                            <input
                                type="range"
                                min="5"
                                max="95"
                                value={Math.round(swipePct)}
                                onChange={(e) => setSwipePct(Number(e.target.value))}
                                aria-label="Swipe between 2018 and 2025"
                            />
                            <span>2025</span>
                        </div>
                    )}

                    <button
                        type="button"
                        className="clear-btn"
                        onClick={handleResetMap}
                    >
                        Reset comparison
                    </button>
                </div>
            )}

            <div className="area-search-panel">
                <form className="area-search-form" onSubmit={handleSearch}>
                    <input
                        type="text"
                        list="hyderabad-localities"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search a locality or coordinates inside the study area (e.g. Gachibowli or 17.4401, 78.3489)..."
                        aria-label="Search location or coordinates within study area"
                    />
                    <datalist id="hyderabad-localities">
                        {HYDERABAD_LOCALITIES.map((loc) => (
                            <option key={loc.name} value={loc.name} />
                        ))}
                    </datalist>

                    <select
                        value={radiusKm}
                        onChange={(e) => setRadiusKm(Number(e.target.value))}
                        aria-label="Analysis radius"
                    >
                        <option value={1}>1 km radius</option>
                        <option value={2}>2 km radius</option>
                        <option value={3}>3 km radius</option>
                    </select>

                    <button type="submit" className="search-btn" disabled={searching}>
                        {searching ? "Searching..." : "Analyze area"}
                    </button>

                    {(acceptedArea || rejectedLocation) && (
                        <button
                            type="button"
                            className="clear-btn"
                            onClick={handleResetMap}
                        >
                            Return to study area
                        </button>
                    )}
                </form>

                {feedbackBanner && (
                    <div
                        className={`analysis-feedback ${feedbackBanner.kind}`}
                        role="status"
                    >
                        <div>
                            <strong>{feedbackBanner.title}</strong>
                            <p>{feedbackBanner.message}</p>
                        </div>
                        {feedbackBanner.kind === "outside" && (
                            <button
                                type="button"
                                className="return-study-btn"
                                onClick={handleResetMap}
                            >
                                Return to Study Area
                            </button>
                        )}
                    </div>
                )}

                {acceptedArea && areaStats && areaStats.validPixels > 0 && (
                    <div className="area-stats-bar">
                        <div className="area-stats-title">
                            <strong>
                                Clipped Sub-Area Results: {acceptedArea.name}
                            </strong>
                            <span>
                                Computed strictly from {areaStats.validPixels.toLocaleString()} valid raster pixels (separate from full 471.94 km² study totals)
                            </span>
                        </div>

                        <div className="area-stats-metrics">
                            <div className="area-metric">
                                <small>Accepted Clipped Area</small>
                                <strong>
                                    {areaStats.analyzedHa.toFixed(1)} ha ({(areaStats.analyzedHa / 100).toFixed(2)} km²)
                                </strong>
                            </div>
                            <div className="area-metric loss">
                                <small>Vegetation Decrease</small>
                                <strong>
                                    {areaStats.vegLossHa.toFixed(1)} ha ({areaStats.vegLossPct.toFixed(1)}%)
                                </strong>
                            </div>
                            <div className="area-metric gain">
                                <small>Vegetation Increase</small>
                                <strong>
                                    {areaStats.vegGainHa.toFixed(1)} ha ({areaStats.vegGainPct.toFixed(1)}%)
                                </strong>
                            </div>
                            <div className="area-metric hotspot">
                                <small>Expansion Hotspots</small>
                                <strong>
                                    {areaStats.hotspotHa.toFixed(1)} ha ({areaStats.hotspotPct.toFixed(1)}%)
                                </strong>
                            </div>
                            <div className="area-metric">
                                <small>Mean ΔNDVI</small>
                                <strong>
                                    {areaStats.meanNdviChange >= 0 ? "+" : ""}
                                    {areaStats.meanNdviChange.toFixed(3)}
                                </strong>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {loadError && (
                <div className="map-error-banner" role="alert">
                    {loadError}
                </div>
            )}

            <div
                className="compare-maps"
                style={{ display: isSideBySide ? "grid" : "none" }}
            >
                {isSideBySide && (
                    <>
                        <div className="compare-pane">
                            <span className="compare-badge">2018 · True Colour</span>
                            <div ref={compareLeftElement} className="geoai-map" />
                        </div>
                        <div className="compare-pane">
                            <span className="compare-badge">2025 · True Colour</span>
                            <div ref={compareRightElement} className="geoai-map" />
                        </div>
                    </>
                )}
            </div>

            <div
                className="single-map-wrapper"
                style={{ display: isSideBySide ? "none" : "block" }}
                onPointerMove={(e) => {
                    if (isDraggingSwipe) handleSwipePointer(e.clientX);
                }}
                onPointerUp={() => setIsDraggingSwipe(false)}
                onPointerLeave={() => setIsDraggingSwipe(false)}
            >
                <div
                    ref={singleMapElement}
                    className={`geoai-map geoai-map--${currentDataset.type}`}
                />

                {isSwipe && layerVisible && (
                    <>
                        <span className="swipe-label swipe-label-left">2018 · True Colour</span>
                        <span className="swipe-label swipe-label-right">2025 · True Colour</span>
                        <div
                            className="swipe-divider"
                            style={{ left: `${swipePct}%` }}
                            onPointerDown={(e) => {
                                e.preventDefault();
                                setIsDraggingSwipe(true);
                            }}
                            role="slider"
                            aria-label="Drag to compare 2018 and 2025 imagery"
                            aria-valuemin={5}
                            aria-valuemax={95}
                            aria-valuenow={Math.round(swipePct)}
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "ArrowLeft") {
                                    setSwipePct((p) => Math.max(5, p - 3));
                                } else if (e.key === "ArrowRight") {
                                    setSwipePct((p) => Math.min(95, p + 3));
                                }
                            }}
                        >
                            <span className="swipe-handle">⇄</span>
                        </div>
                    </>
                )}

                {layerVisible && loading && (
                    <div className="map-loading-pill" aria-live="polite">
                        <span className="spinner-dot" />
                        {status}
                    </div>
                )}
            </div>

            <div className="map-footer">
                <div className="map-status-group">
                    <p className="map-status" role="status">
                        {layerVisible
                            ? status
                            : `${currentDataset.name} hidden (basemap only)`}
                    </p>
                    <span className="cursor-coords">
                        {cursorCoord
                            ? `Cursor: ${cursorCoord.lat.toFixed(4)}° N, ${cursorCoord.lon.toFixed(4)}° E ${isInsideStudyBounds(cursorCoord.lat, cursorCoord.lon)
                                ? "(Inside study boundary)"
                                : "(Outside study boundary)"
                            }`
                            : "Supported Study Region: 17.30°–17.50° N, 78.30°–78.50° E"}
                    </span>
                </div>

                <div className="map-legend" aria-label="Layer legend">
                    {currentDataset.legend.map((item) => (
                        <span className="legend-item" key={item.label}>
                            <i
                                className={`legend-swatch ${item.color === "transparent" ? "is-transparent" : ""
                                    }`}
                                style={{
                                    backgroundColor:
                                        item.color === "transparent" ? "transparent" : item.color,
                                }}

                            />
                            {item.label}
                        </span>
                    ))}
                </div>
            </div>
        </section>
    );
}
