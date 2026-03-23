/**
 * VITBot RAG Pipeline — Knowledge Base Seeder
 *
 * Offline script that populates the Supabase vector store with VIT Chennai
 * university documents: circulars, academic regulations, FAQs, academic
 * calendar, hostel rules, library policy, and CBCS credit structure.
 *
 * Run this script whenever source documents are updated or the vector store
 * is reset. It is fully idempotent — re-runs upsert without duplicating chunks.
 *
 * Usage:
 *   npm install --no-save @xenova/transformers   # one-time, offline model download
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' lib/rag/seed-knowledge.ts
 *
 * Expected output:
 *   [Step 1/3] Chunking 8 documents → 31 chunks (avg 3.9/doc)
 *   [Step 2/3] Embedding progress: 31/31 (100%)
 *   [Step 3/3] Upserting 31 chunks into 'rag_documents'...
 *   ✓ Knowledge base seeding complete. Total vectors in store: 31
 */

import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { chunkDocuments, type RawDocument } from './chunker'
import { embedBatch } from './embeddings'
import { upsertDocuments, getDocumentCount, getCategoryStats } from './vector-store'

// ──────────────────────────────────────────────────────────────────────────────
// VIT Chennai Knowledge Base — Source Documents
// ──────────────────────────────────────────────────────────────────────────────

