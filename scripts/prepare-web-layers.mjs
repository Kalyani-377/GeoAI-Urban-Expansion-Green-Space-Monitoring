import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import parseGeoraster from "georaster";
import proj4 from "proj4";

proj4.defs("EPSG:32644", "+proj=utm +zone=44 +datum=WGS84 +units=m +no_defs");

const STUDY_BOUNDS = {
    west: 78.30,
    south: 17.30,
    east: 78.50,
    north: 17.50,
};

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return c;
});

function crc32(buf) {
    let c = -1;
    for (let i = 0; i < buf.length; i++) {
        c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
    }
    return (c ^ -1) >>> 0;
}

function pngChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const t = Buffer.from(type);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, crc]);
}

function writeRgbaPng(filePath, width, height, rgbaBuffer) {
    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;

    const stride = 1 + width * 4;
    const raw = Buffer.alloc(height * stride);
    for (let y = 0; y < height; y++) {
        const rowOffset = y * stride;
        raw[rowOffset] = 0;
        rgbaBuffer.copy(raw, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
    }

    const idat = zlib.deflateSync(raw, { level: 9 });
    const png = Buffer.concat([
        sig,
        pngChunk("IHDR", ihdr),
        pngChunk("IDAT", idat),
        pngChunk("IEND", Buffer.alloc(0)),
    ]);
    fs.writeFileSync(filePath, png);
}

async function readTiff(filePath) {
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return parseGeoraster(ab);
}

function getStudyMercatorBounds() {
    const sw = proj4("EPSG:4326", "EPSG:3857", [STUDY_BOUNDS.west, STUDY_BOUNDS.south]);
    const ne = proj4("EPSG:4326", "EPSG:3857", [STUDY_BOUNDS.east, STUDY_BOUNDS.north]);
    return {
        bounds4326: [
            [STUDY_BOUNDS.south, STUDY_BOUNDS.west],
            [STUDY_BOUNDS.north, STUDY_BOUNDS.east],
        ],
        mercator: {
            xmin: sw[0],
            ymin: sw[1],
            xmax: ne[0],
            ymax: ne[1],
        },
    };
}

function sampleUtm(gr, xUtm, yUtm) {
    const col = Math.floor((xUtm - gr.xmin) / gr.pixelWidth);
    const row = Math.floor((gr.ymax - yUtm) / gr.pixelHeight);
    if (col < 0 || col >= gr.width || row < 0 || row >= gr.height) return null;
    return [row, col];
}

function stretchSentinelBand(value, min, max, gamma) {
    const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
    return Math.round(Math.pow(normalized, 1 / gamma) * 255);
}

function renderWarpedPng(gr, mercator, outWidth, outHeight, colorFn) {
    const rgba = Buffer.alloc(outWidth * outHeight * 4);
    const dx = (mercator.xmax - mercator.xmin) / outWidth;
    const dy = (mercator.ymax - mercator.ymin) / outHeight;
    const toUtm = proj4("EPSG:3857", "EPSG:32644");

    for (let py = 0; py < outHeight; py++) {
        const y3857 = mercator.ymax - (py + 0.5) * dy;
        for (let px = 0; px < outWidth; px++) {
            const x3857 = mercator.xmin + (px + 0.5) * dx;
            const [xUtm, yUtm] = toUtm.forward([x3857, y3857]);
            const rc = sampleUtm(gr, xUtm, yUtm);
            if (!rc) continue;
            const [row, col] = rc;
            const color = colorFn(gr, row, col);
            if (!color) continue;
            const idx = (py * outWidth + px) * 4;
            rgba[idx] = color[0];
            rgba[idx + 1] = color[1];
            rgba[idx + 2] = color[2];
            rgba[idx + 3] = color[3];
        }
    }
    return rgba;
}

function renderWarpedPng4326(gr, mercator, outWidth, outHeight, colorFn) {
    const rgba = Buffer.alloc(outWidth * outHeight * 4);
    const dx = (mercator.xmax - mercator.xmin) / outWidth;
    const dy = (mercator.ymax - mercator.ymin) / outHeight;
    const to4326 = proj4("EPSG:3857", "EPSG:4326");

    for (let py = 0; py < outHeight; py++) {
        const y3857 = mercator.ymax - (py + 0.5) * dy;
        for (let px = 0; px < outWidth; px++) {
            const x3857 = mercator.xmin + (px + 0.5) * dx;
            const [lon, lat] = to4326.forward([x3857, y3857]);
            const col = Math.floor((lon - gr.xmin) / gr.pixelWidth);
            const row = Math.floor((gr.ymax - lat) / gr.pixelHeight);
            if (col < 0 || col >= gr.width || row < 0 || row >= gr.height) continue;
            const color = colorFn(gr, row, col);
            if (!color) continue;
            const idx = (py * outWidth + px) * 4;
            rgba[idx] = color[0];
            rgba[idx + 1] = color[1];
            rgba[idx + 2] = color[2];
            rgba[idx + 3] = color[3];
        }
    }
    return rgba;
}

const dataDir = path.resolve("public/data");
const outDir = path.join(dataDir, "web");
fs.mkdirSync(outDir, { recursive: true });

console.log("Reading GeoTIFFs...");
const [
    gr2018,
    gr2025,
    grNdvi,
    grHotspots,
    grNdvi2018,
    grNdvi2025,
    grNdbi2018,
    grNdbi2025,
    grLc2018,
    grLc2025,
] = await Promise.all([
    readTiff(path.join(dataDir, "True_Colour_2018.tif")),
    readTiff(path.join(dataDir, "True_Colour_2025.tif")),
    readTiff(path.join(dataDir, "NDVI_Change_2018_2025.tif")),
    readTiff(path.join(dataDir, "Urban_Expansion_Hotspots_2018_2025.tif")),
    readTiff(path.join(dataDir, "ndvi_2018.tif")),
    readTiff(path.join(dataDir, "ndvi_2025.tif")),
    readTiff(path.join(dataDir, "ndbi_2018.tif")),
    readTiff(path.join(dataDir, "ndbi_2025.tif")),
    readTiff(path.join(dataDir, "landcover_2018.tif")),
    readTiff(path.join(dataDir, "landcover_2025.tif")),
]);

const studyGeo = getStudyMercatorBounds();

const rgbWidth = 1280;
const rgbHeight = Math.round(
    rgbWidth *
        ((studyGeo.mercator.ymax - studyGeo.mercator.ymin) /
            (studyGeo.mercator.xmax - studyGeo.mercator.xmin))
);

console.log(`Rendering True Colour 2018 (${rgbWidth}x${rgbHeight})...`);
const rgba2018 = renderWarpedPng(
    gr2018,
    studyGeo.mercator,
    rgbWidth,
    rgbHeight,
    (gr, row, col) => {
        const r = gr.values[0][row][col];
        const g = gr.values[1][row][col];
        const b = gr.values[2][row][col];
        if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
            return null;
        }
        return [
            stretchSentinelBand(r, 250, 2500, 1.6),
            stretchSentinelBand(g, 250, 2500, 1.6),
            stretchSentinelBand(b, 250, 2500, 1.6),
            255,
        ];
    }
);
writeRgbaPng(path.join(outDir, "true_2018.png"), rgbWidth, rgbHeight, rgba2018);

