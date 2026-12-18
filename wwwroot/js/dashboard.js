
document.addEventListener("DOMContentLoaded", function () {

    const chartInstances = {};

    const chartIds = [
        "riskTrendChart",
        "riskRatingChart",
        "categoryChart",
        "statusChart",
        "deadlineChart",
        "riskHeatmapChart",
        "residualRiskChart"
    ];

    const ratingColors = {
        "Very Low": "#22c55e",
        "Low": "#84cc16",
        "Moderate": "#f59e0b",
        "High": "#f97316",
        "Very High": "#ef4444"
    };

    const statusColors = {
        "Open": "#0cb49e",
        "In Progress": "#3b82f6",
        "Closed": "#22c55e",
        "Pending": "#f59e0b",
        "Rejected": "#ef4444",
        "Approved": "#8b5cf6"
    };

    function isDarkMode() {
        return !document.body.classList.contains("light-mode");
    }

    function getThemeColors() {
        const dark = isDarkMode();

        return {
            mode: dark ? "dark" : "light",
            foreColor: dark ? "#cbd5e1" : "#475569",
            grid: dark ? "#26364a" : "#e2e8f0",
            background: "transparent",
            tooltipTheme: dark ? "dark" : "light"
        };
    }

    function getRatingColor(rating) {
        return ratingColors[rating] || "#64748b";
    }

    function getStatusColor(status) {
        return statusColors[status] || "#64748b";
    }

    async function fetchJson(url) {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status} ${response.statusText}`);
        }

        return await response.json();
    }

    function destroyChart(chartId) {
        if (chartInstances[chartId]) {
            chartInstances[chartId].destroy();
            delete chartInstances[chartId];
        }
    }

    function showChartMessage(chartId, message) {
        const element = document.getElementById(chartId);

        if (!element) return;

        destroyChart(chartId);

        element.innerHTML = `
            <div class="dashboard-chart-message">
                ${message}
            </div>
        `;
    }

    async function renderChart(chartId, options) {
        const element = document.getElementById(chartId);

        if (!element) {
            console.warn(`Chart container not found: ${chartId}`);
            return;
        }

        if (typeof ApexCharts === "undefined") {
            showChartMessage(chartId, "ApexCharts library is not loaded.");
            return;
        }

        destroyChart(chartId);
        element.innerHTML = "";

        const chart = new ApexCharts(element, options);
        chartInstances[chartId] = chart;

        await chart.render();
    }

    function baseChartOptions(type, height = 320) {
        const theme = getThemeColors();

        return {
            chart: {
                type: type,
                height: height,
                background: "transparent",
                fontFamily: "inherit",
                toolbar: {
                    show: false
                },
                animations: {
                    enabled: true,
                    speed: 700,
                    animateGradually: {
                        enabled: true,
                        delay: 100
                    }
                }
            },
            theme: {
                mode: theme.mode
            },
            foreColor: theme.foreColor,
            grid: {
                borderColor: theme.grid,
                strokeDashArray: 4
            },
            tooltip: {
                theme: theme.tooltipTheme
            },
            noData: {
                text: "No data available",
                align: "center",
                verticalAlign: "middle",
                style: {
                    color: theme.foreColor,
                    fontSize: "13px"
                }
            }
        };
    }

    // 1. Risk Registration Trend
    async function loadRiskTrend() {
        const chartId = "riskTrendChart";

        try {
            const data = await fetchJson("/Checker/GetRiskTrend");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No registration trend data available.");
                return;
            }

            const options = {
                ...baseChartOptions("area", 340),

                series: [{
                    name: "Registered Risks",
                    data: data.map(item => item.count)
                }],

                colors: ["#0cb49e"],

                stroke: {
                    curve: "smooth",
                    width: 3
                },

                fill: {
                    type: "gradient",
                    gradient: {
                        shadeIntensity: 1,
                        opacityFrom: 0.35,
                        opacityTo: 0.03,
                        stops: [0, 90, 100]
                    }
                },

                markers: {
                    size: 4,
                    strokeWidth: 2,
                    hover: {
                        size: 7
                    }
                },

                dataLabels: {
                    enabled: false
                },

                xaxis: {
                    categories: data.map(item => item.month),
                    labels: {
                        rotate: -35,
                        trim: true
                    },
                    axisBorder: {
                        show: false
                    }
                },

                yaxis: {
                    min: 0,
                    forceNiceScale: true,
                    labels: {
                        formatter: value => Math.round(value)
                    }
                },

                legend: {
                    show: false
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Risk trend chart error:", error);
            showChartMessage(chartId, "Unable to load registration trend.");
        }
    }

    // 2. Inherent Risk Rating
    async function loadRiskRating() {
        const chartId = "riskRatingChart";

        try {
            const data = await fetchJson("/Checker/GetRiskRating");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No risk rating data available.");
                return;
            }

            const options = {
                ...baseChartOptions("donut", 320),

                series: data.map(item => item.count),

                labels: data.map(item => item.rating),

                colors: data.map(item => getRatingColor(item.rating)),

                stroke: {
                    width: 3,
                    colors: [isDarkMode() ? "#0b192b" : "#ffffff"]
                },

                dataLabels: {
                    enabled: true,
                    formatter: value => `${value.toFixed(1)}%`
                },

                plotOptions: {
                    pie: {
                        donut: {
                            size: "68%",
                            labels: {
                                show: true,
                                total: {
                                    show: true,
                                    label: "Total Risks",
                                    formatter: w => {
                                        return w.globals.seriesTotals
                                            .reduce((a, b) => a + b, 0);
                                    }
                                }
                            }
                        }
                    }
                },

                legend: {
                    position: "bottom",
                    horizontalAlign: "center"
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Risk rating chart error:", error);
            showChartMessage(chartId, "Unable to load risk ratings.");
        }
    }

    // 3. Risk Category Distribution
    async function loadRiskCategories() {
        const chartId = "categoryChart";

        try {
            const data = await fetchJson("/Checker/GetRiskCategory");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No risk category data available.");
                return;
            }

            const options = {
                ...baseChartOptions("bar", 340),

                series: [{
                    name: "Risks",
                    data: data.map(item => item.count)
                }],

                colors: ["#3b82f6"],

                plotOptions: {
                    bar: {
                        horizontal: true,
                        borderRadius: 6,
                        barHeight: "55%",
                        distributed: false
                    }
                },

                dataLabels: {
                    enabled: true,
                    offsetX: 8,
                    style: {
                        fontSize: "12px",
                        colors: [getThemeColors().foreColor]
                    }
                },

                xaxis: {
                    categories: data.map(item => item.category),
                    min: 0,
                    labels: {
                        formatter: value => Math.round(value)
                    }
                },

                yaxis: {
                    labels: {
                        maxWidth: 150
                    }
                },

                legend: {
                    show: false
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Risk category chart error:", error);
            showChartMessage(chartId, "Unable to load risk categories.");
        }
    }

    // 4. Risk Status Distribution
    async function loadStatusDistribution() {
        const chartId = "statusChart";

        try {
            const data = await fetchJson("/Checker/GetStatusDistribution");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No risk status data available.");
                return;
            }

            const options = {
                ...baseChartOptions("donut", 320),

                series: data.map(item => item.count),

                labels: data.map(item => item.status),

                colors: data.map(item => getStatusColor(item.status)),

                stroke: {
                    width: 3,
                    colors: [isDarkMode() ? "#0b192b" : "#ffffff"]
                },

                dataLabels: {
                    enabled: true,
                    formatter: value => `${value.toFixed(1)}%`
                },

                plotOptions: {
                    pie: {
                        donut: {
                            size: "68%",
                            labels: {
                                show: true,
                                total: {
                                    show: true,
                                    label: "Total Records",
                                    formatter: w => {
                                        return w.globals.seriesTotals
                                            .reduce((a, b) => a + b, 0);
                                    }
                                }
                            }
                        }
                    }
                },

                legend: {
                    position: "bottom",
                    horizontalAlign: "center"
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Status distribution chart error:", error);
            showChartMessage(chartId, "Unable to load status distribution.");
        }
    }

    // 5. Upcoming Mitigation Deadlines
    async function loadUpcomingDeadlines() {
        const chartId = "deadlineChart";

        try {
            const data = await fetchJson("/Checker/GetUpcomingDeadlines");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No upcoming mitigation deadlines.");
                return;
            }

            const options = {
                ...baseChartOptions("bar", 320),

                series: [{
                    name: "Scheduled Mitigations",
                    data: data.map(item => item.count)
                }],

                colors: ["#8b5cf6"],

                plotOptions: {
                    bar: {
                        borderRadius: 5,
                        columnWidth: "45%"
                    }
                },

                dataLabels: {
                    enabled: false
                },

                xaxis: {
                    categories: data.map(item => item.date),
                    labels: {
                        rotate: -35
                    }
                },

                yaxis: {
                    min: 0,
                    forceNiceScale: true,
                    labels: {
                        formatter: value => Math.round(value)
                    }
                },

                legend: {
                    show: false
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Upcoming deadlines chart error:", error);
            showChartMessage(chartId, "Unable to load mitigation deadlines.");
        }
    }

    // 6. Risk Assessment Heatmap
    async function loadRiskHeatmap() {
        const chartId = "riskHeatmapChart";

        try {
            const today = new Date();
            const fromDate = new Date();
            fromDate.setFullYear(today.getFullYear() - 1);

            const formatDate = date => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const day = String(date.getDate()).padStart(2, "0");

                return `${year}-${month}-${day}`;
            };

            const url =
                `/Checker/GetRiskAssessmentCharts?fromDate=${formatDate(fromDate)}&toDate=${formatDate(today)}`;

            const result = await fetchJson(url);
            const heatmapData = result.heatmap || [];

            if (heatmapData.length === 0) {
                showChartMessage(chartId, "No risk assessment data available.");
                return;
            }

            const options = {
                ...baseChartOptions("heatmap", 340),

                series: heatmapData,

                dataLabels: {
                    enabled: true,
                    style: {
                        colors: ["#ffffff"]
                    }
                },

                plotOptions: {
                    heatmap: {
                        radius: 5,
                        enableShades: true,
                        shadeIntensity: 0.5,
                        colorScale: {
                            ranges: [
                                {
                                    from: 0,
                                    to: 0,
                                    color: "#64748b",
                                    name: "No Risk"
                                },
                                {
                                    from: 1,
                                    to: 2,
                                    color: "#22c55e",
                                    name: "Low"
                                },
                                {
                                    from: 3,
                                    to: 5,
                                    color: "#84cc16",
                                    name: "Moderate"
                                },
                                {
                                    from: 6,
                                    to: 10,
                                    color: "#f59e0b",
                                    name: "Elevated"
                                },
                                {
                                    from: 11,
                                    to: 20,
                                    color: "#f97316",
                                    name: "High"
                                },
                                {
                                    from: 21,
                                    to: 100,
                                    color: "#ef4444",
                                    name: "Very High"
                                }
                            ]
                        }
                    }
                },

                xaxis: {
                    position: "top"
                },

                legend: {
                    show: false
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Risk heatmap chart error:", error);
            showChartMessage(chartId, "Unable to load risk assessment heatmap.");
        }
    }

    // 7. Residual Risk Distribution
    async function loadResidualRisk() {
        const chartId = "residualRiskChart";

        try {
            const data = await fetchJson("/Checker/GetResidualRiskDistribution");

            if (!data || data.length === 0) {
                showChartMessage(chartId, "No residual risk data available.");
                return;
            }

            const options = {
                ...baseChartOptions("donut", 320),

                series: data.map(item => item.count),

                labels: data.map(item => item.rating),

                colors: data.map(item => getRatingColor(item.rating)),

                stroke: {
                    width: 3,
                    colors: [isDarkMode() ? "#0b192b" : "#ffffff"]
                },

                dataLabels: {
                    enabled: true,
                    formatter: value => `${value.toFixed(1)}%`
                },

                plotOptions: {
                    pie: {
                        donut: {
                            size: "68%",
                            labels: {
                                show: true,
                                total: {
                                    show: true,
                                    label: "Residual Risks",
                                    formatter: w => {
                                        return w.globals.seriesTotals
                                            .reduce((a, b) => a + b, 0);
                                    }
                                }
                            }
                        }
                    }
                },

                legend: {
                    position: "bottom",
                    horizontalAlign: "center"
                }
            };

            await renderChart(chartId, options);

        } catch (error) {
            console.error("Residual risk chart error:", error);
            showChartMessage(chartId, "Unable to load residual risk distribution.");
        }
    }

    // Load all dashboard charts
    async function loadDashboardCharts() {
        const refreshButton = document.getElementById("refreshDashboard");

        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.classList.add("is-loading");
        }

        await Promise.allSettled([
            loadRiskTrend(),
            loadRiskRating(),
            loadRiskCategories(),
            loadStatusDistribution(),
            loadUpcomingDeadlines(),
            loadRiskHeatmap(),
            loadResidualRisk()
        ]);

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.classList.remove("is-loading");
        }
    }

    // Refresh dashboard
    const refreshButton = document.getElementById("refreshDashboard");

    if (refreshButton) {
        refreshButton.addEventListener("click", loadDashboardCharts);
    }

    // Detect theme changes
    let previousTheme = isDarkMode();

    const themeObserver = new MutationObserver(() => {
        const currentTheme = isDarkMode();

        if (currentTheme !== previousTheme) {
            previousTheme = currentTheme;
            loadDashboardCharts();
        }
    });

    themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
    });

    // Initial load
    loadDashboardCharts();

});
