// Use the original workbook and calculation code. Label the log by the original packet ID.
const path=require('node:path')
const root=path.dirname(require.resolve('./allocation.json'))
const labels=require('./allocation.json'),label=process.argv[2]
if(!Object.hasOwn(labels,label))throw Error('Unknown packet')
process.argv[2]=labels[label]
require('../sheet.cjs')
