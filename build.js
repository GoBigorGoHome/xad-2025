const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');
const projectsDir = __dirname;


// Helper: Get last commit date for the slides.md file
function getLastUpdated(folder, fileName) {
  try {
    // Gets the ISO date of the last commit for this specific file
    const dateStr = execSync(`git log -1 --format=%cd --date=format:'%Y-%m-%d' -- "${path.join(folder, fileName)}"`, { encoding: 'utf-8' });
    return dateStr.trim() || new Date().toISOString().split('T')[0]; // Fallback to today
  } catch (e) {
    return new Date().toISOString().split('T')[0];
  }
}

// GitHub Actions exposes the push event payload through GITHUB_EVENT_PATH.
// Its "before" field is the commit the branch pointed at before the push, so a
// push with several commits is compared as a whole instead of only its tip.
function getChangedRange() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (eventPath) {
    try {
      const event = JSON.parse(fs.readFileSync(eventPath, 'utf-8'));
      if (event.before) {
        // An all-zero "before" means the branch did not exist before this push.
        return /^0+$/.test(event.before) ? null : `${event.before}..HEAD`;
      }
    } catch (e) {
      // Fall through to the local default below.
    }
  }
  return 'HEAD~1..HEAD';
}

// Paths changed by this build's source range, or null when the range cannot be
// determined and every deck has to be rebuilt.
const changedFiles = (() => {
  const range = getChangedRange();
  if (!range) return null;
  try {
    const output = execSync(`git diff --name-only -z ${range}`, { encoding: 'utf-8' });
    return output.split('\0').filter(Boolean);
  } catch (e) {
    return null;
  }
})();

function hasFileChanged(filePath) {
  if (changedFiles === null) return true;
  const relativePath = path.relative(projectsDir, filePath).split(path.sep).join('/');
  return changedFiles.includes(relativePath);
}

// Dependency, build-script, workspace or global stylesheet changes affect every deck.
const globalChanged = changedFiles === null
  || changedFiles.some(file => file === 'package.json' || file === 'pnpm-lock.yaml' || file === 'pnpm-workspace.yaml' || file === 'build.js')
  || changedFiles.some(file => file.endsWith('.css') && !file.includes('/'));

function copyImagesRecursive(src, dest, filter) {
  if (!fs.existsSync(src)) return;
  
  const files = fs.readdirSync(src);

  files.forEach(file => {
    const srcPath = path.join(src, file);
    const destPath = path.join(dest, file);

    const stat = fs.statSync(srcPath);

    if (stat.isDirectory()) {
      // 1. Skip node_modules, dist, and ANY folder starting with a dot
      if (file !== 'node_modules' && file !== 'dist' && !file.startsWith('.')) {
        copyImagesRecursive(srcPath, destPath, filter);
      }
    } else if (stat.isFile() && filter.test(file)) {
      // 2. Only copy if it's an image file
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      fs.copyFileSync(srcPath, destPath);
    }
  });
}

function getFolders() {
  // 1. Get folders with slides.md
  const folders = fs.readdirSync(projectsDir).filter(file => {
    const fullPath = path.join(projectsDir, file);
    return fs.statSync(fullPath).isDirectory() &&
          fs.existsSync(path.join(fullPath, 'slides.md')) &&
          !['node_modules', 'dist', '.git'].includes(file);
  });

  // 2. Sort them numerically, then reverse for "Large to Small"
  folders.sort((a, b) => {
    return b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' });
  });

  return folders;
}

// The build process


if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir);
}

const folders = getFolders();

const manifest = [];

