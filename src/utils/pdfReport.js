function sanitizePdfText(text) {
    return String(text)
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2192]/g, "->")
        .replace(/[\u2264]/g, "<=")
        .replace(/[\u2265]/g, ">=")
        .replace(/[\u00b2]/g, "^2")
        .replace(/[\u00b0]/g, " deg")
        .replace(/[\u0394]/g, "d")
        .replace(/[^\x20-\x7E]/g, " ")
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
}

function wrapText(text, maxChars) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
        if (!current) {
            current = word;
        } else if (current.length + 1 + word.length <= maxChars) {
            current += " " + word;
        } else {
            lines.push(current);
            current = word;
        }
    }
    if (current) lines.push(current);
    return lines;
}

function buildPdfDocument(pages) {
    const objects = [];
    const addObj = (body) => {
        objects.push(body);
        return objects.length;
    };

    const fontRegular = addObj(
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
    );
    const fontBold = addObj(
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"
    );

    const pageIds = [];
    const pagesPlaceholderIndex = addObj("");

    for (const contentStream of pages) {
        const streamId = addObj(
            `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`
        );
        const pageId = addObj(
            `<< /Type /Page /Parent ${pagesPlaceholderIndex} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${streamId} 0 R >>`
        );
        pageIds.push(pageId);
    }

    objects[pagesPlaceholderIndex - 1] =
        `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    const catalogId = addObj(
        `<< /Type /Catalog /Pages ${pagesPlaceholderIndex} 0 R >>`
    );

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
        offsets.push(pdf.length);
        pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return new Blob([pdf], { type: "application/pdf" });
}

export function generateProjectPdfReport({
    studyStats,
    rasterTotals,
    selectedArea,
    areaStats,
    availableLayers,
}) {
    const pages = [];
    let ops = [];
    let y = 790;

    const newPage = () => {
        pages.push(ops.join("\n"));
        ops = [];
        y = 790;
    };

    const ensureSpace = (needed) => {
        if (y - needed < 56) newPage();
    };

    const drawText = (text, x, yPos, { bold = false, size = 10, color = [0.12, 0.16, 0.24] } = {}) => {
        ops.push(
            `${color[0]} ${color[1]} ${color[2]} rg`,
            `BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${yPos} Td (${sanitizePdfText(text)}) Tj ET`
        );
    };

    const drawHeading = (title) => {
        ensureSpace(34);
        y -= 10;
        ops.push("0.85 0.90 0.94 RG 0.8 w", `48 ${y + 12} m 547 ${y + 12} l S`);
        drawText(title, 48, y - 4, { bold: true, size: 12.5, color: [0.06, 0.09, 0.16] });
        y -= 22;
    };

    const drawParagraph = (text, { bold = false, size = 9.5, indent = 48 } = {}) => {
        const lines = wrapText(text, Math.floor((547 - indent) / (size * 0.52)));
        for (const line of lines) {
            ensureSpace(14);
            drawText(line, indent, y, { bold, size });
            y -= 13;
        }
        y -= 3;
    };

    // Header banner
    ops.push("0.05 0.08 0.14 rg", "48 738 499 64 re f");
    drawText("GeoAI-Based Urban Expansion & Green-Space Loss Monitoring", 62, 776, {
        bold: true,
        size: 14,
        color: [0.72, 0.95, 0.42],
    });
    drawText(
        `Hyderabad, Telangana, India (2018-2025) | Generated ${new Date().toISOString().slice(0, 10)}`,
        62,
        754,
        { size: 9.5, color: [0.85, 0.90, 0.96] }
    );
    y = 716;

    drawHeading("1. Study Area & Data Sources");
    drawParagraph(
        "Region: Selected sample study region in Hyderabad, Telangana, India | Coordinates: 78.30 deg E to 78.50 deg E, 17.30 deg N to 17.50 deg N (EPSG:32644 / UTM Zone 44N) | Sample Study Area: 471.94 km^2 (subset of the Hyderabad region)."
    );
    drawParagraph(
        "Data Source: Google Earth Engine (COPERNICUS/S2_SR_HARMONIZED, Sentinel-2 Surface Reflectance Harmonized imagery for 2018 and 2025, 10 m RGB and 20 m spectral analysis)."
    );
    drawParagraph(
        `Available Exported Map Layers: ${availableLayers.join(", ")}. Unavailable Separate Layers: Individual-year NDVI_2018.tif / NDVI_2025.tif and separate NDBI decrease rasters were not included in public/data/ and are therefore not fabricated.`
    );

    drawHeading("2. Validated Study-Area Statistics (Original Study Area)");
    drawParagraph(
        `GEE Study-Area Summary -> Study Area: ${studyStats.studyAreaKm2} km^2 | Vegetation Decrease (dNDVI < -0.1): ${studyStats.vegetationDecreaseHa.toLocaleString()} ha | Potential Built-up Increase (dNDBI > +0.1): ${studyStats.builtupIncreaseHa.toLocaleString()} ha | Potential Expansion Hotspots: ${studyStats.hotspotHa.toLocaleString()} ha.`,
        { bold: true }
    );

    if (rasterTotals) {
        const lossPct = ((rasterTotals.lossHa / rasterTotals.studiedHa) * 100).toFixed(1);
        const gainPct = ((rasterTotals.gainHa / rasterTotals.studiedHa) * 100).toFixed(1);
        const unchPct = ((rasterTotals.unchangedHa / rasterTotals.studiedHa) * 100).toFixed(1);
        const hotPct = ((rasterTotals.hotspotHa / rasterTotals.studiedHa) * 100).toFixed(1);

        drawParagraph(
            `Raster Grid Validation (20 m pixels, ${rasterTotals.studiedHa.toLocaleString()} ha valid land): Vegetation Decrease = ${rasterTotals.lossHa.toLocaleString()} ha (${lossPct}%), Vegetation Increase = ${rasterTotals.gainHa.toLocaleString()} ha (${gainPct}%), Minimal Change = ${rasterTotals.unchangedHa.toLocaleString()} ha (${unchPct}%), Expansion Hotspots = ${rasterTotals.hotspotHa.toLocaleString()} ha (${hotPct}%), Mean dNDVI = ${rasterTotals.meanNdviChange}.`
        );

        // Vector bar chart in PDF
        ensureSpace(100);
        const chartBars = [
            { label: "Vegetation Decrease", val: rasterTotals.lossHa, color: [0.93, 0.27, 0.27] },
            { label: "Vegetation Increase", val: rasterTotals.gainHa, color: [0.13, 0.77, 0.37] },
            { label: "Minimal Change", val: rasterTotals.unchangedHa, color: [0.58, 0.64, 0.72] },
            { label: "Expansion Hotspots", val: rasterTotals.hotspotHa, color: [0.91, 0.11, 1.0] },
        ];
        const maxVal = Math.max(1, ...chartBars.map((b) => b.val));
        for (const bar of chartBars) {
            const barW = Math.max(4, (bar.val / maxVal) * 260);
            drawText(bar.label, 52, y, { size: 9 });
            ops.push(
                `${bar.color[0]} ${bar.color[1]} ${bar.color[2]} rg`,
                `175 ${y - 2} ${barW.toFixed(1)} 9 re f`
            );
            drawText(`${bar.val.toLocaleString()} ha`, 445, y, { size: 9 });
            y -= 16;
        }
        y -= 6;
    } else {
        drawParagraph("Raster grid totals: Not available at export time.");
    }

    if (selectedArea && areaStats?.validPixels > 0) {
        drawHeading(`3. Selected Sub-Area Snapshot: ${selectedArea.name}`);
        drawParagraph(
            `Analyzed Footprint (${areaStats.analyzedHa.toFixed(1)} ha): Vegetation Decrease = ${areaStats.vegLossHa.toFixed(1)} ha (${areaStats.vegLossPct.toFixed(1)}%), Vegetation Increase = ${areaStats.vegGainHa.toFixed(1)} ha (${areaStats.vegGainPct.toFixed(1)}%), Expansion Hotspots = ${areaStats.hotspotHa.toFixed(1)} ha (${areaStats.hotspotPct.toFixed(1)}%), Mean dNDVI = ${areaStats.meanNdviChange.toFixed(3)}.`
        );
    }

    drawHeading("4. Methodology & Spectral Formulas");
    drawParagraph(
        "1) Sentinel-2 SR Harmonized acquisition (2018 & 2025); 2) Cloud and unwanted-pixel masking; 3) NDVI = (B8 - B4) / (B8 + B4); 4) NDBI = (B11 - B8) / (B11 + B8); 5) Two-period change detection (2018 to 2025); 6) Threshold classification (dNDVI < -0.1 decrease, > +0.1 increase, -0.1 to +0.1 minimal change); 7) Potential hotspot detection where dNDVI < -0.1 and dNDBI > +0.1; 8) Area calculation in hectares and km^2."
    );
    drawParagraph(
        "Note: NDVI indicates vegetation condition and NDBI indicates built-up or bare surface reflectance characteristics. Neither index alone conclusively identifies land use."
    );

    drawHeading("5. Interpretation & Limitations");
    drawParagraph(
        "Potential urban expansion hotspots highlight candidate areas of green-space conversion and built-up reflectance growth, primarily along western and southern growth corridors, rather than definitive proof of building construction."
    );
    drawParagraph(
        "Limitations: (a) Seasonal moisture/phenology differences between 2018 and 2025 composites; (b) Residual cloud, haze, or atmospheric artifacts; (c) Bare soil, dry cropland, and exposed rock can mimic high NDBI values; (d) Two-period endpoint comparison misses intermediate transitions; (e) Independent ground-truth or high-resolution verification is required."
    );

    pages.push(ops.join("\n"));
    const blob = buildPdfDocument(pages);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "GeoAI_Hyderabad_Urban_Expansion_Report.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
