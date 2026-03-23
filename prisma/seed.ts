import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const prisma = new PrismaClient()

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Realistic CGPA distribution: 15% below 7, 30% in 7s, 40% in 8s, 15% above 9. */
function randomCGPA(): number {
  const r = Math.random()
  let cgpa: number
  if (r < 0.15)       cgpa = 5.8  + Math.random() * 1.1   // 5.80–6.90
  else if (r < 0.45)  cgpa = 7.0  + Math.random() * 0.95  // 7.00–7.95
  else if (r < 0.85)  cgpa = 8.0  + Math.random() * 0.95  // 8.00–8.95
  else                cgpa = 9.0  + Math.random() * 0.40   // 9.00–9.40
  return Math.round(cgpa * 100) / 100
}

function daysFromNow(days: number): Date {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d
}

function randMs(maxDays: number): number {
  return Math.floor(Math.random() * maxDays * 86_400_000)
}

// ─── Name Pool ────────────────────────────────────────────────────────────────

const FIRST_NAMES = [
  // South Indian male
  'Arun', 'Karthik', 'Suresh', 'Venkat', 'Deepak', 'Rajesh', 'Ganesh', 'Vijay',
  'Anand', 'Balaji', 'Dinesh', 'Harish', 'Jagan', 'Kamal', 'Mani', 'Naveen',
  'Prasanna', 'Rajan', 'Sathish', 'Udhay', 'Vasanth', 'Akash', 'Bharath',
  'Charan', 'Dhanush', 'Gokul', 'Hari', 'Irfan', 'Yuvan', 'Vignesh',
  'Lohit', 'Madhav', 'Navin', 'Pranav', 'Rohan', 'Shyam', 'Tamizh',
  // South Indian female
  'Lavanya', 'Meena', 'Nithya', 'Priya', 'Rohini', 'Saranya', 'Thenmozhi', 'Varsha',
  'Abhinaya', 'Bhavani', 'Chithra', 'Eswari', 'Farida', 'Geetha', 'Hema',
  'Indira', 'Janani', 'Kavitha', 'Latha', 'Nandita', 'Oviya', 'Yamini',
  'Swathi', 'Uma', 'Vani', 'Wahida', 'Aishwarya', 'Brinda', 'Deepika',
  'Esha', 'Gayatri', 'Harini',
  // North Indian male
  'Rahul', 'Rohit', 'Amit', 'Vikram', 'Sanjay', 'Manish', 'Nikhil', 'Prashant',
  'Ravi', 'Sunil', 'Ajay', 'Dev', 'Gaurav', 'Hemant', 'Ishaan', 'Jai',
  'Kunal', 'Lakshay', 'Mohit', 'Neeraj', 'Omkar', 'Parth', 'Sahil', 'Tarun',
  'Ujjwal', 'Varun', 'Yash', 'Aryan', 'Chirag', 'Dhruv', 'Farhan', 'Kiran',
  // North Indian female
  'Pooja', 'Sneha', 'Neha', 'Tanya', 'Riya', 'Ananya', 'Divya',
  'Isha', 'Shreya', 'Simran', 'Pallavi', 'Ankita', 'Prachi', 'Komal', 'Radha',
]

const LAST_NAMES = [
  // South Indian
  'Kumar', 'Raj', 'Krishnan', 'Murthy', 'Raju', 'Pillai', 'Nair', 'Menon',
  'Reddy', 'Rao', 'Chandra', 'Srinivas', 'Sundaram', 'Venkatesan', 'Subramaniam',
  'Ramasamy', 'Balakrishnan', 'Annamalai', 'Murugan', 'Selvam', 'Iyer', 'Naidu',
  'Kannan', 'Subramanian', 'Arumugam', 'Duraipandian', 'Govindasamy',
  // North Indian
  'Sharma', 'Singh', 'Gupta', 'Mehta', 'Patel', 'Verma', 'Agarwal', 'Joshi',
  'Chauhan', 'Yadav', 'Tiwari', 'Mishra', 'Dubey', 'Srivastava', 'Pandey',
  'Tripathi', 'Bose', 'Das', 'Ghosh', 'Chowdhury', 'Sen', 'Banerjee', 'Dey',
  'Kulkarni', 'Desai', 'Nair', 'Rao', 'Kapoor', 'Malhotra', 'Khanna',
]

