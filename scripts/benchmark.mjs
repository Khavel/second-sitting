import {writeFile} from 'node:fs/promises'
import {benchmark} from './sweep.mjs'
const {counts,csv}=benchmark()
console.log('Synthetic grid only. One row per parameter combination.')
console.log(JSON.stringify(counts,null,2))
if(process.argv.includes('--csv'))await writeFile(new URL('../evidence/grid.csv',import.meta.url),csv)
