import { useState } from "react";

function formatKm2(ha) {
    return (ha / 100).toFixed(2);
}

export default function AnalysisCharts({
    rasterTotals,
    studyStats,
    selectedArea,
    areaStats,
}) {
    const [hoveredBar, setHoveredBar] = useState(null);

    const vegCategories = rasterTotals
        ? [
              {
                  id: "loss",
                  label: "Vegetation Decrease (ΔNDVI < -0.1)",
                  ha: rasterTotals.lossHa,
                  pct: (rasterTotals.lossHa / rasterTotals.studiedHa) * 100,
                  color: "#ef4444",
              },
              {
                  id: "gain",
                  label: "Vegetation Increase (ΔNDVI > +0.1)",
                  ha: rasterTotals.gainHa,
                  pct: (rasterTotals.gainHa / rasterTotals.studiedHa) * 100,
                  color: "#22c55e",
              },
              {
                  id: "unchanged",
                  label: "Minimal Change (-0.1 to +0.1)",
                  ha: rasterTotals.unchangedHa,
                  pct: (rasterTotals.unchangedHa / rasterTotals.studiedHa) * 100,
                  color: "#94a3b8",
              },
          ]
        : [];

    const maxVegHa = Math.max(1, ...vegCategories.map((c) => c.ha));

    const geeMetrics = [
        {
            id: "gee-veg-loss",
            label: "Vegetation Decrease (GEE)",
            ha: studyStats.vegetationDecreaseHa,
            color: "#ef4444",
            note: "ΔNDVI < -0.1",
        },
        {
            id: "gee-built-up",
            label: "Potential Built-up Increase (GEE)",
            ha: studyStats.builtupIncreaseHa,
            color: "#f59e0b",
            note: "ΔNDBI > +0.1 (NDBI decrease raster unavailable)",
        },
        {
            id: "gee-hotspots",
            label: "Potential Expansion Hotspots (GEE)",
            ha: studyStats.hotspotHa,
            color: "#e81cff",
            note: "ΔNDVI < -0.1 combined with ΔNDBI > +0.1",
        },
    ];

    const maxGeeHa = Math.max(1, ...geeMetrics.map((m) => m.ha));

    // Donut geometry
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulativePct = 0;

    return (
        <section className="charts-section">
            <div className="section-heading">
                <div>
                    <h2>Validated Change Charts &amp; Statistics</h2>
                    <p>
                        Computed from the exported Hyderabad study-area GeoTIFFs (2018–2025)
                    </p>
                </div>
                <span className="live-badge">● ORIGINAL STUDY AREA</span>
            </div>

            <div className="charts-grid">
                <article className="chart-card">
                    <div className="chart-card-head">
                        <div>
                            <span className="eyebrow">VEGETATION CHANGE</span>
                            <h3>NDVI Categories (Hectares &amp; km²)</h3>
                        </div>
                        <span className="chart-scope-badge">
                            {rasterTotals
                                ? `${rasterTotals.studiedHa.toLocaleString()} ha valid`
                                : "Loading raster..."}
                        </span>
                    </div>

                    {rasterTotals ? (
                        <div className="bar-chart-list">
                            {vegCategories.map((item) => {
                                const widthPct = (item.ha / maxVegHa) * 100;
                                const isHovered = hoveredBar === item.id;
                                return (
                                    <div
                                        key={item.id}
                                        className={`bar-row ${isHovered ? "active" : ""}`}
                                        onMouseEnter={() => setHoveredBar(item.id)}
                                        onMouseLeave={() => setHoveredBar(null)}
                                    >
                                        <div className="bar-row-meta">
                                            <span>{item.label}</span>
                                            <strong>
                                                {item.ha.toLocaleString()} ha · {formatKm2(item.ha)} km² ({item.pct.toFixed(1)}%)
                                            </strong>
                                        </div>
                                        <div className="bar-track">
                                            <div
                                                className="bar-fill"
                                                style={{
                                                    width: `${widthPct}%`,
                                                    backgroundColor: item.color,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="chart-empty">Loading NDVI raster statistics...</p>
                    )}
                </article>

                <article className="chart-card">
                    <div className="chart-card-head">
                        <div>
                            <span className="eyebrow">CATEGORY SHARE</span>
                            <h3>Distribution of Detected Change</h3>
                        </div>
                        <span className="chart-scope-badge">471.94 km² Study Area</span>
                    </div>

                    {rasterTotals ? (
                        <div className="donut-layout">
                            <svg
                                viewBox="0 0 150 150"
                                className="donut-svg"
                                role="img"
                                aria-label="Distribution of NDVI change categories"
                            >
                                <circle
                                    cx="75"
                                    cy="75"
                                    r={radius}
                                    fill="none"
                                    stroke="var(--border-subtle)"
                                    strokeWidth="18"
                                />
                                {vegCategories.map((item) => {
                                    const dash = (item.pct / 100) * circumference;
                                    const offset = -((cumulativePct / 100) * circumference);
                                    cumulativePct += item.pct;
                                    return (
                                        <circle
                                            key={item.id}
                                            cx="75"
                                            cy="75"
                                            r={radius}
                                            fill="none"
                                            stroke={item.color}
                                            strokeWidth={hoveredBar === item.id ? "22" : "18"}
                                            strokeDasharray={`${dash} ${circumference}`}
                                            strokeDashoffset={offset}
                                            transform="rotate(-90 75 75)"
                                            onMouseEnter={() => setHoveredBar(item.id)}
                                            onMouseLeave={() => setHoveredBar(null)}
                                        />
                                    );
                                })}
                                <text
                                    x="75"
                                    y="71"
                                    textAnchor="middle"
                                    className="donut-center-value"
                                >
                                    {rasterTotals.meanNdviChange >= 0 ? "+" : ""}
                                    {rasterTotals.meanNdviChange.toFixed(3)}
                                </text>
                                <text
                                    x="75"
                                    y="88"
                                    textAnchor="middle"
                                    className="donut-center-label"
                                >
                                    Mean ΔNDVI
                                </text>
                            </svg>

                            <div className="donut-legend">
                                {vegCategories.map((item) => (
                                    <div
                                        key={item.id}
                                        className="donut-legend-row"
                                        onMouseEnter={() => setHoveredBar(item.id)}
                                        onMouseLeave={() => setHoveredBar(null)}
                                    >
                                        <span
                                            className="legend-swatch"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <div>
                                            <strong>{item.pct.toFixed(1)}%</strong>
                                            <small>{item.label}</small>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="chart-empty">Loading category distribution...</p>
                    )}
                </article>

                <article className="chart-card chart-card-wide">
                    <div className="chart-card-head">
                        <div>
                            <span className="eyebrow">URBAN &amp; VEGETATION INDICATORS</span>
                            <h3>Original Study-Area Summary (GEE Results)</h3>
                        </div>
                        <span className="chart-scope-badge">
                            Fixed Study-Area Totals (Not Recalculated on Map Click)
                        </span>
                    </div>

                    <div className="bar-chart-list">
                        {geeMetrics.map((metric) => {
                            const widthPct = (metric.ha / maxGeeHa) * 100;
                            return (
                                <div key={metric.id} className="bar-row">
                                    <div className="bar-row-meta">
                                        <span>
                                            {metric.label}{" "}
                                            <em className="bar-note">· {metric.note}</em>
                                        </span>
                                        <strong>
                                            {metric.ha.toLocaleString()} ha · {formatKm2(metric.ha)} km²
                                        </strong>
                                    </div>
                                    <div className="bar-track">
                                        <div
                                            className="bar-fill"
                                            style={{
                                                width: `${widthPct}%`,
                                                backgroundColor: metric.color,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {selectedArea && areaStats?.validPixels > 0 && (
                        <div className="selected-vs-study-note">
                            <strong>Selected Area ({selectedArea.name}):</strong>{" "}
                            {areaStats.vegLossHa.toFixed(1)} ha vegetation decrease ·{" "}
                            {areaStats.vegGainHa.toFixed(1)} ha vegetation increase ·{" "}
                            {areaStats.hotspotHa.toFixed(1)} ha expansion hotspots across{" "}
                            {areaStats.analyzedHa.toFixed(1)} ha ({(areaStats.analyzedHa / 100).toFixed(2)} km²) analyzed.
                        </div>
                    )}
                </article>
            </div>
        </section>
    );
}
