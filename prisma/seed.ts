import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
async function main() {
  const accounts = [
    ["admin@hireflow.demo", "Admin User", "admin123", "ADMIN"],
    ["recruiter@hireflow.demo", "Riya Recruiter", "recruiter123", "RECRUITER"],
    ["viewer@hireflow.demo", "Vikram Viewer", "viewer123", "VIEWER"],
  ] as const;
  for (const [email, name, password, role] of accounts)
    await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name,
        passwordHash: await bcrypt.hash(password, 12),
        role,
      },
    });
  if ((await db.job.count()) === 0) {
    const jobs = await Promise.all(
      [
        [
          "Senior Frontend Engineer",
          "Engineering",
          "Bengaluru · Hybrid",
          "React, TypeScript, design systems",
        ],
        [
          "Product Data Analyst",
          "Data",
          "Remote · India",
          "SQL, Python, Tableau",
        ],
        [
          "Talent Partner",
          "People",
          "Mumbai · Hybrid",
          "Recruiting, sourcing, communication",
        ],
        [
          "Backend Engineer",
          "Engineering",
          "Pune · Hybrid",
          "Node.js, PostgreSQL, APIs",
        ],
      ].map(([title, department, location, requiredSkills]) =>
        db.job.create({
          data: {
            title,
            department,
            location,
            requiredSkills,
            employmentType: "Full-time",
            description: `Help the ${department} team deliver thoughtful, reliable work.`,
          },
        }),
      ),
    );
    const people = [
      [
        "Ananya Sharma",
        "ananya.sharma@example.test",
        "Frontend Engineer",
        "React, TypeScript, Node.js",
        3,
        10,
        "SCREENING",
      ],
      [
        "Kabir Mehta",
        "kabir.mehta@example.test",
        "Full Stack Developer",
        "React, Node.js, PostgreSQL",
        5,
        0,
        "INTERVIEW",
      ],
      [
        "Ishita Rao",
        "ishita.rao@example.test",
        "UI Engineer",
        "React, CSS, accessibility",
        4,
        30,
        "SHORTLISTED",
      ],
      [
        "Arjun Nair",
        "arjun.nair@example.test",
        "Data Analyst",
        "SQL, Python, Tableau",
        2,
        15,
        "APPLIED",
      ],
      [
        "Meera Iyer",
        "meera.iyer@example.test",
        "People Operations",
        "Recruiting, sourcing",
        6,
        60,
        "INTERVIEW",
      ],
      [
        "Dev Malhotra",
        "dev.malhotra@example.test",
        "Software Engineer",
        "Node.js, TypeScript, AWS",
        7,
        45,
        "OFFER",
      ],
      [
        "Sana Khan",
        "sana.khan@example.test",
        "Frontend Developer",
        "React, JavaScript, testing",
        3,
        7,
        "APPLIED",
      ],
      [
        "Neil Fernandes",
        "neil.fernandes@example.test",
        "Product Analyst",
        "SQL, Python, analytics",
        4,
        90,
        "SCREENING",
      ],
      [
        "Tara Bose",
        "tara.bose@example.test",
        "Recruiter",
        "Sourcing, interviewing",
        5,
        0,
        "SHORTLISTED",
      ],
      [
        "Rohan Das",
        "rohan.das@example.test",
        "Backend Developer",
        "Node.js, APIs, Redis",
        2,
        20,
        "REJECTED",
      ],
      [
        "Aditi Kulkarni",
        "aditi.kulkarni@example.test",
        "Frontend Engineer",
        "React, TypeScript, GraphQL",
        5,
        14,
        "INTERVIEW",
      ],
      [
        "Yusuf Ali",
        "yusuf.ali@example.test",
        "Data Scientist",
        "Python, SQL, scikit-learn",
        4,
        30,
        "APPLIED",
      ],
      [
        "Nisha Verma",
        "nisha.verma@example.test",
        "Talent Sourcer",
        "Recruiting, LinkedIn, research",
        3,
        10,
        "SCREENING",
      ],
      [
        "Karan Bhat",
        "karan.bhat@example.test",
        "Full Stack Engineer",
        "React, Node.js, SQL",
        6,
        60,
        "HIRED",
      ],
      [
        "Pooja Menon",
        "pooja.menon@example.test",
        "Frontend Engineer",
        "React, CSS, TypeScript",
        2,
        0,
        "APPLIED",
      ],
      [
        "Rahul Sethi",
        "rahul.sethi@example.test",
        "API Engineer",
        "Node.js, REST, PostgreSQL",
        8,
        30,
        "INTERVIEW",
      ],
      [
        "Zoya Mirza",
        "zoya.mirza@example.test",
        "Product Analyst",
        "SQL, Tableau, experimentation",
        3,
        20,
        "SHORTLISTED",
      ],
      [
        "Aditya Pillai",
        "aditya.pillai@example.test",
        "Talent Partner",
        "Recruiting, communication",
        7,
        45,
        "APPLIED",
      ],
    ] as const;
    for (let i = 0; i < people.length; i++) {
      const [
        fullName,
        email,
        currentRole,
        skills,
        experienceYears,
        noticePeriodDays,
        hiringStage,
      ] = people[i];
      await db.candidate.create({
        data: {
          fullName,
          email,
          currentRole,
          skills,
          experienceYears,
          noticePeriodDays,
          hiringStage,
          location: "India",
          jobId: jobs[i % jobs.length]!.id,
          source: "Demo import",
          notes: "Fictional demo profile.",
        },
      });
    }
    const doc = await db.uploadedDocument.create({
      data: {
        filename: "Recruitment-Policy-Sample.txt",
        mimeType: "text/plain",
      },
    });
    await db.documentChunk.create({
      data: {
        documentId: doc.id,
        section: "Recruitment policy · section 1",
        chunkIndex: 0,
        text: "Recruitment policy (fictional sample): Recruiters may move candidates between Applied, Screening, Shortlisted, Interview, and Offer. Only an Admin may mark a candidate Hired or Rejected. Stage changes should include a brief reason in the candidate activity record. Interview scheduling should be coordinated with the candidate and hiring manager, with reasonable notice.",
      },
    });
  }
}
main().finally(() => db.$disconnect());
