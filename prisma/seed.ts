import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("admin1234", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@space-cots.local" },
    update: {},
    create: {
      email: "admin@space-cots.local",
      name: "Admin",
      passwordHash,
      role: "ADMIN",
    },
  });

  const viewerHash = await bcrypt.hash("viewer1234", 12);
  await prisma.user.upsert({
    where: { email: "viewer@space-cots.local" },
    update: {},
    create: {
      email: "viewer@space-cots.local",
      name: "Viewer",
      passwordHash: viewerHash,
      role: "VIEWER",
    },
  });

  const ti = await prisma.supplier.upsert({
    where: { name: "Texas Instruments" },
    update: {},
    create: {
      name: "Texas Instruments",
      country: "US",
      leadTimeWeeks: 12,
      contactInfo: "space-cots@ti.example",
    },
  });

  const murata = await prisma.supplier.upsert({
    where: { name: "Murata" },
    update: {},
    create: {
      name: "Murata",
      country: "JP",
      leadTimeWeeks: 8,
      contactInfo: "space@murata.example",
    },
  });

  const radHardFpga = await prisma.part.upsert({
    where: {
      partNumber_manufacturer: {
        partNumber: "LM139AWRLQMLV",
        manufacturer: "Texas Instruments",
      },
    },
    update: {
      esaQplListed: true,
      jaxaQplListed: true,
      qplReference: "ESCC 2260 / JAXA-QTS sample",
      registrationNumber: "ESCC 2260 / JAXA-QTS sample",
      partGrade: "Grade 1",
      marketClass: "INDUSTRIAL",
      ratings: "±5mV offset, -55~125°C",
      category: "IC",
    },
    create: {
      partNumber: "LM139AWRLQMLV",
      manufacturer: "Texas Instruments",
      category: "IC",
      description: "Quad differential comparator, QMLV radiation hardened",
      packageType: "CFP",
      datasheetUrl: "https://www.ti.com/lit/ds/symlink/lm139.pdf",
      ratings: "±5mV offset, -55~125°C",
      partGrade: "Grade 1",
      marketClass: "INDUSTRIAL",
      registrationNumber: "ESCC 2260 / JAXA-QTS sample",
      rohsStatus: "COMPLIANT",
      lifecycleStatus: "ACTIVE",
      isUnverified: false,
      esaQplListed: true,
      jaxaQplListed: true,
      qplReference: "ESCC 2260 / JAXA-QTS sample",
      spaceQualification: {
        create: {
          radiationTidKrad: 100,
          radiationSeeStatus: "IMMUNE",
          latchUpTested: "Y",
          operatingTempMin: -55,
          operatingTempMax: 125,
          screeningLevel: "QMLV",
          deratingApplied: "Y",
          qualificationLevel: "GRADE_1",
          notes: "ESA-style Grade 1 flight candidate (sample seed)",
        },
      },
      suppliers: { create: [{ supplierId: ti.id, currency: "USD" }] },
      heritage: {
        create: [
          {
            missionName: "Sample LEO Bus",
            agency: "ESA",
            launchDate: new Date("2022-06-15"),
            orbitType: "LEO",
            result: "NOMINAL",
          },
        ],
      },
      testReports: {
        create: [
          {
            testType: "RADIATION",
            testDate: new Date("2021-11-01"),
            resultSummary: "TID 100 krad(Si) pass, no SEL observed",
          },
        ],
      },
    },
  });

  const ceramicCap = await prisma.part.upsert({
    where: {
      partNumber_manufacturer: {
        partNumber: "GRM188R71H104KA93",
        manufacturer: "Murata",
      },
    },
    update: {
      category: "CAPACITOR",
      ratings: "0.1uF 50V X7R",
      partGrade: "Commercial",
      marketClass: "AUTOMOTIVE",
    },
    create: {
      partNumber: "GRM188R71H104KA93",
      manufacturer: "Murata",
      category: "CAPACITOR",
      description: "0.1uF 50V X7R 0603 MLCC (COTS)",
      packageType: "0603",
      ratings: "0.1uF 50V X7R",
      partGrade: "Commercial",
      marketClass: "AUTOMOTIVE",
      rohsStatus: "COMPLIANT",
      lifecycleStatus: "NRND",
      isUnverified: true,
      spaceQualification: {
        create: {
          radiationSeeStatus: "NOT_TESTED",
          operatingTempMin: -55,
          operatingTempMax: 125,
          screeningLevel: "Commercial",
          qualificationLevel: "UNVERIFIED",
          notes: "Radiation data missing — show 미검증 badge",
        },
      },
      suppliers: { create: [{ supplierId: murata.id }] },
    },
  });

  const commercialOpamp = await prisma.part.upsert({
    where: {
      partNumber_manufacturer: {
        partNumber: "OPA2277U",
        manufacturer: "Texas Instruments",
      },
    },
    update: {
      esaQplListed: false,
      jaxaQplListed: false,
      category: "IC",
      partGrade: "Grade 3",
      marketClass: "INDUSTRIAL",
      ratings: "±10µV Vos",
    },
    create: {
      partNumber: "OPA2277U",
      manufacturer: "Texas Instruments",
      category: "IC",
      description: "High precision dual op-amp (COTS candidate)",
      packageType: "SOIC-8",
      ratings: "±10µV Vos",
      partGrade: "Grade 3",
      marketClass: "INDUSTRIAL",
      lifecycleStatus: "ACTIVE",
      isUnverified: false,
      esaQplListed: false,
      jaxaQplListed: false,
      spaceQualification: {
        create: {
          radiationTidKrad: 30,
          radiationSeeStatus: "SENSITIVE",
          latchUpTested: "Y",
          operatingTempMin: -40,
          operatingTempMax: 85,
          screeningLevel: "Commercial + lot screening",
          deratingApplied: "Y",
          qualificationLevel: "GRADE_3",
        },
      },
      suppliers: { create: [{ supplierId: ti.id }] },
    },
  });

  await prisma.alternate.upsert({
    where: {
      partId_alternatePartId: {
        partId: commercialOpamp.id,
        alternatePartId: radHardFpga.id,
      },
    },
    update: {},
    create: {
      partId: commercialOpamp.id,
      alternatePartId: radHardFpga.id,
      compatibilityNote: "Functional alternate only — package/pinout differ",
    },
  });

  console.log("Seed complete:", {
    admin: admin.email,
    parts: [radHardFpga.partNumber, ceramicCap.partNumber, commercialOpamp.partNumber],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