const KNOWLEDGE_BASE: RawDocument[] = [
  // ── Academic Regulations ───────────────────────────────────────────────────
  {
    source: 'VIT-CHN/COE/REGULATIONS/2024/CH4',
    title: 'Academic Regulations 2024 — Attendance Policy',
    category: 'regulation',
    date: '2024-07-01',
    content: `CHAPTER 4 — ATTENDANCE REGULATIONS

4.1 Minimum Attendance Requirement
Students must maintain a minimum of 75% attendance in each course (theory and practical separately) to be eligible for the Final Assessment Test (FAT). Students with attendance between 65% and 74% may apply for condonation on valid grounds.

4.2 Condonation of Attendance
Applications for condonation must be submitted through VTOP within 5 working days of the last instructional day. The Dean of the School may condone attendance deficiency up to a maximum of 10%.

4.3 Detention
Students with attendance below 65% in any course will be detained and must re-register in a subsequent semester. Detained students are ineligible to appear for the FAT of that course.

4.4 On-Duty (OD) Attendance
Students representing VIT in approved inter-university events, NSS, NCC, or industry visits may receive OD credit. OD requests must be initiated by the faculty coordinator and approved by the Dean at least 3 working days in advance.

4.5 Medical Leave
Students hospitalised for more than 3 consecutive days may apply for medical leave with a certificate from a registered physician submitted within 7 working days of returning to class.`,
  },
  {
    source: 'VIT-CHN/COE/REGULATIONS/2024/CH6',
    title: 'Academic Regulations 2024 — Grading System',
    category: 'regulation',
    date: '2024-07-01',
    content: `CHAPTER 6 — GRADING AND GRADE POINT AVERAGE

6.1 Grading Scale (10-point system)

Grade | Marks Range | Grade Points
  O   |   90–100    |     10
  A+  |   80–89     |      9
  A   |   70–79     |      8
  B+  |   60–69     |      7
  B   |   50–59     |      6
  C   |   45–49     |      5
  F   |  Below 45   |      0 (Fail)
  W   |  Withdrawal |      0
  I   |  Incomplete |      0

6.2 CGPA Calculation
CGPA = Σ(Grade Points × Credits) / Σ(Credits) across all registered courses.

6.3 Grade Improvement
Students who obtain C or below may re-register to improve the grade. The higher of the two grades will appear on the final transcript.

6.4 Grade Appeal
Students may apply for grade re-evaluation within 10 days of result publication by submitting a request through VTOP. Fee: Rs. 500/- per course.`,
  },

  // ── Academic Calendar ──────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/ACADEMIC-CALENDAR/2024-25',
    title: 'Academic Calendar — Winter Semester 2024-25',
    category: 'academic_calendar',
    date: '2024-11-01',
    content: `ACADEMIC CALENDAR — WINTER SEMESTER 2024-25

Semester Commencement: November 4, 2024
Last Day of Instruction: March 21, 2025

Continuous Assessment Tests:
  CAT-1: December 2–13, 2024
  CAT-2: February 10–21, 2025

Final Assessment Test (FAT):
  FAT Registration: March 1–7, 2025 (VTOP)
  FAT Examinations: March 28 – April 18, 2025
  Study Holidays: March 22–27, 2025

Result Publication:
  CAT-1 Results: December 23, 2024
  CAT-2 Results: March 5, 2025
  FAT Results: May 2, 2025

Semester Break: April 19 – May 18, 2025

Public Holidays (No Classes):
  November 1 — Tamil Nadu Formation Day
  November 15 — Diwali
  January 14 — Pongal / Makar Sankranti
  January 26 — Republic Day
  February 26 — Maha Shivaratri
  March 14 — Holi`,
  },

  // ── Examination FAQs ───────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/EXAM/FAQ/2024',
    title: 'Examination FAQs — Student Reference',
    category: 'faq',
    date: '2024-11-01',
    content: `FREQUENTLY ASKED QUESTIONS — EXAMINATIONS

Q: What is the structure of CAT-1 and CAT-2?
A: Each CAT is worth 50 marks (25% of final grade). Duration: 1 hour. Format varies by course — typically MCQs and short-answer questions.

Q: How is the FAT structured?
A: FAT is worth 100 marks and counts as 50% of the final grade. Duration: 3 hours. Full semester syllabus is covered.

Q: What documents must I bring to the exam hall?
A: Your VIT ID card and the hall ticket (printed or digital via VTOP). Entry will be refused without valid photo ID.

Q: What happens if I miss a CAT due to illness?
A: Submit a medical certificate to the course faculty within 3 working days. A makeup test may be conducted at the faculty's discretion. There is no official makeup provision for FAT.

Q: Are calculators allowed?
A: Scientific calculators are permitted only if explicitly noted on the hall ticket. Programmable calculators and mobile phones are strictly prohibited.

Q: What is the malpractice policy?
A: Malpractice results in an F grade and may lead to suspension. First offense: written warning + F grade. Second offense: suspension for one semester.

Q: When are hall tickets available?
A: Hall tickets are published on VTOP (vtop.vit.ac.in) 3–5 days before the exam. Download and save a digital copy.

Q: How do I report a timetable clash?
A: Report clashes to the Controller of Examinations office at least 7 days before the exam with your hall ticket and ID.`,
  },

  // ── Hostel Regulations ─────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/HOSTEL/REGULATIONS/2024',
    title: 'Hostel Rules and Regulations 2024',
    category: 'regulation',
    date: '2024-07-15',
    content: `HOSTEL REGULATIONS — VIT CHENNAI

GATE TIMINGS
  Weekdays (Mon–Fri): 10:00 PM
  Weekends (Sat–Sun): 11:00 PM
  Late-night passes: max 2 per month, issued by Warden

MESS TIMINGS
  Breakfast: 7:00 AM – 9:00 AM
  Lunch: 12:00 PM – 2:00 PM
  Snacks: 4:30 PM – 5:30 PM
  Dinner: 7:30 PM – 9:30 PM

Mess rebate: Apply on VTOP for absences of 5+ consecutive days.

VISITOR POLICY
  Weekdays: 9:00 AM – 6:00 PM
  Weekends: 8:00 AM – 8:00 PM
  All visitors register at the security desk. Opposite-gender visitors not permitted in hostel rooms.

LEAVE POLICY
  Day outings: Apply on VTOP by 8:00 PM the previous evening.
  Weekend leave: Apply by Wednesday 5:00 PM.
  Long leave (5+ days): Written approval from Dean of Students Welfare.

PROHIBITED ITEMS
  Alcohol, tobacco, cooking appliances, programmable devices in exam periods, pets.

DISCIPLINARY ACTIONS
  1st offense: Written warning
  2nd offense: Rs. 2,000 fine + parent notification
  3rd offense: Hostel expulsion`,
  },

  // ── Library Rules ──────────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/LIBRARY/RULES/2024',
    title: 'Central Library — Borrowing Policy and Rules',
    category: 'regulation',
    date: '2024-08-01',
    content: `CENTRAL LIBRARY RULES — VIT CHENNAI

BORROWING LIMITS
  UG Students: 4 books, 14-day loan period
  PG Students: 6 books, 21-day loan period
  Research Scholars: 10 books, 30-day loan period

FINES
  Overdue: Rs. 2/- per book per day (max Rs. 200/- per book)
  Outstanding fines > Rs. 500/-: Borrowing privileges suspended

DIGITAL RESOURCES
  IEEE Xplore, Springer, Elsevier ScienceDirect, and NPTEL accessible through the library portal using VIT email and VTOP credentials. Off-campus access requires VPN.

LIBRARY HOURS
  Monday–Friday: 8:00 AM – 10:00 PM
  Saturday: 9:00 AM – 6:00 PM
  Sunday and Public Holidays: Closed

CONDUCT RULES
  1. Silence must be maintained in reading halls.
  2. Mobile phones must be on silent mode.
  3. Food and beverages are not permitted inside.
  4. Bags must be deposited at the bag counter on entry.
  5. Any damage to books will be charged at replacement cost.`,
  },

  // ── CBCS Structure ─────────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/ACADEMICS/CBCS/2024',
    title: 'CBCS Credit Structure and Programme Regulations',
    category: 'regulation',
    date: '2024-07-01',
    content: `CHOICE BASED CREDIT SYSTEM (CBCS) — VIT CHENNAI

TOTAL CREDIT REQUIREMENT
  B.Tech.: 160 credits over 8 semesters

CREDIT CATEGORIES
  Programme Core (PC): ~90 credits — mandatory dept. courses
  Programme Elective (PE): ~24 credits — specialisation electives
  University Core (UC): ~20 credits — English, Maths, Science
  University Elective (UE): ~12 credits — open electives, any dept.
  Skill Enhancement (SEC): ~14 credits — internships, labs, projects

REGISTRATION LIMITS
  Maximum: 27 credits/semester
  Minimum: 15 credits/semester
  Late registration fee: Rs. 1,000/-

MINOR DEGREE
  Available to students with CGPA ≥ 7.5. Requires 20 additional credits in another engineering discipline. Must be declared by Semester 5.

HONOURS DEGREE
  Available to students with CGPA ≥ 8.5. Requires 20 additional credits in advanced electives and a research project within the same programme.

SUMMER TERM
  Failed courses may be re-registered during the 6-week summer term (May–June). Limited seats — priority given to final-year students.`,
  },

  // ── Fee Structure ──────────────────────────────────────────────────────────
  {
    source: 'VIT-CHN/FINANCE/FEE-STRUCTURE/2024-25',
    title: 'Semester Fee Structure and Payment Policy 2024-25',
    category: 'circular',
    date: '2024-10-15',
    content: `FEE STRUCTURE — WINTER SEMESTER 2024-25

MANDATORY FEES (ALL STUDENTS)
  Examination Fee: Rs. 2,000/-
  Activity Fee: Rs. 1,500/-
  Library Fee: Rs. 500/-
  Sports Fee: Rs. 500/-

PAYMENT METHODS
  1. Online via VTOP portal (preferred)
  2. Demand Draft payable to "VIT Chennai" at Chennai
  3. NEFT/RTGS to university bank account

LATE PAYMENT POLICY
  After deadline: Rs. 1,000/- late fine
  After 15 days: Rs. 2,500/- + VTOP access restricted + hall tickets blocked

SCHOLARSHIP STUDENTS
  Ensure scholarship disbursal is credited before making manual payments.
  Contact the Scholarship Cell for assistance: scholarship.chennai@vit.ac.in

CONTACT
  Office of Finance and Accounts
  Administrative Block, Ground Floor
  Email: finance.chennai@vit.ac.in
  Phone: 044-3993-1000 Ext: 2301`,
  },
]

