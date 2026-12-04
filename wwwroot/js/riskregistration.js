// Populate Category

const categorySelect = document.getElementById("RiskCategory");
const subCategorySelect = document.getElementById("RiskSubCategory");
const eventSelect = document.getElementById("RiskEvent");

Object.keys(riskCategories).forEach(category => {

  categorySelect.innerHTML += `
        <option value="${category}">
            ${category}
        </option>
    `;

});

categorySelect.addEventListener("change", function () {

  subCategorySelect.innerHTML =
    '<option value="">Select Sub Category</option>';

  eventSelect.innerHTML =
    '<option value="">Select Risk Event</option>';

  eventSelect.disabled = true;

  if (!this.value) {

    subCategorySelect.disabled = true;
    return;

  }

  subCategorySelect.disabled = false;

  Object.keys(riskCategories[this.value]).forEach(sub => {

    subCategorySelect.innerHTML += `
            <option value="${sub}">
                ${sub}
            </option>
        `;

  });

});

subCategorySelect.addEventListener("change", function () {

  eventSelect.innerHTML =
    '<option value="">Select Risk Event</option>';

  if (!this.value) {

    eventSelect.disabled = true;
    return;

  }

  eventSelect.disabled = false;

  riskCategories[categorySelect.value][this.value].forEach(event => {

    eventSelect.innerHTML += `
            <option value="${event}">
                ${event}
            </option>
        `;

  });

});

const identifiedRiskSelect = document.getElementById("IdentifiedRisk");

IdentifiedRisks.forEach(risk => {

  identifiedRiskSelect.add(
    new Option(risk.text, risk.value)
  );

});

const sourceOfRiskSelect = document.getElementById("SourceOfRisk");

Causes.forEach(source => {

  sourceOfRiskSelect.add(
    new Option(source.text, source.value)
  );

});



const effectSelect = document.getElementById("Effect");

Effects.forEach(effect => {

  effectSelect.add(
    new Option(
      effect.text,
      effect.value
    )
  );

});
const probabilitySelect = document.getElementById("Probability");

Probabilities.forEach(probability => {

  probabilitySelect.add(
    new Option(
      probability.text,
      probability.value
    )
  );

});

const impactSelect = document.getElementById("ImpactLevel");


ImpactLevels.forEach(level => {

  impactSelect.add(
    new Option(
      level.text,
      level.value
    )
  );

});

const mitigationSelect = document.getElementById("MitigationRating");


MitigationRatings.forEach(level => {

  mitigationSelect.add(
    new Option(
      level.text,
      level.value
    )
  );

});


const recommendationSection =
  document.getElementById("recommendationSection");

const recommendation =
  document.getElementById("Recommendation");

const mitigationDate =
  document.getElementById("MitigationPlannedDate");


const badge = document.getElementById("RiskRatingBadge");

let inherentRiskRating = "";

function updateRiskRating() {

    const probability = probabilitySelect.value;
    const impact = impactSelect.value;

    // Clear previous matrix selection
    document.querySelectorAll(".risk-matrix .matrix-cell")
        .forEach(cell => cell.classList.remove("selected"));

    const resultText = document.getElementById("InherentRiskResultText");

    if (!probability || !impact) {

        inherentRiskRating = "";

        document.getElementById("InherentRiskRating").value = "";
        document.getElementById("ResidualRiskLevel").value = "";

        resultText.textContent = "Awaiting Assessment";

        updateResidualRisk();

        return;
    }

    const probabilityScore = Probabilities.find(
        p => p.value === probability
    )?.score;

    const impactScore = ImpactLevels.find(
        i => i.value === impact
    )?.score;

    const inherentRiskScore = probabilityScore * impactScore;

    // Determine risk classification
    if (inherentRiskScore === 1) {
        inherentRiskRating = "Very Low";
    }
    else if (inherentRiskScore <= 4) {
        inherentRiskRating = "Low";
    }
    else if (inherentRiskScore <= 9) {
        inherentRiskRating = "Moderate";
    }
    else if (inherentRiskScore <= 15) {
        inherentRiskRating = "High";
    }
    else {
        inherentRiskRating = "Very High";
    }

    // Matrix rows are ordered probability 5, 4, 3, 2, 1.
    const rowIndex = 5 - probabilityScore;
    const columnIndex = impactScore - 1;

    const matrixRows = document.querySelectorAll(
        ".risk-matrix .matrix-row"
    );

    const selectedRow = matrixRows[rowIndex];

    if (selectedRow) {

        const cells = selectedRow.querySelectorAll(".matrix-cell");
        const selectedCell = cells[columnIndex];

        if (selectedCell) {
            selectedCell.classList.add("selected");
        }
    }

    // Update result
    resultText.textContent =
        `${inherentRiskRating} (${inherentRiskScore}/25)`;

    // Store calculated rating
    document.getElementById("InherentRiskRating").value =
        inherentRiskRating;

    // Recalculate residual risk
   updateResidualRisk();
}


