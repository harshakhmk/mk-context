import fs from 'node:fs';
import path from 'node:path';
import { MekoClient } from '../../meko-sdk/src/client.mjs';

export function reviewFiles(filePaths, datapackPath = '.meko') {
  const client = new MekoClient({ datapackPath, agent: 'pr-review-agent' });
  const antiPatterns = client.memory.antiPatterns();
  const findings = [];

  for (const filePath of filePaths) {
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');

    for (const ap of antiPatterns) {
      const regex = new RegExp(ap.pattern);
      lines.forEach((line, idx) => {
        if (regex.test(line)) {
          findings.push({
            file: path.basename(filePath),
            line: idx + 1,
            severity: ap.severity,
            message: ap.message,
            standard: ap.standard
          });
        }
      });
    }
  }

  const approved = findings.filter((f) => f.severity === 'error').length === 0;
  client.traces.emit(
    approved ? `PR approved (${findings.length} warnings)` : `PR blocked (${findings.length} findings)`,
    'standards/style-guide.md',
    'pr-review-agent',
    { action: 'review', outcome: approved ? 'success' : 'violation' }
  );

  return { approved, findings };
}

if (process.argv[1]?.endsWith('review.mjs')) {
  const files = process.argv.slice(2);
  console.log(JSON.stringify(reviewFiles(files), null, 2));
}
