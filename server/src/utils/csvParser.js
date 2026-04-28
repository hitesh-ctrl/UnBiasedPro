import { parse } from "csv-parse/sync";

const normalizeSelected = (value) => Number.parseInt(value, 10);

export const parseCsvBuffer = (buffer) => {
  const records = parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  return records.map((record) => ({
    name: record.name,
    gender: record.gender,
    selected: normalizeSelected(record.selected),
  }));
};