// ─── Subject Pool (14 subjects for BCE / CSE students) ────────────────────────

const SUBJECTS_DATA = [
  { code: 'CSE3001', title: 'Operating Systems',            credits: 4 },
  { code: 'CSE3002', title: 'Database Management Systems',  credits: 4 },
  { code: 'CSE3003', title: 'Computer Networks',            credits: 4 },
  { code: 'CSE3004', title: 'Software Engineering',         credits: 3 },
  { code: 'CSE4001', title: 'Artificial Intelligence',      credits: 4 },
  { code: 'CSE4002', title: 'Machine Learning',             credits: 4 },
  { code: 'CSE4003', title: 'Cloud Computing',              credits: 3 },
  { code: 'CSE4004', title: 'Information Security',         credits: 3 },
  { code: 'CSE3005', title: 'Web Technologies',             credits: 3 },
  { code: 'CSE3006', title: 'Compiler Design',              credits: 4 },
  { code: 'MAT3001', title: 'Discrete Mathematics',         credits: 4 },
  { code: 'MAT3002', title: 'Probability and Statistics',   credits: 4 },
  { code: 'ECE3001', title: 'Digital Signal Processing',    credits: 3 },
  { code: 'HUM3001', title: 'Professional Ethics',          credits: 2 },
]

// ─── Timetable Constants ──────────────────────────────────────────────────────

const TIME_SLOTS = [
  { start: '08:00', end: '08:50' },
  { start: '09:00', end: '09:50' },
  { start: '10:00', end: '10:50' },
  { start: '11:00', end: '11:50' },
  { start: '12:00', end: '12:50' },
  { start: '14:00', end: '14:50' },
  { start: '15:00', end: '15:50' },
  { start: '16:00', end: '16:50' },
]

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const

const VENUES = [
  'SJT-101', 'SJT-102', 'SJT-201', 'SJT-301', 'SJT-401', 'SJT-415', 'SJT-416',
  'TT-101',  'TT-102',  'TT-103',  'TT-201',  'TT-202',  'TT-203',
  'GDN-101', 'GDN-201', 'GDN-301', 'MB-101',  'MB-201',
]

// All unique (day, slot) combinations — 40 total (5 days × 8 slots)
const ALL_DAY_SLOTS = DAYS.flatMap((day) =>
  TIME_SLOTS.map((slot) => ({ day, start: slot.start, end: slot.end }))
)

// ─── Circulars ────────────────────────────────────────────────────────────────

