const RISK_LEVELS = {
  HIGH: { label: "HIGH", color: "red", threshold: 20 },
  MEDIUM: { label: "MEDIUM", color: "yellow", threshold: 10 },
  LOW: { label: "LOW", color: "green", threshold: 0 },
};

const MIN_SAMPLE_SIZE_WARNING = 5;

const PROTECTED_ATTRIBUTE_CANDIDATES = [
  "protected_group",
  "group",
  "demographic_group",
  "gender",
  "race",
  "ethnicity",
  "age_group",
  "disability_status",
  "veteran_status",
  "region",
];

const normalizeKey = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "unknown";

const normalizeHeader = (value = "") => value.toString().trim().toLowerCase();

const toPercentage = (value) => Number(value.toFixed(2));

const getRecordName = (row, index) =>
  row.name || row.id || row.applicant_id || row.patient_id || row.record_id || `Row ${index + 1}`;

export const detectProtectedAttribute = (rows) => {
  const firstRow = rows?.[0] || {};
  const headers = Object.keys(firstRow);
  const normalizedHeaderMap = new Map(
    headers.map((header) => [normalizeHeader(header), header]),
  );

  return (
    PROTECTED_ATTRIBUTE_CANDIDATES.map((candidate) =>
      normalizedHeaderMap.get(candidate),
    ).find(Boolean) || null
  );
};

const getSelectionRate = (selectedCount, totalCount) => {
  if (!totalCount) {
    return 0;
  }

  return toPercentage((selectedCount / totalCount) * 100);
};

const getBiasRisk = (disparity) => {
  if (disparity > RISK_LEVELS.HIGH.threshold) {
    return RISK_LEVELS.HIGH;
  }

  if (disparity >= RISK_LEVELS.MEDIUM.threshold) {
    return RISK_LEVELS.MEDIUM;
  }

  return RISK_LEVELS.LOW;
};

const cloneRows = (rows) => rows.map((row) => ({ ...row }));

const buildGroup = (key, label, rows, totalRecords) => {
  const selectedRows = rows.filter((row) => row.selected === 1);
  const rejectedRows = rows.filter((row) => row.selected === 0);

  return {
    key,
    label,
    count: rows.length,
    selected_count: selectedRows.length,
    rejected_count: rejectedRows.length,
    selection_rate: getSelectionRate(selectedRows.length, rows.length),
    representation_percent: getSelectionRate(rows.length, totalRecords),
    selected_names: selectedRows.map(getRecordName),
    rejected_names: rejectedRows.map(getRecordName),
  };
};

const buildGroupStats = (rows, protectedAttribute) => {
  const groupedRows = new Map();
  const groupLabels = new Map();

  rows.forEach((row) => {
    const rawValue = row[protectedAttribute];
    const label = rawValue?.toString().trim() || "Unknown";
    const key = normalizeKey(label);

    if (!groupedRows.has(key)) {
      groupedRows.set(key, []);
      groupLabels.set(key, label);
    }

    groupedRows.get(key).push(row);
  });

  return Object.fromEntries(
    [...groupedRows.entries()].map(([key, groupRows]) => [
      key,
      buildGroup(key, groupLabels.get(key), groupRows, rows.length),
    ]),
  );
};

const getAdverseImpactRatio = (rates) => {
  if (rates.length === 0 || rates.every((rate) => rate === 0)) {
    return 100;
  }

  const higherRate = Math.max(...rates);
  const lowerRate = Math.min(...rates);

  if (higherRate === 0) {
    return 0;
  }

  return toPercentage((lowerRate / higherRate) * 100);
};

const getParityTargetCount = (targetRate, groupCount) =>
  Math.min(groupCount, Math.max(0, Math.round((targetRate / 100) * groupCount)));

const getExtremeGroups = (groupEntries) => {
  const sorted = [...groupEntries].sort((a, b) => {
    if (a.selection_rate !== b.selection_rate) {
      return a.selection_rate - b.selection_rate;
    }

    return b.count - a.count;
  });

  return {
    lowerGroup: sorted[0],
    higherGroup: sorted[sorted.length - 1],
  };
};

