
let dynamicRiskChart = null;
let currentReportData = null;
let currentAssessmentChartData = null;

document.addEventListener("DOMContentLoaded", function () {

    const generateButton = document.getElementById("generateReport");
    const chartTypeSelect = document.getElementById("chartType");
    const datePresetSelect = document.getElementById("datePreset");

    const fromDateInput = document.getElementById("fromDate");
    const toDateInput = document.getElementById("toDate");

    // Apply the default date preset
    if (datePresetSelect) {
        applyDatePreset(datePresetSelect.value);

        datePresetSelect.addEventListener("change", function () {
            applyDatePreset(this.value);
        });
    }

    // Manual date changes switch the preset to Custom Range
    [fromDateInput, toDateInput].forEach(input => {
        input.addEventListener("change", function () {
            if (datePresetSelect) {
                datePresetSelect.value = "custom";
            }
        });
    });

    // Generate initial report
    generateButton.addEventListener("click", generateReport);

    // Change chart without regenerating the grouped report
    chartTypeSelect.addEventListener("change", handleChartTypeChange);

    generateReport();
});

// =========================================================
// DATE RANGE PRESETS
// =========================================================

function formatLocalDate(date) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Subtract calendar months without JavaScript date rollover
function subtractCalendarMonths(date, months) {

    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    const targetMonthDate = new Date(year, month - months, 1);

    const lastDayOfTargetMonth = new Date(
        targetMonthDate.getFullYear(),
        targetMonthDate.getMonth() + 1,
        0
    ).getDate();

    targetMonthDate.setDate(
        Math.min(day, lastDayOfTargetMonth)
    );

    return targetMonthDate;
}


function applyDatePreset(preset) {

    const fromDateInput = document.getElementById("fromDate");
    const toDateInput = document.getElementById("toDate");

    const today = new Date();

    let fromDate = "";
    let toDate = formatLocalDate(today);

    switch (preset) {

        case "allTime":

            fromDate = "";
            toDate = "";

            break;


        case "thisMonth":

            fromDate = formatLocalDate(
                new Date(today.getFullYear(), today.getMonth(), 1)
            );

            break;


        case "last3Months":

            fromDate = formatLocalDate(
                subtractCalendarMonths(today, 3)
            );

            break;


        case "last6Months":

            fromDate = formatLocalDate(
                subtractCalendarMonths(today, 6)
            );

            break;


        case "thisYear":

            fromDate = formatLocalDate(
                new Date(today.getFullYear(), 0, 1)
            );

            break;


        case "custom":

            // Keep the dates manually selected by the user
            return;


        default:

            return;
    }

    fromDateInput.value = fromDate;
    toDateInput.value = toDate;
}



