// Removes every @ApiProperty(...) and @ApiPropertyOptional(...) from the .ts files of a folder.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function removeDecorators(text) {
  let out = '';
  let index = 0;
  const pattern = /@ApiProperty(Optional)?\(/g;
  let match;
  let removed = 0;
  while ((match = pattern.exec(text))) {
    // Skip to the closing parenthesis, counting nested ones.
    let depth = 1;
    let end = match.index + match[0].length;
    while (depth > 0) {
      if (text[end] === '(') depth++;
      if (text[end] === ')') depth--;
      end++;
    }
    while (text[end] === '\n' || text[end] === ' ') end++;
    out += text.slice(index, match.index);
    index = end;
    pattern.lastIndex = end;
    removed++;
  }
  return { text: out + text.slice(index), removed };
}

let total = 0;
function walk(folder) {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.endsWith('.ts')) {
      const { text, removed } = removeDecorators(readFileSync(path, 'utf8'));
      if (removed > 0) {
        writeFileSync(path, text.replace(/import \{ ApiProperty(, ApiPropertyOptional)? \} from '@nestjs\/swagger';\n/, ''));
        total += removed;
      }
    }
  }
}
walk(process.argv[2]);
console.log(`   removed ${total} @ApiProperty decorators`);