const buildWarnings = (groupEntries, disparity, adverseImpactRatio, protectedAttribute) => {
  const warnings = [];

  if (groupEntries.some((group) => group.count < MIN_SAMPLE_SIZE_WARNING)) {
    warnings.push(
      `One or more ${protectedAttribute} groups have a very small sample size, so fairness metrics may be noisy.`,
    );
  }

  if (groupEntries.some((group) => group.selected_count === 0)) {
    warnings.push(
      "At least one group has zero selected records, which is a strong sign of decision imbalance.",
    );
  }

  if (adverseImpactRatio < 80) {
    warnings.push(
      "The adverse impact ratio is below the 80% rule, which is a common fairness warning threshold.",
    );
  }

  if (disparity > 20) {
    warnings.push(
      "The gap between group selection rates is above 20 percentage points and should be reviewed before deployment.",
    );
  }

  return warnings;
};

const buildRecommendations = (analysis) => {
  const recommendations = [];
  const lowerGroupLabel = analysis.lower_group_label || analysis.lower_group;

  if (analysis.bias_risk !== "LOW") {
    recommendations.push(
      `Review decision criteria and features that may be acting as proxies for the ${lowerGroupLabel} group.`,
    );
  }

  if (analysis.estimated_additional_selections_needed > 0) {
    recommendations.push(
      `Re-evaluate at least ${analysis.estimated_additional_selections_needed} rejected ${lowerGroupLabel} record(s) to move closer to parity.`,
    );
  }

  if (analysis.adverse_impact_ratio < 80) {
    recommendations.push(
      "Track the adverse impact ratio during every model refresh and stop deployment if it drops below the 80% rule.",
    );
  }

  if (analysis.warnings.length > 0) {
    recommendations.push(
      "Increase the audit sample size or add more representative data before making high-stakes deployment decisions.",
    );
  }

  recommendations.push(
    "Pair fairness review with human spot-checks on borderline accepted and rejected records before production rollout.",
  );

  return recommendations.slice(0, 4);
};

export const analyzeBias = (rows, options = {}) => {
  const protectedAttribute =
    options.protectedAttribute || detectProtectedAttribute(rows);

  if (!protectedAttribute) {
    throw new Error(
      `Missing group column. Add one of: ${PROTECTED_ATTRIBUTE_CANDIDATES.join(", ")}.`,
    );
  }

  const groups = buildGroupStats(rows, protectedAttribute);
  const groupEntries = Object.values(groups);

  if (groupEntries.length < 2) {
    throw new Error(
      `Column "${protectedAttribute}" must contain at least two groups for a fairness comparison.`,
    );
  }

  const selectedCount = rows.filter((row) => row.selected === 1).length;
  const overallSelectionRate = getSelectionRate(selectedCount, rows.length);
  const selectionRates = groupEntries.map((group) => group.selection_rate);
  const disparity = toPercentage(Math.max(...selectionRates) - Math.min(...selectionRates));
  const adverseImpactRatio = getAdverseImpactRatio(selectionRates);
  const biasRisk = getBiasRisk(disparity);
  const { lowerGroup, higherGroup } = getExtremeGroups(groupEntries);
  const parityTargetRate = higherGroup.selection_rate;
  const parityTargetSelected = getParityTargetCount(
    parityTargetRate,
    lowerGroup.count,
  );
  const estimatedAdditionalSelectionsNeeded = Math.max(
    0,
    parityTargetSelected - lowerGroup.selected_count,
  );
  const warnings = buildWarnings(
    groupEntries,
    disparity,
    adverseImpactRatio,
    protectedAttribute,
  );

  const maleGroup = groups.m || groups.male || { count: 0, selected_count: 0, selection_rate: 0 };
  const femaleGroup = groups.f || groups.female || { count: 0, selected_count: 0, selection_rate: 0 };

  const analysis = {
    datasetSize: rows.length,
    protected_attribute: protectedAttribute,
    group_count: groupEntries.length,
    selected_count: selectedCount,
    overall_selection_rate: overallSelectionRate,
    male_count: maleGroup.count,
    female_count: femaleGroup.count,
    male_selected_count: maleGroup.selected_count,
    female_selected_count: femaleGroup.selected_count,
    male_selection_rate: maleGroup.selection_rate,
    female_selection_rate: femaleGroup.selection_rate,
    disparity_percent: disparity,
    bias_score: disparity,
    bias_risk: biasRisk.label,
    bias_color: biasRisk.color,
    adverse_impact_ratio: adverseImpactRatio,
    parity_gap_percent: disparity,
    lower_group: lowerGroup.key,
    lower_group_label: lowerGroup.label,
    higher_group: higherGroup.key,
    higher_group_label: higherGroup.label,
    parity_target_rate: parityTargetRate,
    estimated_additional_selections_needed: estimatedAdditionalSelectionsNeeded,
    groups,
    group_entries: groupEntries,
    warnings,
  };

  return {
    ...analysis,
    recommendations: buildRecommendations(analysis),
  };
};

