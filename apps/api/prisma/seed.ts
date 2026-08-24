import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ApplicationStatus,
  PreferredContact,
  Priority,
  PrismaClient,
} from "@prisma/client";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../.env") });

const prisma = new PrismaClient();

const statuses: ApplicationStatus[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
];

const sources = ["LinkedIn", "Referral", "Company site", "Recruiter", "GitHub"];

const candidatesSeed = [
  {
    name: "Amina Okonkwo",
    email: "amina.okonkwo@example.com",
    phone: "+49 170 1112233",
    location: "Berlin, DE",
    linkedin_url: "https://linkedin.com/in/amina-okonkwo",
    notes: "Staff-level systems engineer; strong distributed systems background.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Jonas Bergström",
    email: "jonas.bergstrom@example.com",
    phone: "+46 70 4455667",
    location: "Stockholm, SE",
    linkedin_url: "https://linkedin.com/in/jonasbergstrom",
    notes: "Product-minded FE lead. Prefers async communication.",
    preferred_contact: PreferredContact.linkedin,
  },
  {
    name: "Sofia Alvarez",
    email: "sofia.alvarez@example.com",
    phone: "+34 612 889900",
    location: "Madrid, ES",
    linkedin_url: "https://linkedin.com/in/sofia-alvarez",
    notes: "Data platform specialist; previously at two Series B startups.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Noah Patel",
    email: "noah.patel@example.com",
    phone: "+1 415 555 0198",
    location: "San Francisco, US",
    linkedin_url: "https://linkedin.com/in/noahpatel",
    notes: "Full-stack generalist with TypeScript depth.",
    preferred_contact: PreferredContact.phone,
  },
  {
    name: "Leila Haddad",
    email: "leila.haddad@example.com",
    phone: "+971 50 123 4567",
    location: "Dubai, AE",
    linkedin_url: "https://linkedin.com/in/leilahaddad",
    notes: "Security-conscious backend engineer; open to remote EU roles.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Mateo Rossi",
    email: "mateo.rossi@example.com",
    phone: "+39 333 778899",
    location: "Milan, IT",
    linkedin_url: "https://linkedin.com/in/mateorossi",
    notes: "Mobile + web hybrid; React Native experience.",
    preferred_contact: PreferredContact.linkedin,
  },
  {
    name: "Yuki Tanaka",
    email: "yuki.tanaka@example.com",
    phone: "+81 90 1234 5678",
    location: "Tokyo, JP",
    linkedin_url: "https://linkedin.com/in/yukitanaka",
    notes: "Infrastructure / DevOps; Kubernetes and observability focus.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Clara Nguyen",
    email: "clara.nguyen@example.com",
    phone: "+61 412 345 678",
    location: "Sydney, AU",
    linkedin_url: "https://linkedin.com/in/claranguyen",
    notes: "Design-systems engineer; strong accessibility chops.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Omar Farouk",
    email: "omar.farouk@example.com",
    phone: "+20 100 555 7788",
    location: "Cairo, EG",
    linkedin_url: "https://linkedin.com/in/omarfarouk",
    notes: "Payments domain experience; PCI-aware.",
    preferred_contact: PreferredContact.phone,
  },
  {
    name: "Elena Popescu",
    email: "elena.popescu@example.com",
    phone: "+40 721 334455",
    location: "Bucharest, RO",
    linkedin_url: "https://linkedin.com/in/elenapopescu",
    notes: "QA automation transitioning into SDET / platform.",
    preferred_contact: PreferredContact.email,
  },
  {
    name: "Theo Müller",
    email: "theo.muller@example.com",
    phone: "+41 79 555 1212",
    location: "Zurich, CH",
    linkedin_url: "https://linkedin.com/in/theomuller",
    notes: "Machine learning engineer with production serving experience.",
    preferred_contact: PreferredContact.linkedin,
  },
  {
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, IN",
    linkedin_url: "https://linkedin.com/in/priyasharma",
    notes: "Staff PM-engineer hybrid; excellent written communication.",
    preferred_contact: PreferredContact.email,
  },
];

const companies = [
  "Northwind Labs",
  "Helix Cloud",
  "Brightline",
  "Orbit Pay",
  "Canvas AI",
  "Lumen Health",
];

const titles = [
  "Senior Software Engineer",
  "Staff Frontend Engineer",
  "Platform Engineer",
  "Backend Engineer",
  "Full-Stack Engineer",
  "SRE",
  "Data Engineer",
];

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function main() {
  await prisma.application.deleteMany();
  await prisma.candidate.deleteMany();

  let appCount = 0;

  for (const [index, candidate] of candidatesSeed.entries()) {
    const created = await prisma.candidate.create({ data: candidate });
    const appTotal = 2 + (index % 3); // 2–4 applications

    for (let i = 0; i < appTotal; i += 1) {
      const status = statuses[(index + i) % statuses.length]!;
      await prisma.application.create({
        data: {
          candidate_id: created.id,
          job_title: titles[(index + i) % titles.length]!,
          company: companies[(index + i) % companies.length]!,
          status,
          applied_at: daysAgo(3 + index * 2 + i * 5),
          salary_expectation: 80000 + ((index + i) % 8) * 10000,
          source: sources[(index + i) % sources.length]!,
          notes: `Seed application #${i + 1} for ${candidate.name}`,
          priority:
            i === 0 ? Priority.high : i === 1 ? Priority.medium : Priority.low,
          created_at: daysAgo(2 + index + i * 4),
        },
      });
      appCount += 1;
    }
  }

  console.log(
    `Seeded ${candidatesSeed.length} candidates and ${appCount} applications.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
