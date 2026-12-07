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
  "Methodology",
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
  Methodology: {
    title: "Methodology & Limitations",
    subtitle: "Projects / Hyderabad / Methodology",
    defaultLayer: "true2018",
  },
};

const methodologySteps = [
  {
    step: "01",
    title: "Sentinel-2 Imagery Acquisition",
    detail:
      "Cloud-filtered 2018 and 2025 Sentinel-2 Surface Reflectance Harmonized (SR) composites collected via Google Earth Engine over 78.30°–78.50°E, 17.30°–17.50°N.",
  },
  {
    step: "02",
    title: "Cloud & Unwanted-Pixel Masking",
    detail:
      "QA/scene classification masks remove clouds, cloud shadows, and invalid edge pixels before computing indices; excluded pixels remain transparent NoData.",
  },
  {
    step: "03",
    title: "NDVI Calculation",
    detail:
      "Normalized Difference Vegetation Index is computed as NDVI = (B8 - B4) / (B8 + B4) using Near-Infrared (B8) and Red (B4) reflectance.",
  },
  {
    step: "04",
    title: "NDBI Calculation",
    detail:
      "Normalized Difference Built-up Index is computed as NDBI = (B11 - B8) / (B11 + B8) using Shortwave Infrared (B11) and Near-Infrared (B8).",
  },
  {
    step: "05",
    title: "2018–2025 Change Detection",
    detail:
      "Pixel-wise differences ΔNDVI = NDVI(2025) - NDVI(2018) and ΔNDBI = NDBI(2025) - NDBI(2018) measure surface shifts over the 7-year period.",
  },
  {
    step: "06",
    title: "Threshold-Based Classification",
    detail:
      "ΔNDVI < -0.1 is classified as vegetation decrease, ΔNDVI > +0.1 as vegetation increase, and -0.1 to +0.1 as minimal change.",
  },
  {
    step: "07",
    title: "Potential Hotspot Detection",
    detail:
      "Pixels meeting both vegetation loss (ΔNDVI < -0.1) and built-up index increase (ΔNDBI > +0.1) are flagged as binary (1) potential expansion hotspots.",
  },
  {
    step: "08",
    title: "Area Calculation & Limitations",
    detail:
      "Pixel counts at 20 m (0.04 ha/pixel) are summed into hectares and km², then checked against limitations before interpretation.",
  },
];

const limitations = [
  {
    title: "Seasonal Differences",
    detail:
      "Phenological shifts and rainfall variations between 2018 and 2025 composites can alter vegetation greenness independently of urban development.",
  },
  {
    title: "Residual Cloud & Atmospheric Effects",
    detail:
      "Thin haze, aerosols, or unmasked cloud edges can shift Red, NIR, and SWIR reflectance and slightly bias NDVI/NDBI values.",
  },
  {
    title: "Bare Soil & Non-Urban Surfaces in NDBI",
    detail:
      "Dry fallow farmland, cleared plots, quarries, and exposed rock exhibit high SWIR reflectance similar to built-up concrete, causing false NDBI positives.",
  },
  {
    title: "Two-Period Change Detection Limits",
    detail:
      "Comparing only 2018 and 2025 endpoints misses intermediate construction phases, temporary clearings, or post-clearing revegetation.",
  },
  {
    title: "Need for Independent Validation",
    detail:
      "Spectral indices indicate surface conditions rather than definitive land use; high-resolution imagery or field verification is required before policy decisions.",
  },
];

