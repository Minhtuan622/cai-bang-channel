import assert from 'node:assert/strict'
import {medalOf,nextGoal,dailyTarget} from '../assets/js/tro-nhanh.js'
import * as sap from '../assets/js/nhay-sap.js'
import * as du from '../assets/js/danh-du.js'
import * as rong from '../assets/js/rong-ran.js'

assert.equal(medalOf(250,[80,250,600]),2)
assert.match(nextGoal(95,100,[80,250,600]),/Suýt nữa! Còn 6 điểm/)
assert.match(nextGoal(10,0,[80,250,600]),/Còn 70 điểm nữa tới huy chương Đồng/)
for(const day of ['2027-01-01','2027-02-06']){
  const t=dailyTarget('nhay-sap',day,[80,250,600]);assert.ok(t>=60&&t<=250&&t%5===0)
}

// Nhảy sạp: bấm đúng nhịp thì ghi điểm, không bấm thì ba nhịp là hết.
{
  const g=sap.create(()=>.4);g.reset()
  for(let i=0;i<40;i++){const n=g.notes()[0];g.tick(0,n.at);g.input(n.side?'phai':'trai',n.at)}
  assert.equal(g.lives(),3);assert.equal(g.combo(),40);assert.ok(g.score()>250)
  g.reset()
  for(let t=0;t<12;t+=.02)g.tick(.02,t)
  assert.ok(g.over());assert.equal(g.score(),0)
  assert.equal(sap.judge(.05),'dep');assert.equal(sap.judge(-.12),'duoc');assert.equal(sap.judge(.3),'truot')
}
// Đánh đu: nhún ở đáy thì với được giải; không nhún thì đu tắt dần.
{
  const play=pump=>{
    const g=du.create();g.reset();let t=0,best=0
    while(!g.over()&&t<120){
      g.tick(1/60,t+=1/60)
      const {theta,omega,round,taken}=g.view()
      if(pump&&du.judge(theta,omega)==='dep')g.input('nhun',t)
      best=Math.max(best,round*5+taken)
    }
    return {score:g.score(),best,t}
  }
  const good=play(true),idle=play(false)
  assert.ok(good.best>=5,JSON.stringify(good));assert.equal(idle.best,0)
  assert.ok(good.t<120,'ván phải kết thúc');assert.ok(good.score>idle.score*3)
}
// Rồng rắn: gom bạn thì dài ra, đâm tường thì hết, quay đầu không được tính.
{
  const g=rong.create(()=>0);g.reset()
  g.input('trai');g.advance();g.advance();g.advance()
  assert.equal(g.score(),10);assert.equal(g.view().body.length,4)
  for(let i=0;i<20;i++)g.advance()
  assert.ok(g.over())
  assert.deepEqual(rong.chase([0,0],[5,2]),[1,0])
}
console.log('tro-nhanh: ok')