console.log(`Rendering True Colour 2025 (${rgbWidth}x${rgbHeight})...`);
const rgba2025 = renderWarpedPng(
    gr2025,
    studyGeo.mercator,
    rgbWidth,
    rgbHeight,
    (gr, row, col) => {
        const r = gr.values[0][row][col];
        const g = gr.values[1][row][col];
        const b = gr.values[2][row][col];
        if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
            return null;
        }
        return [
            stretchSentinelBand(r, 320, 2700, 1.6),
            stretchSentinelBand(g, 320, 2700, 1.6),
            stretchSentinelBand(b, 320, 2700, 1.6),
            255,
        ];
    }
);
writeRgbaPng(path.join(outDir, "true_2025.png"), rgbWidth, rgbHeight, rgba2025);

const anWidth = 1080;
const anHeight = Math.round(
    anWidth *
        ((studyGeo.mercator.ymax - studyGeo.mercator.ymin) /
            (studyGeo.mercator.xmax - studyGeo.mercator.xmin))
);

console.log(`Rendering NDVI Change (${anWidth}x${anHeight})...`);
const rgbaNdvi = renderWarpedPng(
    grNdvi,
    studyGeo.mercator,
    anWidth,
    anHeight,
    (gr, row, col) => {
        const v = gr.values[0][row][col];
        if (!Number.isFinite(v)) return null;
        if (v < -0.1) return [239, 68, 68, 225];
        if (v > 0.1) return [34, 197, 94, 225];
        return [148, 163, 184, 115];
    }
);
writeRgbaPng(path.join(outDir, "ndvi_change.png"), anWidth, anHeight, rgbaNdvi);

