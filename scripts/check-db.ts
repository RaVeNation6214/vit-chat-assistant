import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const students = await prisma.student.findMany({
    select: {
      reg_no: true,
      name: true,
    }
  })

  if (students.length === 0) {
    console.log('No students found in the database. Seeding might have failed.')
  } else {
    console.log('Found students:')
    students.forEach(s => console.log(`- ${s.reg_no} (${s.name})`))
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