// ──────────────────────────────────────────────────────────────────────────────
// Main Seeder
// ──────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  VITBot Knowledge Base Seeder')
  console.log(`  ${KNOWLEDGE_BASE.length} source documents | target: Supabase pgvector`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

  // ── Step 1: Chunk ────────────────────────────────────────────────────────
  console.log(`\n[Step 1/3] Chunking ${KNOWLEDGE_BASE.length} documents...`)
  const chunks = chunkDocuments(KNOWLEDGE_BASE)

  // ── Step 2: Embed ────────────────────────────────────────────────────────
  console.log(`\n[Step 2/3] Generating embeddings for ${chunks.length} chunks...`)
  const texts = chunks.map((c) => c.content)
  const embeddings = await embedBatch(texts)

  const chunksWithEmbeddings = chunks.map((chunk, i) => ({
    ...chunk,
    embedding: embeddings[i],
  }))

  // ── Step 3: Upsert ───────────────────────────────────────────────────────
  console.log(`\n[Step 3/3] Upserting chunks into Supabase vector store...`)
  const BATCH_SIZE = 50

  for (let i = 0; i < chunksWithEmbeddings.length; i += BATCH_SIZE) {
    const batch = chunksWithEmbeddings.slice(i, i + BATCH_SIZE)
    await upsertDocuments(batch)
    const done = Math.min(i + BATCH_SIZE, chunksWithEmbeddings.length)
    console.log(`      Batch ${done}/${chunksWithEmbeddings.length} upserted`)
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  const totalInStore = await getDocumentCount()
  const stats = await getCategoryStats()

  console.log('\n✓ Knowledge base seeding complete.')
  console.log(`  Total vectors in store: ${totalInStore}`)
  console.log('  Category breakdown:')
  for (const [category, count] of Object.entries(stats)) {
    console.log(`    ${category.padEnd(20)} ${count} chunks`)
  }
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main().catch((err) => {
  console.error('[RAG/Seeder] Fatal error:', err)
  process.exit(1)
})
