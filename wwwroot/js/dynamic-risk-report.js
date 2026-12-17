
let dynamicRiskChart = null;
let currentReportData = null;

document.addEventListener("DOMContentLoaded", function () {

    const generateButton = document.getElementById("generateReport");

    // Generate initial report
    generateButton.addEventListener("click", generateReport);

    generateReport();
});


async function generateReport() {

    const groupBy = document.getElementById("groupBy").value;
    const fromDate = document.getElementById("fromDate").value;
    const toDate = document.getElementById("toDate").value;

    const chartType = document.getElementById("chartType").value;

    if (fromDate && toDate && fromDate > toDate) {
        Swal.fire("Invalid Date Range", "From Date cannot be later than To Date.", "warning");
        return;
    }

    const button = document.getElementById("generateReport");

    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Generating...';

    try {

        const params = new URLSearchParams({
            groupBy: groupBy
        });

        if (fromDate) params.append("fromDate", fromDate);
        if (toDate) params.append("toDate", toDate);

        const response = await fetch(
            `/Checker/GetDynamicRiskReport?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Unable to generate report.");
        }

        const result = await response.json();

        currentReportData = result;

        updateReportSummary(result);

        renderDynamicChart(result, chartType);

    }
    catch (error) {

        console.error(error);

        Swal.fire(
            "Report Error",
            "Something went wrong while generating the report.",
            "error"
        );

    }
    finally {

        button.disabled = false;
        button.innerHTML = '<i class="bi bi-bar-chart-line me-2"></i>Generate Report';

    }
}


function updateReportSummary(result) {

    document.getElementById("totalRecords").textContent =
        result.totalRecords.toLocaleString();

    document.getElementById("totalGroups").textContent =
        result.data.length;

    const selectedText =
        document.getElementById("groupBy")
            .selectedOptions[0].text;

    document.getElementById("reportGrouping").textContent =
        selectedText;

    document.getElementById("chartTitle").textContent =
        `Risk Distribution by ${selectedText}`;
}


function renderDynamicChart(result, chartType) {

    const categories = result.data.map(x => x.label);
    const counts = result.data.map(x => x.count);

    const isCircular = ["pie", "donut"].includes(chartType);

    const actualType =
        chartType === "horizontalBar" ? "bar" : chartType;

    const options = {

        chart: {
            type: actualType,
            height: 400,
            toolbar: { show: true }
        },

        series: isCircular
            ? counts
            : [{
                name: "Registered Risks",
                data: counts
            }],

        labels: isCircular ? categories : undefined,

        xaxis: isCircular ? undefined : {
            categories: categories
        },

        plotOptions: actualType === "bar" ? {
            bar: {
                horizontal: chartType === "horizontalBar",
                borderRadius: 5,
                distributed: isCircular ? false : true
            }
        } : {},

        dataLabels: {
            enabled: true
        },

        legend: {
            position: "bottom"
        },

        stroke: {
            curve: "smooth",
            width: 3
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

        noData: {
            text: "No risk records found"
        },

        responsive: [{
            breakpoint: 768,
            options: {
                chart: {
                    height: 350
                }
            }
        }]

    };

    if (dynamicRiskChart) {
        dynamicRiskChart.destroy();
    }

    dynamicRiskChart = new ApexCharts(
        document.querySelector("#dynamicRiskChart"),
        options
    );

    dynamicRiskChart.render();
}


// Changing chart type reuses the already retrieved data
document.getElementById("chartType")
    .addEventListener("change", function () {

        if (currentReportData) {
            renderDynamicChart(currentReportData, this.value);
        }

    });