const residualBadge = document.getElementById("ResidualRiskBadge");

const residualCells = document.querySelectorAll(
    ".residual-matrix-cell"
);

function updateResidualRisk() {

    const mitigation = mitigationSelect.value;

    // Clear previous matrix selection
    residualCells.forEach(cell => {
        cell.classList.remove("selected");
    });

    // Keep the inherent risk display synchronized
    const inherentDisplay = document.getElementById("InherentRiskDisplay");

    if (inherentDisplay) {
        inherentDisplay.value = inherentRiskRating || "";
    }

    // Check whether both values are available
    if (!inherentRiskRating || !mitigation) {

        document.getElementById("ResidualRiskLevel").value = "";

        residualBadge.className = "residual-result-badge";
        residualBadge.innerHTML = `
            <i class="bi bi-hourglass-split"></i>
            <span>Select Mitigation Rating</span>
        `;

        recommendationSection.classList.add("d-none");

        recommendation.required = false;
        mitigationDate.required = false;

        return;
    }

    // Calculate residual risk
    const residual = ResidualRiskMatrix[inherentRiskRating]?.[mitigation];

    if (!residual) {
        console.error("Residual risk calculation failed:", {
            inherentRiskRating,
            mitigation
        });
        return;
    }

    // Find and highlight the matching matrix cell
    const selectedCell = document.querySelector(
        `.residual-matrix-cell[data-inherent="${inherentRiskRating}"][data-mitigation="${mitigation}"]`
    );

    if (selectedCell) {
        selectedCell.classList.add("selected");
    }

    // Update result badge
    residualBadge.className = "residual-result-badge";

    switch (residual) {

        case "Very Low":
            residualBadge.classList.add("risk-very-low");
            break;

        case "Low":
            residualBadge.classList.add("risk-low");
            break;

        case "Moderate":
            residualBadge.classList.add("risk-medium");
            break;

        case "High":
            residualBadge.classList.add("risk-high");
            break;

        case "Very High":
            residualBadge.classList.add("risk-very-high");
            break;
    }

    residualBadge.innerHTML = `
        <i class="bi bi-shield-check"></i>
        <span>${residual}</span>
    `;

    // Update hidden field
    document.getElementById("ResidualRiskLevel").value = residual;

    // Recommendation rules
    if (
        residual === "Moderate" ||
        residual === "High" ||
        residual === "Very High"
    ) {

        recommendationSection.classList.remove("d-none");

        recommendation.required = true;
        mitigationDate.required = true;

    } else {

        recommendationSection.classList.add("d-none");

        recommendation.required = false;
        mitigationDate.required = false;

        recommendation.value = "";
        mitigationDate.value = "";
    }
}




probabilitySelect.addEventListener("change", updateRiskRating);
impactSelect.addEventListener("change", updateRiskRating);


mitigationSelect.addEventListener("change", updateResidualRisk);



