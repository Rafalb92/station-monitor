import { prisma } from "../src/db/prisma.js";

// Labels and units are UI data shown to Polish-speaking operators.
const variables = [
  {
    key: "temperature",
    label: "Temperatura",
    unit: "°C",
    min: 0,
    max: 120,
    step: 0.5,
    value: 65,
  },
  {
    key: "pressure",
    label: "Ciśnienie",
    unit: "bar",
    min: 0,
    max: 10,
    step: 0.1,
    value: 4.2,
  },
  {
    key: "throughput",
    label: "Wydajność",
    unit: "szt./h",
    min: 0,
    max: 600,
    step: 5,
    value: 240,
  },
];

async function main() {
  for (const variable of variables) {
    const { value: _initialValue, ...definition } = variable;

    await prisma.variable.upsert({
      where: { key: variable.key },
      create: variable,
      update: definition,
    });
  }

  console.log(`Seeded ${variables.length} variables`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