const futureFeatures = [
  {
    status: "Planned",
    title: "Annual Time-Series Slider",
    detail:
      "Inspect year-by-year Sentinel-2 composites from 2018 through 2025 instead of endpoint-only comparisons.",
  },
  {
    status: "Planned",
    title: "Land Cover Classification (LULC)",
    detail:
      "Supervised Random Forest classification separating Water, Dense Vegetation, Cropland, Bare Soil, and Built-up.",
  },
  {
    status: "Research",
    title: "2030 Growth Forecasting",
    detail:
      "Cellular Automata / Markov Chain modeling to project future urban sprawl pressure along outer ring corridors.",
  },
  {
    status: "Available",
    title: "Downloadable PDF Summary Reports",
    detail:
      "Export validated study-area metrics, methodology, limitations, and selected-area snapshots via the Generate Report button.",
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
    if (nextLayer && section !== "Methodology") {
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
            <span>EARTH OBSERVATION</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav>
          {navigation.map((item, index) => (
            <button
              key={item}
              className={`nav-item ${activeSection === item ? "active" : ""}`}
              onClick={() => navigateTo(item)}
            >
              <span>{["▦", "◉", "♧", "⌖", "☷"][index]}</span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="status-dot" />
          <div>
            <strong>Analysis ready</strong>
            <p>Sentinel-2 · 2018–2025</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">{currentView.subtitle}</span>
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
            <div className="period-badge">2018 — 2025</div>
          </div>
        </header>

        {activeSection === "Overview" && (
          <>
            <section className="welcome">
              <div>
                <span className="eyebrow">GEOAI PROJECT DASHBOARD</span>
                <h2>Understanding how our cities change.</h2>
                <p>
                  Monitoring vegetation change and potential urban expansion
                  within a 471.94 km² sample study region in Hyderabad using
                  Sentinel-2 Surface Reflectance imagery, Google Earth Engine,
                  and geospatial analysis.
                </p>
              </div>
              <div className="welcome-art" aria-hidden="true">
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />
                <div className="earth">🌐</div>
              </div>
            </section>

            <section className="section-heading">
              <div>
                <h2>Analysis overview</h2>
                <p>Original study-area results exported from Google Earth Engine (471.94 km²)</p>
              </div>
              <span className="live-badge">● ANALYSIS SUMMARY</span>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => (
                <article className="stat-card" key={stat.label}>
                  <div className="stat-top">
                    <span className="stat-icon">{stat.icon}</span>
                    <span className="stat-marker">↗</span>
                  </div>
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
            <span className="eyebrow">{currentView.eyebrow}</span>
            <h2>{currentView.heading}</h2>
            <p>{currentView.description}</p>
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

            <div className="validation-notice">
              <strong>Data Scope Note:</strong> Individual-year NDVI layers (2018 NDVI and 2025 NDVI) are not included in <code>public/data/</code>; only the 2018–2025 NDVI change raster is exported.
            </div>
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

            <div className="validation-notice warning">
              <strong>Verification Notice:</strong> Potential urban expansion hotspots combine NDVI decrease with NDBI increase. They do not directly detect buildings or confirm construction and require independent verification.
            </div>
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

        {activeSection !== "Methodology" && (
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

        {activeSection === "Overview" && (
          <>
            <section className="section-heading comparison-heading">
              <div>
                <h2>Explore the study</h2>
                <p>Select a section to explore the analysis workflow.</p>
              </div>
            </section>

            <section className="explore-grid">
              <button
                className="explore-card"
                onClick={() => navigateTo("Satellite Comparison")}
              >
                <span className="explore-icon">🛰️</span>
                <h3>Satellite comparison</h3>
                <p>Swipe or compare 2018 and 2025 imagery side-by-side.</p>
                <span className="explore-link">Explore section →</span>
              </button>

              <button
                className="explore-card"
                onClick={() => navigateTo("Vegetation Analysis")}
              >
                <span className="explore-icon">🌱</span>
                <h3>Vegetation analysis</h3>
                <p>Inspect NDVI gain, loss, and category distributions.</p>
                <span className="explore-link">Explore section →</span>
              </button>

              <button
                className="explore-card"
                onClick={() => navigateTo("Urban Expansion")}
              >
                <span className="explore-icon">🏗️</span>
                <h3>Urban expansion</h3>
                <p>Explore NDBI + NDVI potential expansion hotspots.</p>
                <span className="explore-link">Explore section →</span>
              </button>
            </section>
          </>
        )}

        {(activeSection === "Overview" || activeSection === "Methodology") && (
          <section className="methodology-panel">
            <div>
              <span className="eyebrow">WORKFLOW</span>
              <h2>From satellite data to spatial insights</h2>
              <p>
                The project combines Sentinel-2 Surface Reflectance Harmonized
                imagery, spectral indices (NDVI &amp; NDBI), and GIS raster
                processing to monitor surface changes within the selected
                Hyderabad sample study region (2018–2025).
              </p>
            </div>

            <div className="workflow">
              <div className="workflow-step">
                <span>01</span>
                <strong>Sentinel-2 SR</strong>
                <small>10 m &amp; 20 m optical bands</small>
              </div>
              <b>→</b>
              <div className="workflow-step">
                <span>02</span>
                <strong>GEE</strong>
                <small>Cloud masking &amp; indices</small>
              </div>
              <b>→</b>
              <div className="workflow-step">
                <span>03</span>
                <strong>QGIS</strong>
                <small>GeoTIFF export &amp; QA</small>
              </div>
              <b>→</b>
              <div className="workflow-step">
                <span>04</span>
                <strong>React</strong>
                <small>Interactive web explorer</small>
              </div>
            </div>
          </section>
        )}

        {activeSection === "Methodology" && (
          <>
            <section className="section-heading">
              <div>
                <h2>Spectral Indices &amp; Formulas</h2>
                <p>
                  NDVI indicates vegetation condition and NDBI indicates built-up
                  or bare surface reflectance; neither index alone conclusively
                  identifies land use.
                </p>
              </div>
            </section>

            <section className="formula-grid">
              <article className="formula-card">
                <span className="eyebrow">VEGETATION INDEX</span>
                <h3>NDVI = (B8 - B4) / (B8 + B4)</h3>
                <p>
                  Compares Near-Infrared (B8, reflected strongly by healthy leaves)
                  against Red (B4, absorbed by chlorophyll). Decreases &lt; -0.1
                  indicate vegetation loss; increases &gt; +0.1 indicate greening.
                </p>
              </article>

              <article className="formula-card">
                <span className="eyebrow">BUILT-UP INDEX</span>
                <h3>NDBI = (B11 - B8) / (B11 + B8)</h3>
                <p>
                  Compares Shortwave Infrared (B11) against Near-Infrared (B8).
                  Increases &gt; +0.1 highlight potential built-up expansion or
                  cleared/bare surfaces.
                </p>
              </article>
            </section>

            <section className="section-heading">
              <div>
                <h2>8-Step Processing Pipeline</h2>
                <p>End-to-end geospatial workflow from Google Earth Engine to web visualization</p>
              </div>
            </section>

            <section className="roadmap-grid">
              {methodologySteps.map((item) => (
                <article className="roadmap-card" key={item.step}>
                  <span className="roadmap-status">Step {item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </article>
              ))}
            </section>

            <section className="section-heading">
              <div>
                <h2>Study Limitations &amp; Interpretation</h2>
                <p>Important constraints when interpreting spectral change results</p>
              </div>
              <span className="live-badge">● LIMITATIONS</span>
            </section>

            <section className="roadmap-grid">
              {limitations.map((item) => (
                <article className="roadmap-card" key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </article>
              ))}
            </section>

            <section className="section-heading">
              <div>
                <h2>Future Features &amp; Roadmap</h2>
                <p>Planned enhancements beyond this 2018–2025 prototype</p>
              </div>
              <span className="live-badge">● ROADMAP</span>
            </section>

            <section className="roadmap-grid">
              {futureFeatures.map((feature) => (
                <article className="roadmap-card" key={feature.title}>
                  <span className="roadmap-status">{feature.status}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.detail}</p>
                </article>
              ))}
            </section>
          </>
        )}

        <footer>
          <span>GeoAI · Urban Expansion &amp; Green-Space Monitoring</span>
          <span>Hyderabad, Telangana · 2018–2025</span>
        </footer>
      </main>
    </div>
  );
}