async function generateReport() {

    const groupBy = document.getElementById("groupBy").value;
    const fromDate = document.getElementById("fromDate").value;
    const toDate = document.getElementById("toDate").value;
    const chartType = document.getElementById("chartType").value;

    // Validate date range
    if (fromDate && toDate && fromDate > toDate) {

        Swal.fire(
            "Invalid Date Range",
            "From Date cannot be later than To Date.",
            "warning"
        );

        return;
    }

    const button = document.getElementById("generateReport");

    button.disabled = true;

    button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Generating...';

    try {

        // Build report request parameters
        const params = new URLSearchParams({
            groupBy: groupBy
        });

        if (fromDate) {
            params.append("fromDate", fromDate);
        }

        if (toDate) {
            params.append("toDate", toDate);
        }

        // Fetch grouped risk report
        const response = await fetch(
            `/Checker/GetDynamicRiskReport?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Unable to generate report.");
        }

        const result = await response.json();

        // Store report data
        currentReportData = result;

        // Update report summary
        updateReportSummary(result);

        // Render selected chart
        if (["heatmap", "scatter", "bubble"].includes(chartType)) {

            // These charts use Probability and Impact data
            const assessmentData = await loadAssessmentChartData();

            await renderAssessmentChart(assessmentData, chartType);

        } else {

            // Standard grouped report charts
            await renderDynamicChart(result, chartType);
        }

    }
    catch (error) {

        console.error("Report generation error:", error);

        Swal.fire(
            "Report Error",
            error.message || "Something went wrong while generating the report.",
            "error"
        );

    }
    finally {

        button.disabled = false;

        button.innerHTML =
            '<i class="bi bi-bar-chart-line me-2"></i>Generate Report';

    }
}



// =========================================================
// REPORT SUMMARY
// =========================================================

function updateReportSummary(result) {

    document.getElementById("totalRecords").textContent =
        result.totalRecords.toLocaleString();

    document.getElementById("totalGroups").textContent =
        result.data.length;

    const selectedText =
        document.getElementById("groupBy").selectedOptions[0].text;

    document.getElementById("reportGrouping").textContent =
        selectedText;

    document.getElementById("chartTitle").textContent =
        `Risk Distribution by ${selectedText}`;
}


// =========================================================
// STANDARD CHARTS
// BAR, HORIZONTAL BAR, LINE, AREA,
// PIE, DOUGHNUT, RADAR, RADIAL BAR, TREEMAP
// =========================================================

async function renderDynamicChart(result, chartType) {

    const categories = result.data.map(x => x.label);
    const counts = result.data.map(x => Number(x.count));

    const isCircular = ["pie", "donut"].includes(chartType);
    const isHorizontal = chartType === "horizontalBar";

    let options = {

        chart: {
            type: chartType === "horizontalBar" ? "bar" : chartType,
            height: 400,
            toolbar: { show: true },
            background: "transparent"
        },

        colors: [
            "#0cb49e",
            "#0d6efd",
            "#ffc107",
            "#dc3545",
            "#6f42c1",
            "#fd7e14",
            "#20c997",
            "#0dcaf0"
        ],

        dataLabels: {
            enabled: true
        },

        legend: {
            position: "bottom"
        },

        noData: {
            text: "No risk records found"
        },

        theme: {
            mode: document.body.classList.contains("light-mode")
                ? "light"
                : "dark"
        }
    };


    // PIE AND DOUGHNUT
    if (isCircular) {

        options.series = counts;
        options.labels = categories;

        options.plotOptions = {
            pie: {
                donut: {
                    size: chartType === "donut" ? "65%" : "0%"
                }
            }
        };
    }



    // RADIAL BAR
    else if (chartType === "radialBar") {

        const total = counts.reduce((sum, value) => sum + value, 0);

        const percentages = counts.map(value =>
            total > 0
                ? Number(((value / total) * 100).toFixed(2))
                : 0
        );

        options = {
            chart: {
                type: "radialBar",
                height: 450,
                toolbar: {
                    show: true
                }
            },

            series: percentages,

            labels: categories,

            colors: [
                "#0cb49e",
                "#0d6efd",
                "#ffc107",
                "#dc3545",
                "#6f42c1",
                "#fd7e14",
                "#20c997",
                "#0dcaf0"
            ],

            plotOptions: {
                radialBar: {
                    hollow: {
                        size: "40%"
                    },
                    dataLabels: {
                        name: {
                            show: true
                        },
                        value: {
                            show: true,
                            formatter: function (value) {
                                return Number(value).toFixed(1) + "%";
                            }
                        }
                    }
                }
            },

            legend: {
                show: true,
                position: "bottom"
            }
        };
    }



    // TREEMAP
    else if (chartType === "treemap") {

        options.series = [{
            data: categories.map((label, index) => ({
                x: label,
                y: counts[index]
            }))
        }];

        options.plotOptions = {
            treemap: {
                distributed: true,
                enableShades: true
            }
        };

        options.dataLabels = {
            enabled: true,
            formatter: function (text, opts) {
                return [
                    text,
                    opts.value.toLocaleString()
                ];
            }
        };
    }


    // RADAR
    else if (chartType === "radar") {

        options.series = [{
            name: "Registered Risks",
            data: counts
        }];

        options.xaxis = {
            categories: categories
        };

        options.markers = {
            size: 4
        };

        options.stroke = {
            width: 2
        };

        options.fill = {
            opacity: 0.2
        };
    }


    // BAR, HORIZONTAL BAR, LINE AND AREA
    else {

        options.series = [{
            name: "Registered Risks",
            data: counts
        }];

        options.xaxis = {
            categories: categories
        };

        if (chartType === "bar" || isHorizontal) {

            options.plotOptions = {
                bar: {
                    horizontal: isHorizontal,
                    borderRadius: 5,
                    distributed: true
                }
            };
        }

        if (chartType === "line" || chartType === "area") {

            options.stroke = {
                curve: "smooth",
                width: 3
            };

            options.markers = {
                size: 5
            };
        }
    }

    await createChart(options);
}


// =========================================================
// LOAD RISK ASSESSMENT DATA
// =========================================================

async function loadAssessmentChartData() {

    const fromDate = document.getElementById("fromDate").value;
    const toDate = document.getElementById("toDate").value;

    const params = new URLSearchParams();

    if (fromDate) params.append("fromDate", fromDate);
    if (toDate) params.append("toDate", toDate);

    const response = await fetch(
        `/Checker/GetRiskAssessmentCharts?${params.toString()}`
    );

    if (!response.ok) {
        throw new Error("Unable to load risk assessment chart data.");
    }

    currentAssessmentChartData = await response.json();

    return currentAssessmentChartData;
}


// =========================================================
// ADVANCED RISK ASSESSMENT CHARTS
// HEATMAP, SCATTER, BUBBLE
// =========================================================

async function renderAssessmentChart(data, chartType) {

    const probabilityLabels = {
        1: "Rare",
        2: "Unlikely",
        3: "Possible",
        4: "Likely",
        5: "Almost Certain"
    };

    const impactLabels = {
        1: "Very Low",
        2: "Low",
        3: "Medium",
        4: "High",
        5: "Very High"
    };

    const commonOptions = {

        chart: {
            height: 420,
            toolbar: {
                show: true
            },
            background: "transparent"
        },

        theme: {
            mode: document.body.classList.contains("light-mode")
                ? "light"
                : "dark"
        },

        noData: {
            text: "No risk assessment data available"
        }
    };

    let options;


    // HEATMAP
    if (chartType === "heatmap") {

        options = {

            ...commonOptions,

            chart: {
                ...commonOptions.chart,
                type: "heatmap"
            },

            series: data.heatmap,

            dataLabels: {
                enabled: true
            },

            plotOptions: {
                heatmap: {
                    shadeIntensity: 0.5,
                    radius: 4,
                    colorScale: {
                        ranges: [
                            {
                                from: 0,
                                to: 0,
                                name: "None",
                                color: "#e5e7eb"
                            },
                            {
                                from: 1,
                                to: 2,
                                name: "Low",
                                color: "#22c55e"
                            },
                            {
                                from: 3,
                                to: 5,
                                name: "Moderate",
                                color: "#eab308"
                            },
                            {
                                from: 6,
                                to: 10,
                                name: "High",
                                color: "#f97316"
                            },
                            {
                                from: 11,
                                to: 100000,
                                name: "Very High",
                                color: "#dc2626"
                            }
                        ]
                    }
                }
            },

            xaxis: {
                title: {
                    text: "Impact Level"
                }
            },

            yaxis: {
                title: {
                    text: "Probability"
                }
            },

            tooltip: {
                y: {
                    formatter: value => `${value} risks`
                }
            }
        };
    }


    // SCATTER
    else if (chartType === "scatter") {

        options = {

            ...commonOptions,

            chart: {
                ...commonOptions.chart,
                type: "scatter",
                zoom: {
                    enabled: true
                }
            },

            series: [{
                name: "Registered Risks",
                data: data.scatter
            }],

            xaxis: {
                min: 1,
                max: 5,
                tickAmount: 4,
                title: {
                    text: "Probability"
                },
                labels: {
                    formatter: value =>
                        probabilityLabels[Math.round(value)] || ""
                }
            },

            yaxis: {
                min: 1,
                max: 5,
                tickAmount: 4,
                title: {
                    text: "Impact"
                },
                labels: {
                    formatter: value =>
                        impactLabels[Math.round(value)] || ""
                }
            },

            tooltip: {
                custom: function ({ seriesIndex, dataPointIndex, w }) {

                    const point =
                        w.config.series[seriesIndex].data[dataPointIndex];

                    return `
                        <div class="p-2">
                            <strong>${point.riskId || "Risk"}</strong>
                            <div>Probability: ${probabilityLabels[point.x]}</div>
                            <div>Impact: ${impactLabels[point.y]}</div>
                        </div>
                    `;
                }
            }
        };
    }


    // BUBBLE
    else if (chartType === "bubble") {

        options = {

            ...commonOptions,

            chart: {
                ...commonOptions.chart,
                type: "bubble"
            },

            series: [{
                name: "Risk Concentration",
                data: data.bubble
            }],

            xaxis: {
                min: 0,
                max: 6,
                tickAmount: 5,
                title: {
                    text: "Probability Score"
                }
            },

            yaxis: {
                min: 0,
                max: 6,
                tickAmount: 5,
                title: {
                    text: "Impact Score"
                }
            },

            dataLabels: {
                enabled: false
            },

            tooltip: {
                custom: function ({ seriesIndex, dataPointIndex, w }) {

                    const point =
                        w.config.series[seriesIndex].data[dataPointIndex];

                    return `
                        <div class="p-2">
                            <strong>${point.name}</strong>
                            <div>Probability Score: ${point.x}</div>
                            <div>Impact Score: ${point.y}</div>
                            <div>Total Risks: ${point.z}</div>
                        </div>
                    `;
                }
            }
        };
    }


    const chartTitles = {
        heatmap: "Risk Assessment Heatmap",
        scatter: "Risk Probability vs Impact",
        bubble: "Risk Concentration Bubble Chart"
    };

    document.getElementById("chartTitle").textContent =
        chartTitles[chartType];

    await createChart(options);
}


// =========================================================
// CHART CREATION / REPLACEMENT
// =========================================================

// =========================================================
// SAFE CHART CREATION / REPLACEMENT
// =========================================================

let chartRenderQueue = Promise.resolve();

async function createChart(options) {

    chartRenderQueue = chartRenderQueue
        .catch(error => {
            console.error("Previous chart rendering error:", error);
        })
        .then(async () => {

            const chartElement =
                document.querySelector("#dynamicRiskChart");

            if (!chartElement) {
                throw new Error("Chart container was not found.");
            }

            // Destroy previous chart
            if (dynamicRiskChart) {
                dynamicRiskChart.destroy();
                dynamicRiskChart = null;
            }

            // Clear previous chart markup
            chartElement.innerHTML = "";

            // Create new chart
            const newChart = new ApexCharts(
                chartElement,
                options
            );

            await newChart.render();

            // Assign only after successful rendering
            dynamicRiskChart = newChart;
        });

    return chartRenderQueue;
}


// =========================================================
// CHART TYPE CHANGE
// =========================================================


async function handleChartTypeChange() {

    const chartType = this.value;

    try {

        // Advanced risk assessment charts
        if (["heatmap", "scatter", "bubble"].includes(chartType)) {

            const assessmentData = await loadAssessmentChartData();

            await renderAssessmentChart(assessmentData, chartType);

        }

        // Standard grouped report charts
        else if (currentReportData) {

            updateReportSummary(currentReportData);

            await renderDynamicChart(currentReportData, chartType);

        }

    }
    catch (error) {

        console.error("Chart rendering error:", error);

        Swal.fire({
            icon: "error",
            title: "Chart Error",
            text: error.message || "Unable to display the selected chart."
        });

    }
}


// =========================================================
// PDF REPORT EXPORT
// =========================================================

document.addEventListener("DOMContentLoaded", function () {

    const exportButton = document.getElementById("exportPdf");

    if (exportButton) {
        exportButton.addEventListener("click", exportReportToPdf);
    }

});


function formatReportDate(dateValue) {

    if (!dateValue) return "Not specified";

    const parts = dateValue.split("-");

    if (parts.length !== 3) return dateValue;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}


async function exportReportToPdf() {

    if (!currentReportData || !dynamicRiskChart) {

        Swal.fire(
            "Report Not Ready",
            "Please generate a report before exporting.",
            "warning"
        );

        return;
    }

    const button = document.getElementById("exportPdf");

    const originalContent = button.innerHTML;

    button.disabled = true;

    button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Exporting...';

    try {

        if (!window.jspdf || !window.jspdf.jsPDF) {
            throw new Error("PDF library could not be loaded.");
        }

        // Capture the currently displayed chart
        const chartImage = await dynamicRiskChart.dataURI({
            scale: 2
        });

        const { jsPDF } = window.jspdf;

        const pdf = new jsPDF("p", "mm", "a4");

        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 18;

        // Report information
        const reportTitle =
            document.getElementById("chartTitle").textContent;

        const grouping =
            document.getElementById("reportGrouping").textContent;

        const totalRecords =
            document.getElementById("totalRecords").textContent;

        const totalGroups =
            document.getElementById("totalGroups").textContent;

        const fromDate =
            document.getElementById("fromDate").value;

        const toDate =
            document.getElementById("toDate").value;

        const dateRange =
            fromDate || toDate
                ? `${formatReportDate(fromDate)} - ${formatReportDate(toDate)}`
                : "All Time";

        const generatedDate = new Date().toLocaleString();

        // HEADER
        pdf.setFillColor(7, 17, 31);

        pdf.rect(0, 0, pageWidth, 43, "F");

        pdf.setTextColor(255, 255, 255);

        pdf.setFont("helvetica", "bold");

        pdf.setFontSize(19);

        pdf.text("RISK INTELLIGENCE", margin, 18);

        pdf.setFontSize(11);

        pdf.setFont("helvetica", "normal");

        pdf.text("Dynamic Risk Report", margin, 27);

        pdf.setFontSize(8);

        pdf.text(
            `Generated: ${generatedDate}`,
            margin,
            35
        );

        // REPORT DETAILS
        let y = 56;

        pdf.setTextColor(35, 45, 60);

        pdf.setFont("helvetica", "bold");

        pdf.setFontSize(14);

        pdf.text(reportTitle, margin, y);

        y += 12;

        pdf.setFontSize(10);

        pdf.setFont("helvetica", "normal");

        pdf.text(`Report Grouping: ${grouping}`, margin, y);

        y += 7;

        pdf.text(`Reporting Period: ${dateRange}`, margin, y);

        // SUMMARY METRICS
        y += 15;

        const cardGap = 5;

        const cardWidth =
            (pageWidth - (margin * 2) - (cardGap * 2)) / 3;

        const metrics = [
            {
                label: "REGISTERED RISKS",
                value: totalRecords
            },
            {
                label: "NUMBER OF GROUPS",
                value: totalGroups
            },
            {
                label: "REPORT GROUPING",
                value: grouping
            }
        ];

        metrics.forEach((metric, index) => {

            const x = margin + index * (cardWidth + cardGap);

            pdf.setFillColor(241, 247, 249);

            pdf.roundedRect(
                x,
                y,
                cardWidth,
                25,
                2,
                2,
                "F"
            );

            pdf.setTextColor(90, 105, 120);

            pdf.setFontSize(7);

            pdf.setFont("helvetica", "bold");

            pdf.text(metric.label, x + 4, y + 7);

            pdf.setTextColor(12, 130, 115);

            pdf.setFontSize(12);

            pdf.text(
                pdf.splitTextToSize(metric.value, cardWidth - 8),
                x + 4,
                y + 16
            );

        });

        // CHART
        y += 38;

        pdf.setTextColor(35, 45, 60);

        pdf.setFontSize(12);

        pdf.setFont("helvetica", "bold");

        pdf.text("Report Visualization", margin, y);

        y += 5;

        const chartWidth = pageWidth - (margin * 2);

        const chartHeight = 105;

        pdf.addImage(
            chartImage.imgURI,
            "PNG",
            margin,
            y,
            chartWidth,
            chartHeight
        );

        // FOOTER
        pdf.setFontSize(8);

        pdf.setTextColor(120, 130, 140);

        pdf.setFont("helvetica", "normal");

        pdf.text(
            "Risk Management System | Risk Intelligence Analytics",
            margin,
            285
        );

        pdf.text(
            `Page 1`,
            pageWidth - margin,
            285,
            { align: "right" }
        );

        // SAVE PDF
        const fileName =
            `Risk_Report_${new Date().toISOString().slice(0, 10)}.pdf`;

        pdf.save(fileName);

        const isLightMode = document.body.classList.contains("light-mode");

        Swal.fire({
            icon: "success",
            title: "PDF Exported",
            text: "Your risk report has been exported successfully.",
            timer: 1800,
            showConfirmButton: false,

            background: isLightMode ? "#ffffff" : "#0b192b",
            color: isLightMode ? "#1e293b" : "#e2e8f0",

            customClass: {
                popup: "risk-swal-popup"
            }
        });

    }
    catch (error) {

        console.error("PDF export error:", error);

        Swal.fire(
            "Export Failed",
            error.message || "Unable to export the PDF report.",
            "error"
        );

    }
    finally {

        button.disabled = false;

        button.innerHTML = originalContent;

    }

}


/* ========================================================
   EXCEL REPORT EXPORT
======================================================== */

document.addEventListener("DOMContentLoaded", function () {

    const exportButton = document.getElementById("exportExcel");

    if (exportButton) {
        exportButton.addEventListener("click", exportReportToExcel);
    }

});


function exportReportToExcel() {

    // Check whether a report has been generated
    if (!currentReportData) {

        Swal.fire({
            icon: "warning",
            title: "Report Not Ready",
            text: "Please generate a report before exporting."
        });

        return;
    }

    const button = document.getElementById("exportExcel");
    const originalContent = button.innerHTML;

    button.disabled = true;
    button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Exporting...';

    try {

        if (typeof XLSX === "undefined") {
            throw new Error("Excel library could not be loaded.");
        }

        // Get report information
        const grouping =
            document.getElementById("reportGrouping").textContent;

        const chartTitle =
            document.getElementById("chartTitle").textContent;

        const totalRecords =
            Number(currentReportData.totalRecords) || 0;

        const totalGroups =
            currentReportData.data.length;

        const fromDate =
            document.getElementById("fromDate").value;

        const toDate =
            document.getElementById("toDate").value;

        const dateRange =
            fromDate || toDate
                ? `${formatReportDate(fromDate)} - ${formatReportDate(toDate)}`
                : "All Time";

        const generatedDate = new Date().toLocaleString();

        // =================================================
        // WORKSHEET 1: REPORT SUMMARY
        // =================================================

        const summaryData = [

            ["RISK INTELLIGENCE"],
            ["DYNAMIC RISK REPORT"],
            [],

            ["Report Information", "Details"],

            ["Report Title", chartTitle],
            ["Report Grouping", grouping],
            ["Reporting Period", dateRange],
            ["Total Registered Risks", totalRecords],
            ["Number of Groups", totalGroups],
            ["Generated Date", generatedDate]

        ];

        const summarySheet =
            XLSX.utils.aoa_to_sheet(summaryData);

        summarySheet["!cols"] = [
            { wch: 28 },
            { wch: 38 }
        ];

        // =================================================
        // WORKSHEET 2: REPORT DATA
        // =================================================

        const reportRows = [

            ["No.", grouping, "Registered Risks", "Percentage"]

        ];

        currentReportData.data.forEach((item, index) => {

            const count = Number(item.count) || 0;

            const percentage = totalRecords > 0
                ? Number(((count / totalRecords) * 100).toFixed(2))
                : 0;

            reportRows.push([
                index + 1,
                item.label,
                count,
                `${percentage}%`
            ]);

        });

        // Add total row
        reportRows.push([
            "",
            "TOTAL",
            totalRecords,
            totalRecords > 0 ? "100%" : "0%"
        ]);

        const reportSheet =
            XLSX.utils.aoa_to_sheet(reportRows);

        reportSheet["!cols"] = [
            { wch: 10 },
            { wch: 30 },
            { wch: 22 },
            { wch: 18 }
        ];

        // Add autofilter to report data
        reportSheet["!autofilter"] = {
            ref: `A1:D${reportRows.length - 1}`
        };

        // =================================================
        // CREATE WORKBOOK
        // =================================================

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            summarySheet,
            "Report Summary"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            reportSheet,
            "Report Data"
        );

        // Workbook metadata
        workbook.Props = {
            Title: "Dynamic Risk Report",
            Subject: "Risk Management Analytics",
            Author: "Risk Management System",
            CreatedDate: new Date()
        };

        // Export file
        const fileName =
            `Risk_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;

        XLSX.writeFile(workbook, fileName);

        // Success notification follows current theme
        const isLightMode =
            document.body.classList.contains("light-mode");

        Swal.fire({
            icon: "success",
            title: "Excel Exported",
            text: "Your Excel report has been exported successfully.",
            timer: 1800,
            showConfirmButton: false,
            background: isLightMode ? "#ffffff" : "#0b192b",
            color: isLightMode ? "#1e293b" : "#e2e8f0",
            customClass: {
                popup: "risk-swal-popup"
            }
        });

    }
    catch (error) {

        console.error("Excel export error:", error);

        Swal.fire({
            icon: "error",
            title: "Export Failed",
            text: error.message || "Unable to export the Excel report."
        });

    }
    finally {

        button.disabled = false;
        button.innerHTML = originalContent;

    }

}

