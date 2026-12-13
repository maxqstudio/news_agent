import path from 'node:path';
import {project} from './project.mjs';
import {getRunSlot} from './run-slot.mjs';


function parseArgs(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (flag === '--help' || flag === '-h') {
      options.help = true;
      continue;
    }
    if (flag !== '--date' && flag !== '--slot') {
      throw new Error(`Argumen tidak dikenal: ${flag}`);
    }
    const value = args[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Nilai untuk ${flag} belum diberikan`);
    }
    index += 1;
    if (flag === '--date') options.date = value;
    if (flag === '--slot') options.slot = value;
  }
  return options;
}

function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      console.log('Pakai: node video/get-run-slot.mjs [--date YYYY-MM-DD] [--slot HH00|HH30]');
      console.log('Tanpa opsi, memakai tanggal dan jam WIB saat ini. Helper hanya memeriksa dan melaporkan; tidak membuat folder.');
      return;
    }

    const {output:outputRoot,work:workRoot} = project();
    const result = getRunSlot({...options, outputRoot,workRoot});
    if (result.relativeFolder) result.relativeFolder = path.relative(path.resolve(import.meta.dirname,'..'),path.join(outputRoot,result.date,result.selectedSlot));
    const output = {
      ...result,
      absoluteFolder: result.selectedSlot
        ? path.join(outputRoot, result.date, result.selectedSlot)
        : null,
      createsFolder: false,
    };
    console.log(JSON.stringify(output, null, 2));
    if (result.status === 'no_slot') process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

main();
