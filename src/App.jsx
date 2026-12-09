import { useCallback, useEffect, useState } from "react";
import "./App.css";
import GeoAIMap from "./GeoMap";
import AnalysisCharts from "./components/AnalysisCharts";
import { generateProjectPdfReport } from "./utils/pdfReport";

const STUDY_STATS = {
  studyAreaKm2: 471.94,
  vegetationDecreaseHa: 6680.69,
  builtupIncreaseHa: 3763.55,
  hotspotHa: 2331.54,
};

const stats = [
  {
    label: "Study Area",
    value: "471.94 km²",
    detail: "Selected Hyderabad sample region (78.30–78.50°E, 17.30–17.50°N)",
    icon: "🌍",
  },
  {
    label: "Vegetation Decrease",
    value: "6,680.69 ha",
    detail: "ΔNDVI < -0.1 (Original study total)",
    icon: "🌿",
  },
  {
    label: "Potential Built-up Increase",
    value: "3,763.55 ha",
    detail: "ΔNDBI > +0.1 (Original study total)",
    icon: "🏙️",
  },
  {
    label: "Potential Expansion Hotspots",
    value: "2,331.54 ha",
    detail: "Indicates potential growth · Requires validation",
    icon: "📍",
  },
];

const navigation = [
  "Overview",
  "Satellite Comparison",
  "Vegetation Analysis",
  "Urban Expansion",
  "Future Scope",
];

const sectionConfig = {
  Overview: {
    title: "Urban Expansion Monitor",
    subtitle: "Projects / Hyderabad Sample Study Area",
    defaultLayer: "true2018",
  },
  "Satellite Comparison": {
    title: "Satellite Comparison (2018 vs 2025)",
    subtitle: "Projects / Hyderabad / Satellite Comparison",
    defaultLayer: "compare",
    eyebrow: "MULTI-TEMPORAL IMAGERY",
    heading: "Before-and-After True Colour Comparison",
    description:
      "Compare 10 m Sentinel-2 Surface Reflectance Harmonized composites from 2018 and 2025 using either the draggable swipe slider or synchronized side-by-side maps.",
    cards: [
      {
        title: "Spatial Resolution",
        value: "10 m",
        detail: "Sentinel-2 Bands B4 (Red), B3 (Green), B2 (Blue)",
      },
      {
        title: "Raster Grid",
        value: "2,157 × 2,245",
        detail: "UTM Zone 44N (EPSG:32644)",
      },
      {
        title: "Reflectance Change",
        value: "23.4%",
        detail: "Pixels with > 400 DN surface shift (2018–2025)",
      },
    ],
  },
  "Vegetation Analysis": {
    title: "Vegetation Change Analysis",
    subtitle: "Projects / Hyderabad / Vegetation Analysis",
    defaultLayer: "ndviChange",
    eyebrow: "SPECTRAL INDEX · NDVI",
    heading: "Vegetation Gain & Loss (2018–2025)",
    description:
      "NDVI change detection highlights vegetation decrease (< -0.1), vegetation increase (> +0.1), and minimal change (-0.1 to +0.1). Note: Individual-year NDVI rasters for 2018 and 2025 are not in public/data/ and would require separate exports.",
  },
  "Urban Expansion": {
    title: "Urban Expansion Hotspots",
    subtitle: "Projects / Hyderabad / Urban Expansion",
    defaultLayer: "hotspots",
    eyebrow: "BUILT-UP CHANGE · NDBI + NDVI",
    heading: "Potential Urban Growth Indicators",
    description:
      "Potential expansion hotspots flag pixels where vegetation decreases (ΔNDVI < -0.1) and NDBI increases (ΔNDBI > +0.1). These are spectral indicators of potential urban expansion, not definitive proof of building construction.",
    cards: [
      {
        title: "Potential Built-up Increase",
        value: "3,763.55 ha",
        detail: "ΔNDBI > +0.1 (Separate NDBI decrease raster unavailable)",
      },
      {
        title: "Potential Expansion Hotspots",
        value: "2,331.54 ha",
        detail: "GEE study-area result · 4.9% of 471.94 km² footprint",
      },
      {
        title: "Verification Status",
        value: "Validation Needed",
        detail: "Requires ground truth or high-resolution imagery check",
      },
    ],
  },
  "Future Scope": {
    title: "Future Scope",
    subtitle: "Projects / Hyderabad / Future Scope",
    defaultLayer: "true2018",
  },
};

