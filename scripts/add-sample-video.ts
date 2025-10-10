/**
 * Script to add a sample running video to the database
 * Run with: npx tsx scripts/add-sample-video.ts
 */

import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🏃 Adding sample running video...\n');

  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'videos');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('✅ Created uploads directory');
  }

  // Check if sample video already exists
  const existingVideo = await prisma.video.findFirst({
    where: { name: 'Sample Running Video' },
  });

  if (existingVideo) {
    console.log('ℹ️  Sample video already exists in database');
    console.log(`   Video ID: ${existingVideo.id}`);
    console.log(`   Name: ${existingVideo.name}`);
    return;
  }

  // Create a placeholder entry (user will need to add actual video file)
  const sampleVideoPath = 'uploads/videos/sample-running.mp4';
  
  console.log('📝 Creating database entry for sample video...');
  
  const video = await prisma.video.create({
    data: {
      name: 'Sample Running Video',
      fileName: 'sample-running.mp4',
      filePath: sampleVideoPath,
      duration: 10.0,
    },
  });

  console.log('\n✅ Sample video entry created!');
  console.log(`   Video ID: ${video.id}`);
  console.log(`   Name: ${video.name}`);
  console.log(`   Path: ${video.filePath}`);
  
  console.log('\n📹 To use this sample:');
  console.log('   1. Place a running video file at: public/uploads/videos/sample-running.mp4');
  console.log('   2. Or upload a new video through the web interface');
  console.log('   3. The sample entry will appear on the home page');
  
  console.log('\n💡 Tip: You can find free running videos at:');
  console.log('   - Pexels: https://www.pexels.com/search/videos/running/');
  console.log('   - Pixabay: https://pixabay.com/videos/search/running/');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
