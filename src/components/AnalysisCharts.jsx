export default function AnalysisCharts({
    rasterTotals,
    studyStats,
    selectedArea,
    areaStats,
}) {
    const vegCategories = rasterTotals
        ? [
              {
                  id: "loss",
                  label: "Vegetation decrease",
                  ha: rasterTotals.lossHa,
                  pct: (rasterTotals.lossHa / rasterTotals.studiedHa) * 100,
                  color: "#ef4444",
              },
              {
                  id: "gain",
                  label: "Vegetation increase",
                  ha: rasterTotals.gainHa,
                  pct: (rasterTotals.gainHa / rasterTotals.studiedHa) * 100,
                  color: "#22c55e",
              },
              {
                  id: "unchanged",
                  label: "Little change",
                  ha: rasterTotals.unchangedHa,
                  pct: (rasterTotals.unchangedHa / rasterTotals.studiedHa) * 100,
                  color: "#94a3b8",
              },
          ]
        : [];

    const maxVegHa = Math.max(1, ...vegCategories.map((c) => c.ha));

    return (
        <section className="charts-section">
            <div className="section-heading">
                <h2>Change Summary</h2>
            </div>

            <div className="charts-grid">
                <article className="chart-card">
                    <div className="chart-card-head">
                        <h3>Vegetation Change</h3>
                    </div>

                    {rasterTotals ? (
                        <div className="bar-chart-list">
                            {vegCategories.map((item) => {
                                const widthPct = (item.ha / maxVegHa) * 100;
                                return (
                                    <div key={item.id} className="bar-row">
                                        <div className="bar-row-meta">
                                            <span>{item.label}</span>
                                            <strong>
                                                {item.ha.toLocaleString()} ha ({item.pct.toFixed(1)}%)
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

            </div>
        </section>
    );
}
