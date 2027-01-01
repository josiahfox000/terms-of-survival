// A sheet of every death over time. Usage: node dev/deaths.mjs out.png
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const js = (await esbuild.build({ stdin: { contents: `import {drawDeath} from './src/tv/people.js'; const g=document.querySelector('canvas').getContext('2d'); g.fillStyle='#3a4a5a'; g.fillRect(0,0,960,1320); g.imageSmoothingEnabled=false;
['ash','pancake','boxed','skeleton','launched','droned','boom','nabbed','splash','snored','bombed'].forEach((k,r)=>[0.05,0.2,0.4,0.6,0.8,1,1.25,1.6].forEach((t,c)=>drawDeath(g,k,['josiah','hutch','chloe','jackson','rachel','benji','juliet','paige','josiah','hutch','chloe'][r],60+c*120,r*120+112,t)));`, resolveDir: '.' }, bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 960, height: 1320 } }); p.on('pageerror', (e) => console.log(e.message)); await p.setContent(`<body style="margin:0"><canvas width=960 height=1320></canvas><script>${js}</script>`); await p.screenshot({ path: process.argv[2] }); await b.close();
