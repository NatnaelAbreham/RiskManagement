
// ========================================
// 1. Populate Identified Risk Dropdown
// ========================================

const identifiedRiskSelect = document.getElementById("IdentifiedRisk");

IdentifiedRisks.forEach(risk => {
    identifiedRiskSelect.add(
        new Option(risk.text, risk.value)
    );
});


// ========================================
// 2. Form and Modal References
// ========================================

const form = document.getElementById("createIncidentForm");
/* const modalDiv = document.getElementById("responseModal");

const modalElement = new bootstrap.Modal(modalDiv);

const modalTitle = document.getElementById("modalTitle");
const messageBox = document.getElementById("modalMessage");
const modalIcon = document.getElementById("modalIcon");
const okButton = document.getElementById("okButton"); */


// ========================================
// 3. Wizard References
// ========================================

const stepPanels = [
    ...document.querySelectorAll(".registration-step-panel")
];

const stepperItems = [
    ...document.querySelectorAll(".stepper-item")
];

const stepperConnectors = [
    ...document.querySelectorAll(".stepper-connector")
];

const previousButton = document.querySelector(".registration-previous");
const nextButton = document.querySelector(".registration-next");
const submitButton = document.getElementById("submitRiskBtn");

let currentStep = 1;
const totalSteps = stepPanels.length;


// ========================================
// 4. Wizard Navigation
// ========================================

function showStep(step) {

    currentStep = step;

    // Show only the selected panel
    stepPanels.forEach(panel => {

        const panelStep = Number(panel.dataset.step);

        panel.hidden = panelStep !== step;

    });


    // Update stepper indicators
    stepperItems.forEach(item => {

        const itemStep = Number(item.dataset.step);

        item.classList.toggle("active", itemStep === step);

        item.classList.toggle("completed", itemStep < step);

    });


    // Update connectors
    stepperConnectors.forEach((connector, index) => {

        connector.classList.toggle("completed", index < step - 1);

    });


    // Update navigation buttons
    previousButton.disabled = step === 1;

    nextButton.hidden = step === totalSteps;

    submitButton.hidden = step !== totalSteps;

}


// ========================================
// 5. Step Validation
// ========================================

function validateStep(step) {

    const currentPanel = stepPanels.find(
        panel => Number(panel.dataset.step) === step
    );

    if (!currentPanel) {
        return true;
    }

    const requiredFields = [
        ...currentPanel.querySelectorAll(":required")
    ];

    const invalidField = requiredFields.find(
        field => !field.checkValidity()
    );

    if (invalidField) {

        invalidField.reportValidity();

        return false;

    }

    return true;

}


// Validate all steps before submission
function validateAllSteps() {

    for (let step = 1; step <= totalSteps; step++) {

        const currentPanel = stepPanels.find(
            panel => Number(panel.dataset.step) === step
        );

        if (!currentPanel) {
            continue;
        }

        const requiredFields = [
            ...currentPanel.querySelectorAll(":required")
        ];

        const invalidField = requiredFields.find(
            field => !field.checkValidity()
        );

        if (invalidField) {

            showStep(step);

            invalidField.reportValidity();

            return false;

        }

    }

    return true;

}


// Disable automatic browser validation.
// We validate each wizard step manually.
form.noValidate = true;


// ========================================
// 6. Next and Previous Navigation
// ========================================

nextButton.addEventListener("click", function () {

    if (!validateStep(currentStep)) {
        return;
    }

    if (currentStep < totalSteps) {

        showStep(currentStep + 1);

    }

});


previousButton.addEventListener("click", function () {

    if (currentStep > 1) {

        showStep(currentStep - 1);

    }

});


// ========================================
// 7. Net Loss Calculation
// ========================================

const lossAmount = document.getElementById("LossAmount");
const recoveryAmount = document.getElementById("RecoveryAmount");
const netLossAmount = document.getElementById("NetLossAmount");


function calculateNetLoss() {

    const loss = parseFloat(lossAmount.value) || 0;

    const recovery = parseFloat(recoveryAmount.value) || 0;

    const netLoss = Math.max(0, loss - recovery);

    netLossAmount.value = netLoss.toFixed(2);

}


lossAmount.addEventListener("input", calculateNetLoss);

recoveryAmount.addEventListener("input", calculateNetLoss);


// ========================================
// 8. Response Modal
// ========================================


// ========================================
// SUBMISSION RESULT OVERLAY
// ========================================

const submissionOverlay = document.getElementById("submissionOverlay");

