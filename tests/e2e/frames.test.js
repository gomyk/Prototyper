import {readArrival} from './read-arrival.js';
import {test,expect} from '@playwright/test';

for(const [width,height] of [[320,640],[844,390],[1280,800]]){
  test('238 '+width+'×'+height+' 테두리와 모서리 터치 영역',async({browser})=>{
    test.setTimeout(90000);
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    try{
      const press=sel=>touch?page.tap(sel):page.click(sel);
      const frames=async sel=>{
        const controls=page.locator(sel);
        await expect(controls.first()).toBeVisible({timeout:45000});
        const broken=await controls.evaluateAll(nodes=>nodes.filter(node=>{
          const s=getComputedStyle(node);
          return s.clipPath!=='none'||s.borderRadius==='0px'||
            (!parseFloat(s.borderTopWidth)&&!s.boxShadow.includes('inset'));
        }).map(node=>node.id||node.className));
        expect(broken).toEqual([]);
      };
      await page.goto('/');
      await frames('.class-choice');
      await page.locator('.class-choice').first().click();
  await readArrival(page);
      await frames('.vitals,.portrait-frame,.map-card,.menu-sigil,.action-rail,.action');
      const bag=page.locator('#bag-toggle');
      await expect(bag).toBeInViewport();
      // The old stepped clip removed the entire 6x6 square at this corner.
      const position={x:3,y:3};
      if(touch)await bag.tap({position});
      else await bag.click({position});
      await frames('#close-bag,.bag-cell');
      await expect(page.locator('.bag-cell')).toHaveCount(18);
      await press('#close-bag');
      await press('#journal-toggle');
      await frames('#close-journal,.journal-entry');
      await press('#close-journal');
      await expect(page.locator('#world')).toBeFocused();
    } finally {await page.close();}
  });
}
