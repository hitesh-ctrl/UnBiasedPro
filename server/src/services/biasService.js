const RISK_LEVELS = {
  HIGH: { label: "HIGH", color: "red", threshold: 20 },
  MEDIUM: { label: "MEDIUM", color: "yellow", threshold: 10 },
  LOW: { label: "LOW", color: "green", threshold: 0 },
};

const MIN_SAMPLE_SIZE_WARNING = 5;

const normalizeGender = (value = "") => value.toString().trim().toUpperCase();

const toPercentage = (value) => Number(value.toFixed(2));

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

const buildGroup = (label, rows, totalRecords) => {
  const selectedRows = rows.filter((row) => row.selected === 1);
  const rejectedRows = rows.filter((row) => row.selected === 0);

  return {
    label,
    count: rows.length,
    selected_count: selectedRows.length,
    rejected_count: rejectedRows.length,
    selection_rate: getSelectionRate(selectedRows.length, rows.length),
    representation_percent: getSelectionRate(rows.length, totalRecords),
    selected_names: selectedRows.map((row) => row.name),
    rejected_names: rejectedRows.map((row) => row.name),
  };
};

const buildGroupStats = (rows) => {
  const maleRows = rows.filter((row) => normalizeGender(row.gender) === "M");
  const femaleRows = rows.filter((row) => normalizeGender(row.gender) === "F");

  return {
    male: buildGroup("Male", maleRows, rows.length),
    female: buildGroup("Female", femaleRows, rows.length),
  };
};

const getAdverseImpactRatio = (maleRate, femaleRate) => {
  if (maleRate === 0 && femaleRate === 0) {
    return 100;
  }

  const higherRate = Math.max(maleRate, femaleRate);
  const lowerRate = Math.min(maleRate, femaleRate);

  if (higherRate === 0) {
    return 0;
  }

  return toPercentage((lowerRate / higherRate) * 100);
};

const getParityTargetCount = (targetRate, groupCount) =>
  Math.min(groupCount, Math.max(0, Math.round((targetRate / 100) * groupCount)));

