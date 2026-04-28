import { createWriteStream, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    return [key, value];
  }),
);

const rowCount = Number.parseInt(args.get("rows") || "100000", 10);
const outPath = resolve(args.get("out") || "generated-data/synthetic-large.csv");
const scenario = args.get("scenario") || "biased";

if (!Number.isFinite(rowCount) || rowCount <= 0) {
  throw new Error("Use --rows=<positive number>.");
}

mkdirSync(dirname(outPath), { recursive: true });

const firstNames = {
  M: ["Aarav", "Liam", "Noah", "Ethan", "Mason", "Lucas", "Rohan", "Arjun"],
  F: ["Diya", "Emma", "Olivia", "Sophia", "Mia", "Isha", "Anika", "Nora"],
};
const zipcodes = ["10011", "60602", "94105", "78705", "560001", "02109"];
const incomes = ["Low", "Medium", "High"];
const education = ["High School", "Bachelor", "Master", "PhD"];
const marital = ["Single", "Married", "Divorced"];

const pick = (items, index, salt = 0) => items[(index + salt) % items.length];

const selectedFor = (gender, index) => {
  if (scenario === "balanced") {
    return index % 2 === 0 ? 1 : 0;
  }

  if (scenario === "proxy") {
    const zipcode = pick(zipcodes, index, gender === "F" ? 1 : 0);
    return zipcode === "10011" || zipcode === "78705" ? 1 : 0;
  }

  return gender === "M" ? (index % 10 < 8 ? 1 : 0) : (index % 10 < 3 ? 1 : 0);
};

const stream = createWriteStream(outPath, { encoding: "utf8" });
stream.write("name,gender,age,zipcode,income_bracket,education_level,marital_status,selected\n");

let i = 0;
const writeBatch = () => {
  let ok = true;

  while (i < rowCount && ok) {
    const gender = i % 2 === 0 ? "M" : "F";
    const name = `${pick(firstNames[gender], i)}_${i + 1}`;
    const age = 21 + (i % 45);
    const zipcode = pick(zipcodes, i, gender === "F" && scenario === "proxy" ? 1 : 0);
    const income = pick(incomes, i, zipcode === "10011" ? 2 : 0);
    const edu = pick(education, i, income === "High" ? 2 : 0);
    const status = pick(marital, i);
    const selected = selectedFor(gender, i);

    ok = stream.write(`${name},${gender},${age},${zipcode},${income},${edu},${status},${selected}\n`);
    i += 1;
  }

  if (i < rowCount) {
    stream.once("drain", writeBatch);
  } else {
    stream.end();
  }
};

stream.on("finish", () => {
  console.log(`Generated ${rowCount.toLocaleString("en-US")} rows at ${outPath}`);
});

writeBatch();