const successSection = document.getElementById("submissionSuccess");
const errorSection = document.getElementById("submissionError");

const doneButton = document.getElementById("submissionDone");
const retryButton = document.getElementById("submissionRetry");


function showSubmissionResult(success, result = {}) {

    submissionOverlay.hidden = false;

    successSection.hidden = !success;
    errorSection.hidden = success;

    if (success) {

        document.getElementById("submissionIncidentId").textContent =
            result.incidentId ?? "Registered";

    } else {

        document.getElementById("submissionErrorMessage").textContent =
            result.message ||
            "We couldn't complete your incident registration. Please try again.";

    }

}


function closeSubmissionResult() {

    submissionOverlay.hidden = true;

}


// ========================================
// SUCCESS - DONE
// ========================================

doneButton.addEventListener("click", function () {

    closeSubmissionResult();

    form.reset();

    calculateNetLoss();

    // Refresh file input or preview logic
    document.getElementById("RiskAttachment")
        ?.dispatchEvent(new Event("change", { bubbles: true }));

    // Return wizard to the first step
    form.dispatchEvent(new CustomEvent("incident:resetWizard"));

});


// ========================================
// ERROR - RETURN TO FORM
// ========================================

retryButton.addEventListener("click", function () {

    closeSubmissionResult();

});



// ========================================
// 9. Form Submission
// ========================================

form.addEventListener("submit", async function (e) {

    e.preventDefault();

    // Validate every step before submission
    if (!validateAllSteps()) {
        return;
    }


    // ====================================
    // Collect Incident Information
    // ====================================

    const data = {

        // Incident Information

        IdentifiedRisk: document.getElementById("IdentifiedRisk").value,

        IncidentName: document.getElementById("IncidentName").value,

        IncidentOwner: document.getElementById("IncidentOwner").value,

        EventOccurredDate: document.getElementById("EventOccurredDate").value,

        EventEndedDate: document.getElementById("EventEndedDate").value,

        Priority: document.getElementById("Priority").value,

        SourceOfIncident: document.getElementById("SourceOfIncident").value,

        EventDescription: document.getElementById("EventDescription").value,

        EventType: document.getElementById("EventType").value,

        BusinessLine: document.getElementById("BusinessLine").value,

        BusinessActivity: document.getElementById("BusinessActivity").value,


        // Impact Parameters

        LossType: document.getElementById("LossType").value,

        LossDate: document.getElementById("LossDate").value,

        Insurance: document.getElementById("Insurance").value,

        LossAmount: document.getElementById("LossAmount").value,

        RecoveryAmount: document.getElementById("RecoveryAmount").value,

        NetLossAmount: document.getElementById("NetLossAmount").value,


        // Mitigation

        MitigationAction: document.getElementById("MitigationAction").value,

        ActionType: document.getElementById("ActionType").value,

        ResponsiblePerson: document.getElementById("ResponsiblePerson").value,

        MitigationDescription: document.getElementById("MitigationDescription").value,

        MitigationStartDate: document.getElementById("MitigationStartDate").value,

        MitigationEndDate: document.getElementById("MitigationEndDate").value,


        // Status

        Status: document.getElementById("Status").value

    };


    // ====================================
    // Prepare FormData
    // ====================================

    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {

        formData.append(key, value ?? "");

    });


    // Attach uploaded file
    const fileInput = document.getElementById("RiskAttachment");

    if (fileInput.files.length > 0) {

        formData.append("file", fileInput.files[0]);

    }


    // ====================================
    // Submit to Backend
    // ====================================

    submitButton.disabled = true;

    const originalButtonText = submitButton.textContent;

    submitButton.textContent = "Submitting...";

    try {

        const response = await fetch("/Maker/createincident", {

            method: "POST",

            body: formData

        });


        let result = {};

        try {

            result = await response.json();

        } catch {

            result = {};

        }


        if (response.ok) {

            showSubmissionResult(true, result);

        } else {

            showSubmissionResult(false, {
                message: result.message ||
                    "Failed to register incident. Please review your information and try again."
            });

        }

    } catch (error) {

        console.error("Incident submission error:", error);

        showSubmissionResult(false, {
            message: "Unable to connect to the server. Please check your connection and try again."
        });

    } finally {

        submitButton.disabled = false;

        submitButton.textContent = originalButtonText;

    }

});


// ========================================
// 10. Reset Form and Wizard After Success
// ========================================

form.addEventListener("incident:resetWizard", function () {

    showStep(1);

});


// ========================================
// 11. Initialize Wizard
// ========================================

showStep(1);
