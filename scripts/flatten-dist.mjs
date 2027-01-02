// scripts/flatten-dist.mjs - Flattens TanStack Start output for GitHub Pages static hosting
import { readdirSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = process.cwd();
const clientDir = join(rootDir, 'dist', 'client');
const serverDir = join(rootDir, 'dist', 'server');
const distRoot = join(rootDir, 'dist');

// Copy all files from client/
if (existsSync(clientDir)) {
  const clientFiles = readdirSync(clientDir);
  for (const file of clientFiles) {
    const srcPath = join(clientDir, file);
    const dstPath = join(distRoot, file);
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, dstPath);
      console.log(`Copied ${file} to dist root`);
    }
  }
}

// Copy all files from server/
if (existsSync(serverDir)) {
  const serverFiles = readdirSync(serverDir);
  for (const file of serverFiles) {
    const srcPath = join(serverDir, file);
    const dstPath = join(distRoot, file);
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, dstPath);
      console.log(`Copied ${file} to dist root`);
    }
  }
}

// Remove client/ and server/ directories after copying
if (existsSync(clientDir)) {
  try {
    const { execSync } = await import('node:child_process');
    // Using -Force to handle case where directory might be empty or have permission issues
    try {
      execSync(`powershell -Command "Remove-Item -Path '${clientDir}' -Recurse -Force"`, { stdio: 'inherit' });
    } catch (e) {
      console.log('Warning: Could not remove client dir, continuing...');
    }
  } catch (e) {
    console.log('Error removing client dir:', e.message);
  }
}

if (existsSync(serverDir)) {
  try {
    const { execSync } = await import('node:child_process');
    try {
      execSync(`powershell -Command "Remove-Item -Path '${serverDir}' -Recurse -Force"`, { stdio: 'inherit' });
    } catch (e) {
      console.log('Warning: Could not remove server dir, continuing...');
    }
  } catch (e) {
    console.log('Error removing server dir:', e.message);
  }
}

console.log('Flattening complete!');