import prisma from '../src/config/database.js';
import bcrypt from 'bcryptjs';

async function main() {
  const hashedPassword = await bcrypt.hash('SuperAdmin@123', 10);
  
  const superAdmin = await prisma.superAdmin.upsert({
    where: { email: 'superadmin@example.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'superadmin@vms.com',
      password: hashedPassword,
      isActive: true,
    },
  });

  console.log('Super Admin created:', superAdmin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