const futureFeatures = [
  {
    title: "More Recent Satellite Images",
    detail:
      "Add monthly or yearly Sentinel-2 images to track changes beyond 2025.",
  },
  {
    title: "Land Cover Map",
    detail:
      "Classify water, vegetation, built-up areas, cropland, and bare land.",
  },
  {
    title: "New Indicators",
    detail:
      "Include NDWI for water, NDSI for soil, and EVI for vegetation health.",
  },
  {
    title: "Location Comparison",
    detail:
      "Compare selected Hyderabad localities using growth and vegetation charts.",
  },
  {
    title: "Change Alerts",
    detail:
      "Highlight areas with rapid vegetation loss or recent built-up growth.",
  },
  {
    title: "Future Growth Prediction",
    detail:
      "Use historical satellite data to estimate possible urban growth after 2025.",
  },
  {
    title: "Map and Data Export",
    detail:
      "Download maps, charts, GeoTIFF results, and analysis reports.",
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState("Overview");
  const [mapLayer, setMapLayer] = useState("true2018");
  const [rasterTotals, setRasterTotals] = useState(null);
  const [selectedAreaInfo, setSelectedAreaInfo] = useState({
    area: null,
    stats: null,
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("geoai-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("geoai-theme", theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [theme]);

  const handleRasterTotals = useCallback((totals) => {
    setRasterTotals(totals);
  }, []);

  const handleAreaAnalyzed = useCallback((area, areaStats) => {
    setSelectedAreaInfo({ area, stats: areaStats });
  }, []);

  const isLight = theme === "light";
  const currentView = sectionConfig[activeSection] || sectionConfig.Overview;

  const navigateTo = (section) => {
    setActiveSection(section);
    const nextLayer = sectionConfig[section]?.defaultLayer;
    if (nextLayer && section !== "Future Scope") {
      setMapLayer(nextLayer);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGenerateReport = () => {
    generateProjectPdfReport({
      studyStats: STUDY_STATS,
      rasterTotals,
      selectedArea: selectedAreaInfo.area,
      areaStats: selectedAreaInfo.stats,
      availableLayers: [
        "True Colour 2018 (10 m)",
        "True Colour 2025 (10 m)",
        "NDVI Change 2018–2025 (20 m)",
        "Urban Expansion Hotspots 2018–2025 (20 m)",
      ],
    });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">G</div>
          <div>
            <h2>GeoAI</h2>
          </div>
        </div>

        <nav>
          {navigation.map((item, index) => (
            <button
              key={item}
              className={`nav-item ${activeSection === item ? "active" : ""}`}
              onClick={() => navigateTo(item)}
            >
              <span>{["▦", "◉", "♧", "⌖", "◇"][index]}</span>
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{currentView.title}</h1>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="report-btn"
              onClick={handleGenerateReport}
            >
              ↓ Generate Report (PDF)
            </button>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme(isLight ? "dark" : "light")}
              aria-label={`Switch to ${isLight ? "dark" : "light"} theme`}
              aria-pressed={isLight}
            >
              <span>{isLight ? "☾" : "☀"}</span>
              {isLight ? "Dark mode" : "Light mode"}
            </button>
          </div>
        </header>

        {activeSection === "Overview" && (
          <>
            <section className="welcome">
              <div>
                <h2>Understanding how our cities change.</h2>
                <p>
                  Hyderabad urban expansion and vegetation analysis, 2018–2025.
                </p>
              </div>
            </section>

            <section className="section-heading">
              <div>
                <h2>Analysis overview</h2>
              </div>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => (
                <article className="stat-card" key={stat.label}>
                  <p className="stat-label">{stat.label}</p>
                  <h3>{stat.value}</h3>
                  <p className="stat-detail">{stat.detail}</p>
                </article>
              ))}
            </section>
          </>
        )}

        {(activeSection === "Satellite Comparison" ||
          activeSection === "Vegetation Analysis" ||
          activeSection === "Urban Expansion") && (
          <section className="section-intro-panel">
            <h2>{currentView.heading}</h2>
          </section>
        )}

        {activeSection === "Vegetation Analysis" && (
          <>
            <section className="detail-grid">
              <article className="stat-card">
                <p className="stat-label">Vegetation Decrease (ΔNDVI &lt; -0.1)</p>
                <h3>
                  {rasterTotals
                    ? `${rasterTotals.lossHa.toLocaleString()} ha`
                    : "6,680.69 ha"}
                </h3>
                <p className="stat-detail">
                  {rasterTotals
                    ? `${((rasterTotals.lossHa / rasterTotals.studiedHa) * 100).toFixed(1)}% of valid pixels · ${(rasterTotals.lossHa / 100).toFixed(2)} km²`
                    : "Original GEE threshold summary"}
                </p>
              </article>
              <article className="stat-card">
                <p className="stat-label">Vegetation Increase (ΔNDVI &gt; +0.1)</p>
                <h3>
                  {rasterTotals
                    ? `${rasterTotals.gainHa.toLocaleString()} ha`
                    : "Requires raster"}
                </h3>
                <p className="stat-detail">
                  {rasterTotals
                    ? `${((rasterTotals.gainHa / rasterTotals.studiedHa) * 100).toFixed(1)}% of valid pixels · ${(rasterTotals.gainHa / 100).toFixed(2)} km²`
                    : "Loading NDVI raster..."}
                </p>
              </article>
              <article className="stat-card">
                <p className="stat-label">Relatively Unchanged (-0.1 to +0.1)</p>
                <h3>
                  {rasterTotals
                    ? `${rasterTotals.unchangedHa.toLocaleString()} ha`
                    : "Requires raster"}
                </h3>
                <p className="stat-detail">
                  {rasterTotals
                    ? `${((rasterTotals.unchangedHa / rasterTotals.studiedHa) * 100).toFixed(1)}% of valid pixels · ${(rasterTotals.unchangedHa / 100).toFixed(2)} km²`
                    : "Loading NDVI raster..."}
                </p>
              </article>
            </section>

          </>
        )}

        {activeSection === "Urban Expansion" && (
          <>
            <section className="detail-grid">
              {currentView.cards.map((card) => (
                <article className="stat-card" key={card.title}>
                  <p className="stat-label">{card.title}</p>
                  <h3>{card.value}</h3>
                  <p className="stat-detail">{card.detail}</p>
                </article>
              ))}
            </section>

          </>
        )}

        {activeSection === "Satellite Comparison" && (
          <section className="detail-grid">
            {currentView.cards.map((card) => (
              <article className="stat-card" key={card.title}>
                <p className="stat-label">{card.title}</p>
                <h3>{card.value}</h3>
                <p className="stat-detail">{card.detail}</p>
              </article>
            ))}
          </section>
        )}

        {activeSection !== "Future Scope" && (
          <GeoAIMap
            selectedLayer={mapLayer}
            onSelectLayer={setMapLayer}
            theme={theme}
            onRasterTotals={handleRasterTotals}
            onAreaAnalyzed={handleAreaAnalyzed}
          />
        )}

        {(activeSection === "Overview" ||
          activeSection === "Vegetation Analysis" ||
          activeSection === "Urban Expansion") && (
          <AnalysisCharts
            rasterTotals={rasterTotals}
            studyStats={STUDY_STATS}
            selectedArea={selectedAreaInfo.area}
            areaStats={selectedAreaInfo.stats}
          />
        )}

        {activeSection === "Future Scope" && (
          <>
            <section className="section-heading">
              <div>
                <h2>What Can Be Added</h2>
              </div>
            </section>

            <section className="roadmap-grid">
              {futureFeatures.map((feature) => (
                <article className="roadmap-card" key={feature.title}>
                  <h3>{feature.title}</h3>
                  <p>{feature.detail}</p>
                </article>
              ))}
            </section>
          </>
        )}

      </main>
    </div>
  );
}