const CIRCULARS_DATA = [
  {
    title: 'CAT-2 Examination Schedule — February 2025',
    date_posted: new Date('2025-01-20'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of the Controller of Examinations
CIRCULAR No: VIT-CHN/COE/2025/001

Subject: Continuous Assessment Test-2 (CAT-2) Schedule — Winter Semester 2024-25

CAT-2 will be conducted from February 10–21, 2025 in the following time slots:
  Slot A: 08:00–09:00 AM | Slot B: 09:05–10:05 AM | Slot C: 10:10–11:10 AM
  Slot D: 11:15 AM–12:15 PM | Slot E: 02:00–03:00 PM | Slot F: 03:05–04:05 PM

Instructions:
1. Carry your VIT ID and hall ticket (available on VTOP 3 days before exam).
2. Be seated 10 minutes before commencement.
3. Mobile phones and electronic gadgets are strictly prohibited.
4. Students with attendance below 75% will not be permitted to appear.
5. Malpractice will result in strict disciplinary action.

Controller of Examinations — VIT Chennai`,
  },
  {
    title: 'Semester Fee Payment Deadline — Action Required',
    date_posted: new Date('2025-01-15'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of Finance and Accounts
CIRCULAR No: VIT-CHN/FINANCE/2025/007

Subject: Last Date for Semester Fee Payment — Winter Semester 2024-25

Last date for payment WITHOUT late fine: January 31, 2025

Fee Components:
  Examination Fee: Rs. 2,000/- | Activity Fee: Rs. 1,500/-
  Library Fee: Rs. 500/- | Sports Fee: Rs. 500/-

Late Payment:
  Feb 1–15: Rs. 1,000/- late fine
  After Feb 15: Rs. 2,500/- + VTOP access restricted + hall tickets blocked

Payment via VTOP portal (preferred), DD, or NEFT/RTGS.

Contact: finance.chennai@vit.ac.in | 044-3993-1000 Ext: 2301
Registrar — VIT Chennai`,
  },
  {
    title: 'Hostel Rules Update — Mandatory Compliance',
    date_posted: new Date('2025-01-10'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of Dean of Students Welfare
CIRCULAR No: VIT-CHN/HOSTEL/2025/012

Updated hostel rules effective immediately:

GATE TIMINGS: Weekdays 10 PM, Weekends 11 PM.
ROOM INSPECTIONS: Every Sunday 10 AM–12 PM.
COOKING: Strictly prohibited in hostel rooms. All cooking appliances (kettles, hot plates) must be removed by January 20, 2025.
VISITORS: Parents/guardians only in designated areas. Visiting hours: 9 AM–6 PM (weekdays), 8 AM–8 PM (weekends).

Disciplinary: 1st offense — written warning; 2nd — Rs. 2,000 fine + parent notice; 3rd — hostel expulsion.

Dean of Students Welfare — VIT Chennai`,
  },
  {
    title: 'FAT Registration Open — Winter Semester 2024-25',
    date_posted: new Date('2025-02-28'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of the Controller of Examinations
CIRCULAR No: VIT-CHN/COE/2025/018

Final Assessment Test (FAT) Registration is now open on VTOP.

Registration Window: March 1–7, 2025
FAT Examinations: March 28 – April 18, 2025
Study Holidays: March 22–27, 2025

Eligibility: Students must have attended a minimum of 75% of classes and cleared all dues.

Students failing to register within the window will not be issued hall tickets.
No manual registration will be entertained after March 7, 2025.

Controller of Examinations — VIT Chennai`,
  },
  {
    title: 'Campus Placement Drive — TCS, Infosys, Wipro — March 2025',
    date_posted: new Date('2025-02-20'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Training and Placement Office
CIRCULAR No: VIT-CHN/TPO/2025/023

On-campus recruitment drives are scheduled for the following companies:

  TCS (Tata Consultancy Services) — March 5, 2025
    Roles: Systems Engineer, Digital Analyst
    Eligibility: 60% aggregate, no active backlogs

  Infosys — March 12, 2025
    Roles: Systems Engineer, Power Programmer
    Eligibility: 65% aggregate, no active backlogs

  Wipro — March 19, 2025
    Roles: Project Engineer
    Eligibility: 60% aggregate, no active backlogs

Registration: Apply through VTOP → Placement Portal by March 1, 2025.
Pre-placement aptitude test date will be communicated separately.

Training and Placement Officer — VIT Chennai`,
  },
  {
    title: 'Technical Symposium GRAVITAS 2025 — Student Participation',
    date_posted: new Date('2025-02-05'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
GRAVITAS — Annual Technical Symposium
CIRCULAR No: VIT-CHN/GRAVITAS/2025/002

GRAVITAS 2025 will be held on March 6–8, 2025 at VIT Chennai Campus.

Events include: Hackathon (24-hour), Paper Presentations, Coding Contest,
Robotics Challenge, Project Expo, and guest lectures from industry leaders.

Student Participation:
  - Register at gravitas.vit.ac.in
  - OD attendance will be granted for registered participants
  - Prizes worth Rs. 5,00,000/- across all events

For organizing team participation, contact your department faculty coordinator.

Convener, GRAVITAS 2025 — VIT Chennai`,
  },
  {
    title: 'Anti-Ragging Policy — Zero Tolerance Notice',
    date_posted: new Date('2025-01-05'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of the Dean of Students Welfare
CIRCULAR No: VIT-CHN/DSW/2025/001

This circular reaffirms VIT Chennai's ZERO TOLERANCE policy on ragging as mandated by the Supreme Court of India and UGC Anti-Ragging Regulations 2009.

Definition: Any act of teasing, treating, handling with rudeness, indulging in rowdy or undisciplined activities, or subjecting freshers to any psychological or physical harm constitutes ragging.

Consequences: Expulsion from the institution, debarment from admission to any other institution for a specified period, withholding of scholarship or fellowship, and criminal prosecution.

Students can report ragging anonymously at:
  Anti-Ragging Helpline: 1800-180-5522 (toll-free)
  Email: antiragging.chennai@vit.ac.in

Dean of Students Welfare — VIT Chennai`,
  },
  {
    title: 'Internet and IT Acceptable Use Policy — Revised 2025',
    date_posted: new Date('2025-01-08'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Office of Information Technology Services
CIRCULAR No: VIT-CHN/IT/2025/003

Effective January 15, 2025, the following IT usage policy applies to all students:

PERMITTED:
  Academic browsing, digital library access, institutional email, VPN access for remote learning.

PROHIBITED:
  Torrenting, accessing adult content, using VPN to bypass institutional filters, sharing Wi-Fi credentials, mining cryptocurrency, using campus network for commercial purposes.

MONITORING: Network activity is logged and monitored. Violations will result in immediate internet access suspension and disciplinary action.

CYBERSECURITY: Students must use strong passwords for VTOP and not share login credentials. Phishing attempts should be reported to helpdesk@vit.ac.in.

Director, Information Technology Services — VIT Chennai`,
  },
  {
    title: 'Internship Registration — Summer 2025 Guidelines',
    date_posted: new Date('2025-02-12'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Training and Placement Office
CIRCULAR No: VIT-CHN/TPO/2025/015

Summer Internship 2025 Guidelines for B.Tech. 3rd Year students:

Duration: May 19 – July 18, 2025 (minimum 8 weeks)
Credits: 2 credits on completion with company certificate and faculty report.

Process:
  1. Source internship independently or through VTOP placement portal.
  2. Register internship details on VTOP → Internship Module by April 30, 2025.
  3. Get approval from your department's Internship Coordinator.
  4. Submit weekly log entries on VTOP during the internship.
  5. Upload completion certificate and project report by August 1, 2025.

Stipends: Minimum Rs. 5,000/- per month recommended. Students undertaking unpaid internships must obtain Head of Department approval.

Training and Placement Officer — VIT Chennai`,
  },
  {
    title: 'Sports Day 2025 — Inter-Department Athletics Meet',
    date_posted: new Date('2025-01-25'),
    content: `VELLORE INSTITUTE OF TECHNOLOGY — CHENNAI CAMPUS
Department of Physical Education
CIRCULAR No: VIT-CHN/PE/2025/004

Annual Sports Day 2025 will be held on February 8, 2025 at VIT Chennai Athletic Ground.

Events: 100m, 200m, 400m sprint; 1500m run; long jump; shot put; discus throw; relay (4×100m and 4×400m).

Registration: Department sports representatives must submit team rosters to the Physical Education Department by January 31, 2025.

OD will be granted to students participating in the events. Certificates will be issued to all participants.

Director, Physical Education — VIT Chennai`,
  },
]

// ─── Main Seed ────────────────────────────────────────────────────────────────

async function main() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  VIT Chennai Portal — Database Seeder')
  console.log('  200 BCE students (22BCE1001–22BCE1200) + 3 demo accounts')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

  // ── 1. Clean ────────────────────────────────────────────────────────────────
  console.log('\n[1/6] Cleaning existing data...')
  await prisma.exam.deleteMany()
  await prisma.timetable.deleteMany()
  await prisma.enrollment.deleteMany()
  await prisma.student.deleteMany()
  await prisma.subject.deleteMany()
  await prisma.circular.deleteMany()
  console.log('      ✓ All tables cleared')

  // ── 2. Subjects ─────────────────────────────────────────────────────────────
  console.log('\n[2/6] Creating subjects...')
  // Create individually to get back IDs
  const subjects = await Promise.all(
    SUBJECTS_DATA.map((s) => prisma.subject.create({ data: s }))
  )
  console.log(`      ✓ ${subjects.length} subjects created`)

  // ── 3. Hash passwords ───────────────────────────────────────────────────────
  console.log('\n[3/6] Hashing passwords...')
  const [bcePwHash, demoPwHash] = await Promise.all([
    bcrypt.hash('vit@123', 10),
    bcrypt.hash('password123', 10),
  ])
  console.log('      ✓ vit@123 → bcrypt hash (rounds=10)')
  console.log('      ✓ password123 → bcrypt hash (rounds=10)')

  // ── 4. Build 200 student records ────────────────────────────────────────────
  console.log('\n[4/6] Building 200 student records (22BCE1001–22BCE1200)...')

  const usedNames = new Set<string>()

  const studentRecords = Array.from({ length: 200 }, (_, i) => {
    const regNo = `22BCE${String(1001 + i).padStart(4, '0')}`

    let name: string
    let attempts = 0
    do {
      const first = pick(FIRST_NAMES)
      const last = pick(LAST_NAMES)
      name = `${first} ${last}`
      attempts++
      // After 50 attempts add a middle initial to guarantee uniqueness
      if (attempts > 50) name = `${first} ${String.fromCharCode(65 + (i % 26))} ${last}`
    } while (usedNames.has(name))
    usedNames.add(name)

    const cgpa = randomCGPA()
    // Credits loosely correlated with CGPA; 5th/6th semester range: 80–140
    const baseCredits = 80
    const cgpaBonus = Math.floor((cgpa - 5.8) * 9)
    const earned_credits = Math.min(140, baseCredits + cgpaBonus + Math.floor(Math.random() * 16))

    return {
      id: crypto.randomUUID(),
      reg_no: regNo,
      password: bcePwHash,
      name,
      cgpa,
      total_credits_req: 160,
      earned_credits,
    }
  })

  await prisma.student.createMany({ data: studentRecords })
  console.log(`      ✓ ${studentRecords.length} students created`)

  // ── 5. Enrollments, timetables, exams ───────────────────────────────────────
  console.log('\n[5/6] Generating enrollments, timetables, and exams...')

  const allEnrollments: { student_id: string; subject_id: string }[] = []
  const allTimetable: {
    student_id: string; subject_id: string
    day: string; start_time: string; end_time: string; venue: string
  }[] = []
  const allExams: {
    student_id: string; subject_id: string; exam_type: string; exam_date: Date
  }[] = []

  // Exam base dates (relative to today)
  const cat1Base = daysFromNow(-45)   // ~6 weeks ago
  const cat2Base = daysFromNow(14)    // ~2 weeks from now
  const fatBase  = daysFromNow(48)    // ~7 weeks from now

  for (let i = 0; i < studentRecords.length; i++) {
    const student = studentRecords[i]

    // Each student gets 5 or 6 subjects (alternating for natural variation)
    const numSubjects = 5 + (i % 2)
    const assigned = shuffle([...subjects]).slice(0, numSubjects)

    // Enrollments
    for (const subj of assigned) {
      allEnrollments.push({ student_id: student.id, subject_id: subj.id })
    }

    // Timetable: 2 slots per subject per week, no conflicts (unique slots per student)
    const shuffledSlots = shuffle([...ALL_DAY_SLOTS])
    let slotIdx = 0

    for (const subj of assigned) {
      for (let t = 0; t < 2; t++) {
        if (slotIdx >= shuffledSlots.length) break
        const slot = shuffledSlots[slotIdx++]
        allTimetable.push({
          student_id: student.id,
          subject_id: subj.id,
          day:        slot.day,
          start_time: slot.start,
          end_time:   slot.end,
          venue:      pick(VENUES),
        })
      }
    }

    // Exams: CAT1 (past), CAT2 (upcoming), FAT (future) for every enrolled subject
    for (const subj of assigned) {
      allExams.push(
        {
          student_id: student.id, subject_id: subj.id, exam_type: 'CAT1',
          exam_date: new Date(cat1Base.getTime() + randMs(12)),
        },
        {
          student_id: student.id, subject_id: subj.id, exam_type: 'CAT2',
          exam_date: new Date(cat2Base.getTime() + randMs(10)),
        },
        {
          student_id: student.id, subject_id: subj.id, exam_type: 'FAT',
          exam_date: new Date(fatBase.getTime() + randMs(18)),
        }
      )
    }

    if ((i + 1) % 50 === 0) {
      process.stdout.write(`\r      Progress: ${i + 1}/200 students processed...`)
    }
  }
  process.stdout.write('\r      Progress: 200/200 students processed.   \n')

  // Batch insert in chunks of 500 to stay within DB connection limits
  const CHUNK = 500

  for (let i = 0; i < allEnrollments.length; i += CHUNK) {
    await prisma.enrollment.createMany({ data: allEnrollments.slice(i, i + CHUNK) })
  }
  console.log(`      ✓ ${allEnrollments.length} enrollments`)

  for (let i = 0; i < allTimetable.length; i += CHUNK) {
    await prisma.timetable.createMany({ data: allTimetable.slice(i, i + CHUNK) })
  }
  console.log(`      ✓ ${allTimetable.length} timetable entries`)

  for (let i = 0; i < allExams.length; i += CHUNK) {
    await prisma.exam.createMany({ data: allExams.slice(i, i + CHUNK) })
  }
  console.log(`      ✓ ${allExams.length} exam records`)

  // ── 5b. Demo accounts (original credentials preserved) ──────────────────────
  console.log('\n      Adding 3 demo accounts (password: password123)...')

  const demoStudents = [
    { id: crypto.randomUUID(), reg_no: '22BRS1155', name: 'Arjun Kumar',  cgpa: 8.7, earned_credits: 96  },
    { id: crypto.randomUUID(), reg_no: '22BCE1234', name: 'Priya Sharma', cgpa: 9.2, earned_credits: 112 },
    { id: crypto.randomUUID(), reg_no: '22BCS5678', name: 'Rahul Mehta',  cgpa: 7.8, earned_credits: 80  },
  ]

  for (const demo of demoStudents) {
    await prisma.student.create({
      data: { ...demo, password: demoPwHash, total_credits_req: 160 },
    })

    // Give each demo student a full set of data using the first 5 subjects
    const demoSubjects = subjects.slice(0, 5)

    await prisma.enrollment.createMany({
      data: demoSubjects.map((s) => ({ student_id: demo.id, subject_id: s.id })),
    })

    const demoSlots = shuffle([...ALL_DAY_SLOTS])
    let si = 0
    const ttData = []
    for (const subj of demoSubjects) {
      for (let t = 0; t < 2; t++) {
        if (si >= demoSlots.length) break
        const slot = demoSlots[si++]
        ttData.push({
          student_id: demo.id, subject_id: subj.id,
          day: slot.day, start_time: slot.start, end_time: slot.end, venue: pick(VENUES),
        })
      }
    }
    await prisma.timetable.createMany({ data: ttData })

    const examData = []
    for (const subj of demoSubjects) {
      examData.push(
        { student_id: demo.id, subject_id: subj.id, exam_type: 'CAT1', exam_date: new Date(cat1Base.getTime() + randMs(8)) },
        { student_id: demo.id, subject_id: subj.id, exam_type: 'CAT2', exam_date: new Date(cat2Base.getTime() + randMs(8)) },
        { student_id: demo.id, subject_id: subj.id, exam_type: 'FAT',  exam_date: new Date(fatBase.getTime() + randMs(14)) },
      )
    }
    await prisma.exam.createMany({ data: examData })
  }
  console.log('      ✓ Demo accounts: 22BRS1155, 22BCE1234, 22BCS5678 (password: password123)')

  // ── 6. Circulars ─────────────────────────────────────────────────────────────
  console.log('\n[6/6] Creating circulars...')
  await prisma.circular.createMany({ data: CIRCULARS_DATA })
  console.log(`      ✓ ${CIRCULARS_DATA.length} circulars created`)

  // ── Summary ──────────────────────────────────────────────────────────────────
  const [students, enrollments, timetable, exams, circulars] = await Promise.all([
    prisma.student.count(),
    prisma.enrollment.count(),
    prisma.timetable.count(),
    prisma.exam.count(),
    prisma.circular.count(),
  ])

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  ✓ Seeding complete!')
  console.log(`  Students:    ${students}  (200 BCE + 3 demo)`)
  console.log(`  Subjects:    ${subjects.length}`)
  console.log(`  Enrollments: ${enrollments}`)
  console.log(`  Timetable:   ${timetable}`)
  console.log(`  Exams:       ${exams}`)
  console.log(`  Circulars:   ${circulars}`)
  console.log('\n  Login credentials:')
  console.log('  22BCE1001–22BCE1200  →  password: vit@123')
  console.log('  22BRS1155 / 22BCE1234 / 22BCS5678  →  password: password123')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch((e) => {
    console.error('\n[Seeder] Fatal error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
