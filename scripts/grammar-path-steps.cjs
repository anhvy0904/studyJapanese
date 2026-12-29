const assert=require('node:assert/strict');

// Follow the same path as a learner, including after a reload or a previous visit.
async function finishReading(page,unit){
  for(const [index,point] of unit.points.entries()){
    const box=page.locator('#m-'+point.id+' input[type=checkbox]');
    await box.waitFor();
    if(!await box.isChecked()){
      const next=unit.points[index+1];
      if(next)assert.equal(await page.locator('#m-'+next.id).count(),0,unit.id+'/'+point.id);
      await box.check();
    }
    assert.ok(await box.isDisabled(),point.id);
  }
  await page.getByRole('button',{name:'Luyện bài',exact:true}).first().waitFor();
}
module.exports={finishReading};
