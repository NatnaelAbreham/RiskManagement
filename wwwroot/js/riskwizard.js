
/* =========================================================
   RISK REGISTRATION - FOUR STEP WIZARD
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("createRiskForm");

    if (!form) return;

    const stepPanels = form.querySelectorAll(
        ".registration-step-panel[data-step]"
    );

    const stepperItems = document.querySelectorAll(
        ".stepper-item[data-step]"
    );

    const stepperConnectors = document.querySelectorAll(
        ".stepper-connector"
    );

    const previousButton = form.querySelector(".registration-previous");
    const nextButton = form.querySelector(".registration-next");

    const currentStepNumber = document.getElementById(
        "currentStepNumber"
    );

    const panelStepLabel = document.querySelector(".panel-step-label");
    const panelTitle = document.querySelector(
        ".registration-panel-header h2"
    );
    const panelDescription = document.querySelector(
        ".registration-panel-header .panel-heading-content p"
    );

    const stepInformation = {
        1: {
            label: "STEP 01 OF 04",
            title: "Risk Identification",
            description: "Provide the basic information and identify the business risk."
        },
        2: {
            label: "STEP 02 OF 04",
            title: "Risk Assessment",
            description: "Evaluate the likelihood, impact, and inherent risk exposure."
        },
        3: {
            label: "STEP 03 OF 04",
            title: "Controls & Mitigation",
            description: "Document existing controls and evaluate the remaining risk."
        },
        4: {
            label: "STEP 04 OF 04",
            title: "Ownership & Review",
            description: "Assign responsibility and review the registration before submission."
        }
    };

    let currentStep = 1;

    function showStep(step) {

        currentStep = step;

        // Display the correct panel
        stepPanels.forEach(panel => {
            const panelStep = Number(panel.dataset.step);
            panel.hidden = panelStep !== currentStep;
        });

        // Update progress stepper
        stepperItems.forEach(item => {

            const itemStep = Number(item.dataset.step);

            item.classList.toggle("active", itemStep === currentStep);
            item.classList.toggle("completed", itemStep < currentStep);

        });

        // Update connectors
        stepperConnectors.forEach((connector, index) => {
            connector.classList.toggle("completed", index < currentStep - 1);
        });

        // Update progress counter
        if (currentStepNumber) {
            currentStepNumber.textContent =
                String(currentStep).padStart(2, "0");
        }

        // Update panel heading
        const information = stepInformation[currentStep];

        if (information) {

            if (panelStepLabel) {
                panelStepLabel.textContent = information.label;
            }

            if (panelTitle) {
                panelTitle.textContent = information.title;
            }

            if (panelDescription) {
                panelDescription.textContent = information.description;
            }
        }

        // Update navigation buttons
        previousButton.disabled = currentStep === 1;

        // No next button on the final review step.
        nextButton.hidden = currentStep === 4;

        const submitButton = document.getElementById("submitRiskBtn");

        if (submitButton) {
            submitButton.hidden = currentStep !== 4;
        }

        // Start each step at the top
        document.querySelector(".registration-workspace")
            ?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
    }

    function validateCurrentStep() {

        const activePanel = form.querySelector(
            `.registration-step-panel[data-step="${currentStep}"]`
        );

        if (!activePanel) return false;

        const fields = activePanel.querySelectorAll(
            "input, select, textarea"
        );

        for (const field of fields) {

            if (
                field.disabled ||
                !field.willValidate
            ) {
                continue;
            }

            if (!field.checkValidity()) {

                field.reportValidity();
                field.focus();

                return false;
            }
        }

        return true;
    }

    // NEXT
    nextButton.addEventListener("click", function () {

        if (!validateCurrentStep()) return;

        if (currentStep < 4) {
            showStep(currentStep + 1);
        }

    });

    // PREVIOUS
    previousButton.addEventListener("click", function () {

        if (currentStep > 1) {
            showStep(currentStep - 1);
        }

    });

    // RESET WIZARD AFTER SUCCESSFUL REGISTRATION
    form.addEventListener("risk:resetWizard", function () {
        showStep(1);
    });
    // Initialize wizard
    showStep(1);

});
