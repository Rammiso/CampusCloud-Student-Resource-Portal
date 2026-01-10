/**
 * Admin User Seeding Script
 * 
 * This script creates the initial admin user for the MGSA Cloud Backend
 * The admin credentials are taken from environment variables
 * 
 * Usage:
 *   npm run seed:admin
 *   node src/scripts/seedAdmin.js
 */

import dotenv from 'dotenv';
import { createUser, getUserByEmail } from '../services/userService.js';
import { logAuthEvent, LOG_TYPES } from '../services/accessLogService.js';

// Load environment variables
dotenv.config();

const seedAdminUser = async () => {
  try {
    console.log('👤 MGSA Cloud Backend - Admin User Setup');
    console.log('========================================');
    console.log();

    // Get admin credentials from environment
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@mgsa.edu';
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
    const adminStudentId = process.env.ADMIN_STUDENT_ID || 'MGSA/2024/001';

    console.log('📧 Admin Email:', adminEmail);
    console.log('🆔 Admin Student ID:', adminStudentId);
    console.log();

    // Check if admin user already exists
    console.log('🔍 Checking if admin user already exists...');
    const existingAdmin = await getUserByEmail(adminEmail);
    
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists:');
      console.log(`   User ID: ${existingAdmin.userId}`);
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Role: ${existingAdmin.role}`);
      console.log(`   Created: ${existingAdmin.createdAt}`);
      console.log();
      console.log('✅ Admin user is ready to use');
      return;
    }

    // Create admin user
    console.log('🏗️  Creating admin user...');
    const adminData = {
      email: adminEmail,
      password: adminPassword,
      studentId: adminStudentId,
      firstName: 'MGSA',
      lastName: 'Administrator',
      middleName: 'System',
      role: 'admin',
      phone: '+251911000000',
      gender: 'Other',
      zone: 'East Hararghe',
      woreda: 'Haramaya',
      year: 'Graduate',
      college: 'Computing and Informatics',
      department: 'Computer Science',
      profilePicUrl: ''
    };

    const newAdmin = await createUser(adminData);
    
    // Log admin creation
    await logAuthEvent(newAdmin.userId, LOG_TYPES.USER_REGISTER, {
      email: newAdmin.email,
      role: newAdmin.role,
      createdBy: 'system',
      source: 'seed_script'
    });

    console.log('✅ Admin user created successfully:');
    console.log(`   User ID: ${newAdmin.userId}`);
    console.log(`   Email: ${newAdmin.email}`);
    console.log(`   Role: ${newAdmin.role}`);
    console.log(`   Student ID: ${newAdmin.studentId}`);
    console.log(`   Created: ${newAdmin.createdAt}`);
    console.log();

    console.log('🔐 Admin Login Credentials:');
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: ${adminPassword}`);
    console.log();

    console.log('⚠️  SECURITY NOTICE:');
    console.log('   Please change the admin password after first login!');
    console.log('   Use the /api/auth/change-password endpoint');
    console.log();

    console.log('🎉 Admin user setup completed successfully!');
    console.log();
    console.log('📝 Next steps:');
    console.log('   1. Start the backend: npm start');
    console.log('   2. Login with admin credentials');
    console.log('   3. Change the default password');
    console.log('   4. Create additional admin users if needed');
    console.log();

  } catch (error) {
    console.error('❌ Admin user setup failed:', error.message);
    console.error();
    console.error('🔧 Troubleshooting:');
    console.error('   1. Ensure DynamoDB tables are set up: npm run setup:tables');
    console.error('   2. Check environment variables in .env file');
    console.error('   3. Verify AWS services are running');
    console.error();
    console.error('Full error:', error);
    process.exit(1);
  }
};

// Run seeding if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedAdminUser();
}

export default seedAdminUser;