folders.forEach(folder => {
  const projectPath = path.join(projectsDir, folder);
  const slidesPath = path.join(projectPath, 'slides.md');
  const distSubDir = path.join(distDir, folder);

  const content = fs.readFileSync(slidesPath, 'utf-8');
  
  // 1. Determine the Engine
  const isMarp = content.includes('marp: true');
  
  // 2. Extract Title
  const titleMatch = content.match(/^title:\s*["']?(.*?)["']?$/m);
  const displayTitle = titleMatch ? titleMatch[1] : folder.replace(/-/g, ' ');
  const updatedDate = getLastUpdated(projectPath, 'slides.md');

  const outputHtml = path.join(distSubDir, 'index.html');
  // Check if output file exists and actually has content (> 0 bytes)
  const isOutputValid = fs.existsSync(outputHtml) && fs.statSync(outputHtml).size > 0;
  // Build if valid output is missing OR source file changed
  const needsBuild = !isOutputValid || hasFileChanged(slidesPath) || globalChanged;
  if (needsBuild) {
    console.log(`\n🚀 Building ${isMarp ? '[Marp]' : '[Slidev]'}: ${displayTitle}`);
    fs.mkdirSync(distSubDir, { recursive: true });

    if (isMarp) {
      // 3. Marp Build Command
      // --html allows raw HTML in slides, --base sets asset paths
      // 3.1. Build Marp HTML
      execSync(`pnpm exec marp slides.md --theme ../lecture.css --html --output ../dist/${folder}/index.html`, {
        cwd: projectPath, 
        stdio: 'inherit' 
      });

      // 3.2. Copy ONLY images to dist
      const imageExtensions = /\.(png|jpe?g|gif|svg|webp|avif)$/i;

      fs.readdirSync(projectPath).forEach(file => {
        const srcPath = path.join(projectPath, file);
        const destPath = path.join(distSubDir, file);

        // Check if it's a file and matches our image extensions
        if (fs.statSync(srcPath).isFile() && imageExtensions.test(file)) {
          fs.copyFileSync(srcPath, destPath);
          console.log(`  📸 Copied image: ${file}`);
        } 
        // If you have images in subfolders, we handle them recursively
        else if (fs.statSync(srcPath).isDirectory() && file !== 'node_modules' && !file.startsWith('.')) {
          copyImagesRecursive(srcPath, destPath, imageExtensions);
        }
      });
    } else {
      // 4. Slidev Build Command
      execSync(`pnpm exec slidev build slides.md --base /${folder}/ --out ../dist/${folder}`, { 
        cwd: projectPath, 
        stdio: 'inherit' 
      });
    }
  }

  manifest.push({ title: displayTitle, date: updatedDate, path: `/${encodeURIComponent(folder)}/` });
});

const listItems = manifest
  .map(m => `
    <li>
      <a href="${m.path}">
        <span class="title">${m.title}</span>
        <span class="date">Last updated: ${m.date}</span>
      </a>
    </li>`)
  .join('\n');

const htmlContent = `
<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Slide Deck Collection</title>
  <style>
    body { font-family: -apple-system, system-ui, sans-serif; padding: 4rem 1rem; background: #f3f4f6; color: #1f2937; max-width: 700px; margin: 0 auto; }
    h1 { font-size: 2.25rem; margin-bottom: 2rem; text-align: center; }
    ul { list-style: none; padding: 0; }
    li { margin-bottom: 1.25rem; }
    a { display: flex; justify-content: space-between; align-items: center; padding: 1.5rem; background: white; border-radius: 12px; text-decoration: none; color: inherit; transition: transform 0.2s, box-shadow 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
    a:hover { transform: translateY(-3px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
    .title { font-weight: 700; font-size: 1.2rem; color: #2563eb; }
    .date { font-size: 0.875rem; color: #6b7280; font-variant-numeric: tabular-nums; }
    @media (max-width: 500px) { a { flex-direction: column; align-items: flex-start; gap: 0.5rem; } }
  </style>
</head>
<body>
  <h1>信奥队课件集</h1>
  <ul>${listItems}</ul>
</body>
</html>`;

fs.writeFileSync(path.join(distDir, 'index.html'), htmlContent);

console.log('\n✅ Build complete.');