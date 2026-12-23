import puppeteer from 'puppeteer';
(async () => {
  try {
    const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.goto('http://localhost:5174');
    console.log('Successfully launched and navigated!');
    await browser.close();
  } catch (err) {
    console.error('Failed:', err);
  }
})();
