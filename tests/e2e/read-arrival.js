import {expect} from '@playwright/test';
import {arrivalLines} from '../../src/arrival.js';

export async function readArrival(page,from=0){
  for(let i=from;i<arrivalLines.length;i++){
    await expect(page.locator('#arrival-page')).toHaveText((i+1)+' / '+arrivalLines.length);
    await page.waitForTimeout(255);
    await page.locator('#arrival-next').click();
  }
  await expect(page.locator('#arrival')).toBeHidden();
  await expect(page.locator('#world')).toBeFocused();
  await page.waitForTimeout(500);
}