const buildAdjustedRows = (rows, targetRate, groupKey, protectedAttribute) => {
  const adjustedRows = cloneRows(rows);
  const targetRows = adjustedRows.filter(
    (row) => normalizeKey(row[protectedAttribute]) === groupKey,
  );
  const currentSelected = targetRows.filter((row) => row.selected === 1);
  const currentRejected = targetRows.filter((row) => row.selected === 0);
  const desiredSelectedCount = getParityTargetCount(targetRate, targetRows.length);
  const delta = desiredSelectedCount - currentSelected.length;
  const changedCandidates = [];

  if (delta > 0) {
    currentRejected.slice(0, delta).forEach((row, index) => {
      row.selected = 1;
      changedCandidates.push({
        name: getRecordName(row, index),
        group: row[protectedAttribute],
        action: "selected",
      });
    });
  }

  if (delta < 0) {
    currentSelected.slice(delta).forEach((row, index) => {
      row.selected = 0;
      changedCandidates.push({
        name: getRecordName(row, index),
        group: row[protectedAttribute],
        action: "deselected",
      });
    });
  }

  return {
    adjustedRows,
    changedCandidates,
    desiredSelectedCount,
  };
};

export const simulateBiasFix = (rows, options = {}) => {
  const baseline = analyzeBias(rows, options);
  const targetGroup = baseline.lower_group;
  const targetGroupLabel = baseline.lower_group_label;
  const providedTargetRate = options.targetRate ?? options.targetFemaleRate;
  const baselineTargetRate = baseline.parity_target_rate;
  const targetRate =
    typeof providedTargetRate === "number"
      ? Math.max(0, Math.min(100, toPercentage(providedTargetRate)))
      : baselineTargetRate;
  const { adjustedRows, changedCandidates, desiredSelectedCount } = buildAdjustedRows(
    rows,
    targetRate,
    targetGroup,
    baseline.protected_attribute,
  );
  const after = analyzeBias(adjustedRows, {
    protectedAttribute: baseline.protected_attribute,
  });

  return {
    before: baseline,
    after,
    target_group: targetGroup,
    target_group_label: targetGroupLabel,
    protected_attribute: baseline.protected_attribute,
    target_rate: targetRate,
    changed_candidates: changedCandidates,
    changed_candidate_count: changedCandidates.length,
    desired_selected_count: desiredSelectedCount,
    feasible_change:
      desiredSelectedCount <=
      baseline.groups[targetGroup].selected_count +
        baseline.groups[targetGroup].rejected_count,
    auto_fix_summary:
      changedCandidates.length > 0
        ? `Simulated ${changedCandidates.length} record-level change(s) for the ${targetGroupLabel} group to move toward the target rate.`
        : "No record-level change was needed because the target rate is already met.",
  };
};

export const validateDatasetRows = (rows, options = {}) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Dataset is empty. Upload a CSV with at least one record.");
  }

  const protectedAttribute =
    options.protectedAttribute || detectProtectedAttribute(rows);

  if (options.requireGroup !== false && !protectedAttribute) {
    throw new Error(
      `Missing group column. Add one of: ${PROTECTED_ATTRIBUTE_CANDIDATES.join(", ")}.`,
    );
  }

  if (protectedAttribute && !Object.hasOwn(rows[0], protectedAttribute)) {
    throw new Error(`Selected group column "${protectedAttribute}" was not found in the dataset.`);
  }

  rows.forEach((row, index) => {
    const selected = row.selected;
    const groupValue = protectedAttribute
      ? row[protectedAttribute]?.toString().trim()
      : "not-required";

    if (![0, 1].includes(selected)) {
      throw new Error(
        `Row ${index + 1} is invalid. Expected selected to be 1 or 0.`,
      );
    }

    if (!groupValue) {
      throw new Error(
        `Row ${index + 1} is invalid. Expected "${protectedAttribute}" to contain a group value.`,
      );
    }
  });
};
