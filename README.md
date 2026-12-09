# 🌍 GeoAI-Based Urban Expansion & Green-Space Monitoring

A GeoAI project that uses Sentinel-2 satellite imagery, Google Earth Engine, Random Forest classification, and an interactive React dashboard to monitor urban expansion and vegetation changes in Hyderabad, Telangana, India, between 2018 and 2025.

## 📌 Project Overview

Rapid urbanization can lead to changes in land cover, vegetation loss, and the expansion of built-up areas.

This project analyzes satellite imagery from 2018 and 2025 to monitor vegetation changes, examine built-up land patterns, classify land cover, and identify potential urban expansion hotspots.

Google Earth Engine is used for geospatial processing and analysis, while a React-based dashboard provides interactive visualization of the results.

## 🎯 Objectives

- Monitor vegetation changes between 2018 and 2025.
- Analyze built-up area patterns using satellite-derived indices.
- Calculate NDVI and NDBI.
- Apply Random Forest classification for land-cover mapping.
- Assess classification performance using accuracy metrics.
- Identify potential urban expansion hotspots.
- Visualize geospatial results through an interactive dashboard.

## 📍 Study Area

- **Location:** Hyderabad, Telangana, India
- **Study Period:** 2018–2025

The analysis focuses on a selected study region within Hyderabad.

## 🛰️ Data Sources

### Sentinel-2 Surface Reflectance
Satellite imagery used for vegetation analysis, built-up area analysis, and land-cover classification.

### ESA WorldCover 2021
Used as a reference dataset for preparing land-cover labels for Random Forest classification.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Google Earth Engine | Satellite data processing and geospatial analysis |
| Sentinel-2 | Satellite imagery |
| NDVI | Vegetation analysis |
| NDBI | Built-up area analysis |
| Random Forest | Land-cover classification |
| ESA WorldCover | Reference land-cover labels |
| React | Frontend dashboard |
| JavaScript | Application logic |
| Leaflet | Interactive mapping |
| GeoTIFF | Raster data storage and visualization |

## 🔬 Methodology

### 1. Satellite Data Collection
Sentinel-2 Surface Reflectance imagery is collected for 2018 and 2025.

### 2. Image Preprocessing
Cloud masking and image compositing are used to prepare satellite imagery for analysis.

### 3. NDVI Analysis

The Normalized Difference Vegetation Index is used to examine vegetation patterns.

**Formula:**

NDVI = (NIR - Red) / (NIR + Red)

Sentinel-2 bands:
- NIR: B8
- Red: B4

NDVI change is calculated as:

NDVI Change = NDVI 2025 - NDVI 2018

### 4. NDBI Analysis

The Normalized Difference Built-up Index is used to examine built-up patterns.

**Formula:**

NDBI = (SWIR - NIR) / (SWIR + NIR)

Sentinel-2 bands:
- SWIR: B11
- NIR: B8

NDBI is an indicator of built-up patterns, not a definitive detector of urban development.

### 5. Land-Cover Classification

A Random Forest classifier is used to classify the study region into four categories.

| Class Value | Land-Cover Category |
|---|---|
| 0 | Water |
| 1 | Vegetation |
| 2 | Built-up |
| 3 | Bare land |

ESA WorldCover 2021 is used to derive the reference labels.

### 6. Accuracy Assessment

Classification performance is evaluated using:

- Confusion matrix
- Overall accuracy
- Producer's accuracy
- User's accuracy
- Kappa coefficient

### 7. Change Detection

NDVI, NDBI, and land-cover classification results are analyzed to investigate vegetation changes and potential urban expansion.

### 8. Hotspot Identification

Areas showing selected combinations of vegetation decrease and built-up index increase are identified as potential urban expansion hotspots.

These hotspots require further verification and do not automatically represent confirmed construction sites.

### 9. Interactive Visualization

Processed raster datasets are exported from Google Earth Engine and integrated into the React dashboard.

## 🗺️ Dashboard Features

- True-colour satellite imagery for 2018 and 2025.
- Comparison of 2018 and 2025 imagery.
- NDVI maps for both years.
- NDVI change visualization.
- NDBI maps for both years.
- Land-cover classification maps.
- Potential urban expansion hotspot mapping.
- Interactive location search.
- Radius-based spatial analysis and statistics.

## 📊 Preliminary Classification Results

| Metric | Result |
|---|---:|
| Validation samples | 601 |
| Correctly classified samples | 469 |
| Overall Accuracy | 78.04% |
| Kappa Coefficient | Approximately 0.707 |

These results represent preliminary agreement with the reference labels used in the current validation workflow. They do not independently establish the real-world accuracy of both the 2018 and 2025 maps.

## 🔄 Project Workflow

```text
Sentinel-2 Satellite Imagery
            |
            v
Google Earth Engine
            |
            v
Image Preprocessing
            |
            v
NDVI and NDBI Calculation
            |
            v
Random Forest Classification
            |
            v
Change Detection
            |
            v
Urban Expansion Hotspot Analysis
            |
            v
Accuracy Assessment
            |
            v
GeoTIFF Export
            |
            v
React Interactive Dashboard

GeoAI-Urban-Expansion-Green-Space-Monitoring/
│
├── public/
│   └── data/
│       ├── True_Colour_2018.tif
│       ├── True_Colour_2025.tif
│       ├── NDVI_Change_2018_2025.tif
│       ├── ndvi_2018.tif
│       ├── ndvi_2025.tif
│       ├── ndbi_2018.tif
│       ├── ndbi_2025.tif
│       ├── landcover_2018.tif
│       ├── landcover_2025.tif
│       └── Urban_Expansion_Hotspots_2018_2025.tif
│
├── src/
│   ├── App.jsx
│   └── GeoMap.jsx
│
├── gee/
│   └── urban_expansion_analysis.js
│
├── package.json
├── index.html
├── vite.config.js
├── .gitignore
└── README.md
## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- npm
- Git (optional)

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL

### 2. Navigate to the Project Directory
```bash
cd YOUR_PROJECT_DIRECTORY

###3.Install Dependencies
```bash
npm install
## ⚠️ Limitations

- The analysis covers a selected study region rather than all of Hyderabad.
- NDVI and NDBI cannot independently confirm land-cover transitions.
- ESA WorldCover 2021 does not provide independent, year-specific reference labels for both study years.
- A random validation split can overestimate model performance when nearby pixels occur in both training and validation sets.
- Potential urban expansion hotspots require further investigation.
- Results depend on satellite imagery quality, preprocessing, classification settings, and the selected study period.

---

## 🚀 Future Improvements

- Independent, year-specific classification validation.
- Spatially separated training and validation samples.
- More detailed land-cover transition analysis.
- Analysis of additional years.
- Improved separation of bare land and built-up areas.
- Automated updating of raster outputs and dashboard statistics.

---

## 👩‍💻 Author

**Project:** GeoAI-Based Urban Expansion & Green-Space Monitoring  
**Study Area:** Hyderabad, Telangana, India  
**Technologies:** Google Earth Engine, Sentinel-2, Random Forest, React, JavaScript, Leaflet

---

## 📜 Disclaimer

This project is intended for educational and research purposes. The results support exploratory geospatial analysis and should not be treated as definitive evidence of construction activity or as a substitute for independent land-cover validation.