const form = document.getElementById("createRiskForm");
const modalDiv = document.getElementById("responseModal");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const data = {
    RiskDate: document.getElementById("RiskDate").value,
    IdentifiedRisk: document.getElementById("IdentifiedRisk").value,
    SourceOfRisk: document.getElementById("SourceOfRisk").value,
    RiskCategory: document.getElementById("RiskCategory").value,

    RiskSubCategory: document.getElementById("RiskSubCategory").value,
    RiskEvent: document.getElementById("RiskEvent").value,

    RiskEventDescription: document.getElementById("RiskDescription").value,

    Effect: document.getElementById("Effect").value,
    Probability: document.getElementById("Probability").value,
    ImpactLevel: document.getElementById("ImpactLevel").value,

    InherentRiskRating: document.getElementById("InherentRiskRating").value,
    ResidualRiskLevel: document.getElementById("ResidualRiskLevel").value,

    ExistingRiskMitigation: document.getElementById("ExistingMitigation").value,
    MitigationRating: document.getElementById("MitigationRating").value,
    Recommendation: document.getElementById("Recommendation").value,

    MitigationPlannedDate: document.getElementById("MitigationPlannedDate").value,
    RiskOwner: document.getElementById("RiskOwner").value,


  };
  console.log(data);
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    formData.append(key, value ?? "");
  });

  const fileInput = document.getElementById("RiskAttachment");

  if (fileInput.files.length > 0) {
    formData.append("file", fileInput.files[0]);
  }


  const response = await fetch("/Maker/createrisk", {
    method: "POST",
    body: formData
  });

  const result = await response.json();
  const modalElement = new bootstrap.Modal(modalDiv);
  const modalTitle = document.getElementById("modalTitle");
  const messageBox = document.getElementById("modalMessage");
  const modalIcon = document.getElementById("modalIcon");
  const okButton = document.getElementById("okButton");

  if (response.ok) {

    okButton.classList.remove("btn-danger");
    okButton.classList.add("btn-success");

    modalIcon.innerHTML =
      '<i class="bi bi-check-circle-fill text-success" style="font-size:60px;"></i>';

    modalTitle.textContent = "Submission Successful!";
    messageBox.innerHTML = `
    <p class="text-success fw-bold">
        Thank you for your cooperation and commitment to strengthening the Bank's risk management
    </p>

    <div class="alert alert-info mt-2">
        <strong>Risk ID:</strong> ${result.riskId}
    </div>
`;
    console.log(result.riskId);
    modalElement.show();

    function handleModalClose() {
      form.reset();
      modalDiv.removeEventListener("hidden.bs.modal", handleModalClose);
    }

    modalDiv.addEventListener("hidden.bs.modal", handleModalClose);

  } else {

    okButton.classList.remove("btn-success");
    okButton.classList.add("btn-danger");

    modalIcon.innerHTML =
      '<i class="bi bi-x-circle-fill text-danger" style="font-size:60px;"></i>';

    modalTitle.textContent = "Error";
    messageBox.innerHTML =
      '<p class="text-danger fw-bold">Something went wrong!</p>' +
      '<pre class="text-muted small">Failed to register risk</pre>';

    modalElement.show();
  }
});





/* =========================================================
   SUPPORTING DOCUMENTS - FILE SELECTION
========================================================= */

const attachmentInput = document.getElementById("RiskAttachment");
const selectedFilesContainer = document.getElementById("selectedFiles");

function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(fileName) {
    const extension = fileName.split(".").pop().toLowerCase();

    const icons = {
        pdf: "bi-file-earmark-pdf",
        doc: "bi-file-earmark-word",
        docx: "bi-file-earmark-word",
        xls: "bi-file-earmark-excel",
        xlsx: "bi-file-earmark-excel",
        png: "bi-file-earmark-image",
        jpg: "bi-file-earmark-image",
        jpeg: "bi-file-earmark-image",
        gif: "bi-file-earmark-image",
        txt: "bi-file-earmark-text"
    };

    return icons[extension] || "bi-file-earmark";
}

function displaySelectedFiles() {

    selectedFilesContainer.innerHTML = "";

    const files = Array.from(attachmentInput.files);

    if (files.length === 0) {
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "no-files-message";
        emptyMessage.textContent = "No documents selected yet.";

        selectedFilesContainer.appendChild(emptyMessage);
        return;
    }

    files.forEach((file, index) => {

        const fileItem = document.createElement("div");
        fileItem.className = "selected-file-item";

        const fileIcon = document.createElement("div");
        fileIcon.className = "selected-file-icon";

        const icon = document.createElement("i");
        icon.className = `bi ${getFileIcon(file.name)}`;

        fileIcon.appendChild(icon);

        const fileInfo = document.createElement("div");
        fileInfo.className = "selected-file-info";

        const fileName = document.createElement("span");
        fileName.className = "selected-file-name";
        fileName.textContent = file.name;
        fileName.title = file.name;

        const fileSize = document.createElement("span");
        fileSize.className = "selected-file-size";
        fileSize.textContent = formatFileSize(file.size);

        fileInfo.append(fileName, fileSize);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-selected-file";
        removeButton.setAttribute("aria-label", `Remove ${file.name}`);
        removeButton.title = "Remove file";
        removeButton.innerHTML = '<i class="bi bi-x-lg"></i>';

        removeButton.addEventListener("click", function () {

            const dataTransfer = new DataTransfer();

            Array.from(attachmentInput.files).forEach((currentFile, currentIndex) => {
                if (currentIndex !== index) {
                    dataTransfer.items.add(currentFile);
                }
            });

            attachmentInput.files = dataTransfer.files;

            displaySelectedFiles();
        });

        fileItem.append(fileIcon, fileInfo, removeButton);

        selectedFilesContainer.appendChild(fileItem);
    });
}

// Display selected documents
attachmentInput.addEventListener("change", displaySelectedFiles);

// Initial empty state
displaySelectedFiles();