console.log(`Rendering Urban Expansion Hotspots (${anWidth}x${anHeight})...`);
const rgbaHotspots = renderWarpedPng(
    grHotspots,
    studyGeo.mercator,
    anWidth,
    anHeight,
    (gr, row, col) => {
        const nv = grNdvi.values[0][row]?.[col];
        const v = gr.values[0][row][col];
        if (Number.isFinite(nv) && Number.isFinite(v) && v === 1) {
            return [232, 28, 255, 240];
        }
        return null;
    }
);
writeRgbaPng(path.join(outDir, "hotspots.png"), anWidth, anHeight, rgbaHotspots);

const ndviColor = (gr, row, col) => {
    const v = gr.values[0][row][col];
    if (!Number.isFinite(v)) return null;
    if (v < 0) return [59, 130, 246, 210];
    if (v < 0.15) return [214, 184, 141, 200];
    if (v < 0.3) return [163, 230, 53, 215];
    if (v < 0.5) return [34, 197, 94, 225];
    return [21, 128, 61, 235];
};

const ndbiColor = (gr, row, col) => {
    const v = gr.values[0][row][col];
    if (!Number.isFinite(v)) return null;
    if (v < -0.15) return [14, 165, 233, 210];
    if (v < 0) return [100, 116, 139, 145];
    if (v < 0.1) return [245, 158, 11, 210];
    return [239, 68, 68, 230];
};

const lcColor = (gr, row, col) => {
    const v = gr.values[0][row][col];
    if (!Number.isFinite(v)) return null;
    if (v === 0) return [59, 130, 246, 225];
    if (v === 1) return [34, 197, 94, 225];
    if (v === 2) return [239, 68, 68, 225];
    if (v === 3) return [234, 179, 8, 220];
    return null;
};

