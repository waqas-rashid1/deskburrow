import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
try{const page=await browser.newPage({viewport:{width:512,height:512}});await page.setContent('<style>body{margin:0}</style>'+await fs.readFile('assets/icon.svg','utf8'));await page.locator('svg').screenshot({path:'assets/icon.png',omitBackground:true});}finally{await browser.close();}
