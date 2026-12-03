
/* =========================================================
   INHERENT RISK MATRIX - VISUAL INTEGRATION
   Uses existing Probabilities and ImpactLevels arrays
========================================================= */

(function initializeInherentRiskMatrix() {

    function setupMatrix() {

        const matrix = document.getElementById("inherentRiskMatrix");
        const probabilitySelect = document.getElementById("Probability");
        const impactSelect = document.getElementById("ImpactLevel");

        if (!matrix || !probabilitySelect || !impactSelect) return;

        if (typeof Probabilities === "undefined" ||
            typeof ImpactLevels === "undefined") {
            console.error("Risk assessment data arrays are unavailable.");
            return;
        }

        const ratingFromScore = (score) => {
            if (score === 1) return "Very Low";
            if (score <= 4) return "Low";
            if (score <= 9) return "Moderate";
            if (score <= 15) return "High";
            return "Very High";
        };

        const ratingClass = (rating) => {
            return {
                "Very Low": "risk-very-low",
                "Low": "risk-low",
                "Moderate": "risk-moderate",
                "High": "risk-high",
                "Very High": "risk-very-high"
            }[rating];
        };

        // Remove previously generated cells and row headings.
        matrix.querySelectorAll(
            ".matrix-row-heading, .matrix-cell"
        ).forEach(element => element.remove());

        // Build rows from highest to lowest probability.
        [...Probabilities].reverse().forEach(probability => {

            const rowHeading = document.createElement("div");
            rowHeading.className = "matrix-row-heading";

            rowHeading.innerHTML = `
                <strong>${probability.text.split("/")[0].trim()}</strong>
                <small>Score ${probability.score}</small>
            `;

            matrix.appendChild(rowHeading);

            ImpactLevels.forEach(impact => {

                const score = probability.score * impact.score;
                const rating = ratingFromScore(score);

                const cell = document.createElement("div");

                cell.className =
                    `matrix-cell ${ratingClass(rating)}`;

                cell.dataset.probability = probability.value;
                cell.dataset.impact = impact.value;
                cell.dataset.score = score;
                cell.dataset.rating = rating;

                cell.innerHTML = `
                    <strong>${score}</strong>
                    <small>${rating}</small>
                `;

                matrix.appendChild(cell);
            });
        });

        // Highlight the selected probability and impact.
        function updateMatrixSelection() {

            const selectedProbability = probabilitySelect.value;
            const selectedImpact = impactSelect.value;

            const selectedProbabilityData = Probabilities.find(
                item => item.value === selectedProbability
            );

            const selectedImpactData = ImpactLevels.find(
                item => item.value === selectedImpact
            );

            matrix.querySelectorAll(".matrix-cell").forEach(cell => {
                cell.classList.remove("selected");
            });

            const position = document.getElementById(
                "matrixSelectedPosition"
            );

            const scoreDisplay = document.getElementById(
                "matrixSelectedScore"
            );

            if (!selectedProbabilityData || !selectedImpactData) {

                if (position) {
                    position.textContent =
                        "Select probability and impact";
                }

                if (scoreDisplay) scoreDisplay.textContent = "--";

                return;
            }

            const selectedCell = matrix.querySelector(
                `[data-probability="${selectedProbability}"]` +
                `[data-impact="${selectedImpact}"]`
            );

            if (!selectedCell) return;

            selectedCell.classList.add("selected");

            const score =
                selectedProbabilityData.score *
                selectedImpactData.score;

            const rating = selectedCell.dataset.rating;

            if (position) {
                position.textContent =
                    `${selectedProbabilityData.text.split("/")[0].trim()} × ` +
                    `${selectedImpactData.text.split("/")[0].trim()} — ${rating}`;
            }

            if (scoreDisplay) {
                scoreDisplay.textContent = score;
            }
        }

        probabilitySelect.addEventListener(
            "change",
            updateMatrixSelection
        );

        impactSelect.addEventListener(
            "change",
            updateMatrixSelection
        );

        // Display the correct position if values are already selected.
        updateMatrixSelection();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            setupMatrix,
            { once: true }
        );
    } else {
        setupMatrix();
    }

})();