console.log(`Rendering NDVI 2018 & 2025 (${anWidth}x${anHeight})...`);
writeRgbaPng(
    path.join(outDir, "ndvi_2018.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grNdvi2018, studyGeo.mercator, anWidth, anHeight, ndviColor)
);
writeRgbaPng(
    path.join(outDir, "ndvi_2025.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grNdvi2025, studyGeo.mercator, anWidth, anHeight, ndviColor)
);

console.log(`Rendering NDBI 2018 & 2025 (${anWidth}x${anHeight})...`);
writeRgbaPng(
    path.join(outDir, "ndbi_2018.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grNdbi2018, studyGeo.mercator, anWidth, anHeight, ndbiColor)
);
writeRgbaPng(
    path.join(outDir, "ndbi_2025.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grNdbi2025, studyGeo.mercator, anWidth, anHeight, ndbiColor)
);

console.log(`Rendering Land Cover 2018 & 2025 (${anWidth}x${anHeight})...`);
writeRgbaPng(
    path.join(outDir, "landcover_2018.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grLc2018, studyGeo.mercator, anWidth, anHeight, lcColor)
);
writeRgbaPng(
    path.join(outDir, "landcover_2025.png"),
    anWidth,
    anHeight,
    renderWarpedPng4326(grLc2025, studyGeo.mercator, anWidth, anHeight, lcColor)
);

// Compute Land Cover & NDBI Change totals inside 78.30..78.50 x 17.30..17.50
const lc2018Counts = [0, 0, 0, 0];
const lc2025Counts = [0, 0, 0, 0];
let lcValid = 0;
let ndbiValid = 0;
let ndbiInc = 0;
let ndbiDec = 0;
let ndbi2018Sum = 0;
let ndbi2025Sum = 0;
let ndvi2018Sum = 0;
let ndvi2025Sum = 0;

for (let r = 0; r < grLc2018.height; r++) {
    const lat = grLc2018.ymax - (r + 0.5) * grLc2018.pixelHeight;
    if (lat < STUDY_BOUNDS.south || lat > STUDY_BOUNDS.north) continue;
    for (let c = 0; c < grLc2018.width; c++) {
        const lon = grLc2018.xmin + (c + 0.5) * grLc2018.pixelWidth;
        if (lon < STUDY_BOUNDS.west || lon > STUDY_BOUNDS.east) continue;

        const c18 = grLc2018.values[0][r][c];
        const c25 = grLc2025.values[0][r][c];
        if (c18 >= 0 && c18 <= 3 && c25 >= 0 && c25 <= 3) {
            lc2018Counts[c18] += 1;
            lc2025Counts[c25] += 1;
            lcValid += 1;
        }

        const b18 = grNdbi2018.values[0][r][c];
        const b25 = grNdbi2025.values[0][r][c];
        const v18 = grNdvi2018.values[0][r][c];
        const v25 = grNdvi2025.values[0][r][c];
        if (Number.isFinite(b18) && Number.isFinite(b25)) {
            ndbiValid += 1;
            ndbi2018Sum += b18;
            ndbi2025Sum += b25;
            const dNdbi = b25 - b18;
            if (dNdbi > 0.1) ndbiInc += 1;
            else if (dNdbi < -0.1) ndbiDec += 1;
        }
        if (Number.isFinite(v18) && Number.isFinite(v25)) {
            ndvi2018Sum += v18;
            ndvi2025Sum += v25;
        }
    }
}
const lcPixelHa = (47194 / Math.max(1, lcValid)); // exact area scaling across 471.94 km2 study footprint

// Build compact analysis grid strictly masked to the 78.30..78.50 x 17.30..17.50 study boundary
const blockSize = 6;
const gridCols = Math.ceil(grNdvi.width / blockSize);
const gridRows = Math.ceil(grNdvi.height / blockSize);
const totalCells = gridCols * gridRows;
const lossArr = new Array(totalCells).fill(0);
const gainArr = new Array(totalCells).fill(0);
const hotArr = new Array(totalCells).fill(0);
const validArr = new Array(totalCells).fill(0);
const ndviSumArr = new Array(totalCells).fill(0);

const to4326 = proj4("EPSG:32644", "EPSG:4326");
let totalValid = 0;
let totalLoss = 0;
let totalGain = 0;
let totalUnchanged = 0;
let totalHotspot = 0;
let totalNdviSum = 0;

for (let r = 0; r < grNdvi.height; r++) {
    const grRow = Math.floor(r / blockSize);
    const ndviRow = grNdvi.values[0][r];
    const hotRow = grHotspots.values[0][r];
    const yUtm = grNdvi.ymax - (r + 0.5) * grNdvi.pixelHeight;

    for (let c = 0; c < grNdvi.width; c++) {
        const xUtm = grNdvi.xmin + (c + 0.5) * grNdvi.pixelWidth;
        const [lon, lat] = to4326.forward([xUtm, yUtm]);
        if (
            lon < STUDY_BOUNDS.west ||
            lon > STUDY_BOUNDS.east ||
            lat < STUDY_BOUNDS.south ||
            lat > STUDY_BOUNDS.north
        ) {
            continue;
        }

        const grCol = Math.floor(c / blockSize);
        const idx = grRow * gridCols + grCol;
        const nv = ndviRow[c];
        if (Number.isFinite(nv)) {
            validArr[idx] += 1;
            ndviSumArr[idx] += nv;
            totalValid += 1;
            totalNdviSum += nv;
            if (nv < -0.1) {
                lossArr[idx] += 1;
                totalLoss += 1;
            } else if (nv > 0.1) {
                gainArr[idx] += 1;
                totalGain += 1;
            } else {
                totalUnchanged += 1;
            }

            const hv = hotRow[c];
            if (Number.isFinite(hv) && hv === 1) {
                hotArr[idx] += 1;
                totalHotspot += 1;
            }
        }
    }
}

const pixelAreaHa = (grNdvi.pixelWidth * grNdvi.pixelHeight) / 10000;
const ndviMeanScaled = ndviSumArr.map((sum, i) =>
    validArr[i] > 0 ? Math.round((sum / validArr[i]) * 1000) : 0
);

const utmSw = proj4("EPSG:4326", "EPSG:32644", [STUDY_BOUNDS.west, STUDY_BOUNDS.south]);
const utmNe = proj4("EPSG:4326", "EPSG:32644", [STUDY_BOUNDS.east, STUDY_BOUNDS.north]);

// Also compute cell center WGS84 bounds from raster UTM grid so frontend lookup aligns 1:1
const rasterSw = proj4("EPSG:32644", "EPSG:4326", [grNdvi.xmin, grNdvi.ymin]);
const rasterNe = proj4("EPSG:32644", "EPSG:4326", [grNdvi.xmax, grNdvi.ymax]);

const analysisGrid = {
    bounds: studyGeo.bounds4326,
    rgbBounds: studyGeo.bounds4326,
    rasterBounds: [
        [rasterSw[1], rasterSw[0]],
        [rasterNe[1], rasterNe[0]],
    ],
    utm: {
        xmin: grNdvi.xmin,
        xmax: grNdvi.xmax,
        ymin: grNdvi.ymin,
        ymax: grNdvi.ymax,
        studyUtmBbox: [utmSw[0], utmSw[1], utmNe[0], utmNe[1]],
        pixelWidth: grNdvi.pixelWidth,
        pixelHeight: grNdvi.pixelHeight,
        blockSize,
        gridCols,
        gridRows,
        pixelAreaHa,
    },
    totals: {
        validPixels: totalValid,
        lossPixels: totalLoss,
        gainPixels: totalGain,
        unchangedPixels: totalUnchanged,
        hotspotPixels: totalHotspot,
        studiedHa: Number((totalValid * pixelAreaHa).toFixed(2)),
        lossHa: Number((totalLoss * pixelAreaHa).toFixed(2)),
        gainHa: Number((totalGain * pixelAreaHa).toFixed(2)),
        unchangedHa: Number((totalUnchanged * pixelAreaHa).toFixed(2)),
        hotspotHa: Number((totalHotspot * pixelAreaHa).toFixed(2)),
        meanNdviChange: totalValid > 0 ? Number((totalNdviSum / totalValid).toFixed(4)) : 0,
        ndbiIncreaseHa: Number((ndbiInc * lcPixelHa).toFixed(2)),
        ndbiDecreaseHa: Number((ndbiDec * lcPixelHa).toFixed(2)),
        meanNdbi2018: ndbiValid > 0 ? Number((ndbi2018Sum / ndbiValid).toFixed(4)) : 0,
        meanNdbi2025: ndbiValid > 0 ? Number((ndbi2025Sum / ndbiValid).toFixed(4)) : 0,
        meanNdvi2018: ndbiValid > 0 ? Number((ndvi2018Sum / ndbiValid).toFixed(4)) : 0,
        meanNdvi2025: ndbiValid > 0 ? Number((ndvi2025Sum / ndbiValid).toFixed(4)) : 0,
        landCover: {
            water2018Ha: Number((lc2018Counts[0] * lcPixelHa).toFixed(2)),
            veg2018Ha: Number((lc2018Counts[1] * lcPixelHa).toFixed(2)),
            built2018Ha: Number((lc2018Counts[2] * lcPixelHa).toFixed(2)),
            bare2018Ha: Number((lc2018Counts[3] * lcPixelHa).toFixed(2)),
            water2025Ha: Number((lc2025Counts[0] * lcPixelHa).toFixed(2)),
            veg2025Ha: Number((lc2025Counts[1] * lcPixelHa).toFixed(2)),
            built2025Ha: Number((lc2025Counts[2] * lcPixelHa).toFixed(2)),
            bare2025Ha: Number((lc2025Counts[3] * lcPixelHa).toFixed(2)),
        },
    },
    loss: lossArr,
    gain: gainArr,
    hot: hotArr,
    valid: validArr,
    ndviMeanScaled,
};

fs.writeFileSync(
    path.join(outDir, "analysis-grid.json"),
    JSON.stringify(analysisGrid)
);

for (const f of fs.readdirSync(outDir)) {
    const stat = fs.statSync(path.join(outDir, f));
    console.log(`  ${f}: ${(stat.size / 1024).toFixed(1)} KB`);
}
console.log("Totals strictly inside study bounds:", analysisGrid.totals);