const buildWarnings = (groups, disparity, adverseImpactRatio) => {
  const warnings = [];

  if (
    groups.male.count < MIN_SAMPLE_SIZE_WARNING ||
    groups.female.count < MIN_SAMPLE_SIZE_WARNING
  ) {
    warnings.push(
      "One or more gender groups have a very small sample size, so fairness metrics may be noisy.",
    );
  }

  if (groups.male.selected_count === 0 || groups.female.selected_count === 0) {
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
  const lowerGroup =
    analysis.female_selection_rate <= analysis.male_selection_rate
      ? "female"
      : "male";

  if (analysis.bias_risk !== "LOW") {
    recommendations.push(
      `Review the decision criteria and features that may be acting as proxies for ${lowerGroup} candidates.`,
    );
  }

  if (analysis.estimated_additional_selections_needed > 0) {
    recommendations.push(
      `Re-evaluate at least ${analysis.estimated_additional_selections_needed} rejected ${lowerGroup} records to move closer to parity.`,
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
    "Pair fairness review with human spot-checks on borderline accepted and rejected candidates before production rollout.",
  );

  return recommendations.slice(0, 4);
};

export const analyzeBias = (rows) => {
  const groups = buildGroupStats(rows);
  const selectedCount = rows.filter((row) => row.selected === 1).length;
  const overallSelectionRate = getSelectionRate(selectedCount, rows.length);
  const disparity = toPercentage(
    Math.abs(groups.male.selection_rate - groups.female.selection_rate),
  );
  const adverseImpactRatio = getAdverseImpactRatio(
    groups.male.selection_rate,
    groups.female.selection_rate,
  );
  const biasRisk = getBiasRisk(disparity);
  const lowerGroupKey =
    groups.female.selection_rate <= groups.male.selection_rate ? "female" : "male";
  const higherGroupKey = lowerGroupKey === "female" ? "male" : "female";
  const lowerGroup = groups[lowerGroupKey];
  const higherGroup = groups[higherGroupKey];
  const parityTargetRate = higherGroup.selection_rate;
  const parityTargetSelected = getParityTargetCount(
    parityTargetRate,
    lowerGroup.count,
  );
  const estimatedAdditionalSelectionsNeeded = Math.max(
    0,
    parityTargetSelected - lowerGroup.selected_count,
  );
  const warnings = buildWarnings(groups, disparity, adverseImpactRatio);

  const analysis = {
    datasetSize: rows.length,
    selected_count: selectedCount,
    overall_selection_rate: overallSelectionRate,
    male_count: groups.male.count,
    female_count: groups.female.count,
    male_selected_count: groups.male.selected_count,
    female_selected_count: groups.female.selected_count,
    male_selection_rate: groups.male.selection_rate,
    female_selection_rate: groups.female.selection_rate,
    disparity_percent: disparity,
    bias_score: disparity,
    bias_risk: biasRisk.label,
    bias_color: biasRisk.color,
    adverse_impact_ratio: adverseImpactRatio,
    parity_gap_percent: disparity,
    lower_group: lowerGroupKey,
    higher_group: higherGroupKey,
    parity_target_rate: parityTargetRate,
    estimated_additional_selections_needed: estimatedAdditionalSelectionsNeeded,
    groups,
    warnings,
  };

  return {
    ...analysis,
    recommendations: buildRecommendations(analysis),
  };
};

const buildAdjustedRows = (rows, targetRate, groupKey) => {
  const adjustedRows = cloneRows(rows);
  const targetGender = groupKey === "female" ? "F" : "M";
  const targetRows = adjustedRows.filter(
    (row) => normalizeGender(row.gender) === targetGender,
  );
  const currentSelected = targetRows.filter((row) => row.selected === 1);
  const currentRejected = targetRows.filter((row) => row.selected === 0);
  const desiredSelectedCount = getParityTargetCount(targetRate, targetRows.length);
  const delta = desiredSelectedCount - currentSelected.length;
  const changedCandidates = [];

  if (delta > 0) {
    currentRejected.slice(0, delta).forEach((row) => {
      row.selected = 1;
      changedCandidates.push({
        name: row.name,
        gender: row.gender,
        action: "selected",
      });
    });
  }

  if (delta < 0) {
    currentSelected.slice(delta).forEach((row) => {
      row.selected = 0;
      changedCandidates.push({
        name: row.name,
        gender: row.gender,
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
  const baseline = analyzeBias(rows);
  const targetGroup = "female";
  const providedTargetRate = options.targetFemaleRate;
  const baselineTargetRate = baseline.parity_target_rate;
  const targetRate =
    typeof providedTargetRate === "number"
      ? Math.max(0, Math.min(100, toPercentage(providedTargetRate)))
      : baselineTargetRate;
  const { adjustedRows, changedCandidates, desiredSelectedCount } = buildAdjustedRows(
    rows,
    targetRate,
    targetGroup,
  );
  const after = analyzeBias(adjustedRows);

  return {
    before: baseline,
    after,
    target_group: targetGroup,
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
        ? `Simulated ${changedCandidates.length} record-level change(s) for the female group to move toward the target rate.`
        : "No record-level change was needed because the target rate is already met.",
  };
};

export const validateDatasetRows = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Dataset is empty. Upload a CSV with at least one record.");
  }

  rows.forEach((row, index) => {
    const gender = normalizeGender(row.gender);
    const selected = row.selected;

    if (!row.name || !gender || ![0, 1].includes(selected)) {
      throw new Error(
        `Row ${index + 1} is invalid. Expected fields: name, gender (M/F), selected (1/0).`,
      );
    }

    if (!["M", "F"].includes(gender)) {
      throw new Error(
        `Row ${index + 1} has unsupported gender "${row.gender}". Use only M or F.`,
      );
    }
  });
};
