import { prisma } from "../src/db/prisma.js";
import { SEED_VARIABLES } from "./seed-data.js";

async function main() {
  for (const variable of SEED_VARIABLES) {
    const { value: _initialValue, ...definition } = variable;

    await prisma.variable.upsert({
      where: { key: variable.key },
      create: variable,
      update: definition,
    });
  }

  console.log(`Seeded ${SEED_VARIABLES.length} variables`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
