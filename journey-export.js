// Render on demand only. Keep the PNG available for a normal download or
// a touch-and-hold save, then release the blob when the dialog closes.
window.JourneyExport=(()=>{
  function open(d,j,modal){
    const report=JourneyData.build(d,j)
    const choices=report.years.map(y=>'<option value="'+y.index+'">第 '+y.index+' 年'+(y.complete?'':' · 进行中')+'</option>').join('')
    modal('导出旅途星图','<div class="chart-tools"><select id="chartPeriod" aria-label="选择旅途年份"><option value="0">全部旅途</option>'+choices+'</select>'+
      '<a class="action primary" id="saveChart" aria-disabled="true">生成中…</a></div>'+
      '<small id="chartStatus" role="status">正在绘制星图…</small><img id="chartPreview" hidden alt="旅途星图预览">'+
      '<details class="chart-info"><summary>星星与记录如何计算？</summary>'+
      '<p>每满一周年点亮一颗星，第一颗的位置由注册年份决定。星旁数字是这一年的五项合计。亮星即使没有留存记录，也代表完整的一年。</p>'+
      '<p>初遇按最早留存的从者记录计算。主线按已通关的剧情小节计数，活动按首发剧情活动末关统计，复刻不重复计算。羁绊礼装和成就只计有日期的记录。</p>'+
      '<p>每年从启程的月日和时刻开始，到下一周年前结束。统计截至导入的快照，独立于当前筛选。关卡日期取自记录更新时间。单年图会从每类记录中选一则展示。</p>'+
      '<p>图片会显示日期和旅途内容，不含御主名、工号和手记。生成和保存均在本机完成。</p></details>')
    const dialog=document.querySelector('#sheet'),select=document.querySelector('#chartPeriod')
    const save=document.querySelector('#saveChart'),img=document.querySelector('#chartPreview'),status=document.querySelector('#chartStatus')
    let token=0,url
    function reset(){
      token++
      save.removeAttribute('href');save.setAttribute('aria-disabled','true')
      img.hidden=true;img.removeAttribute('src')
      if(url)URL.revokeObjectURL(url)
      url=null
    }
    async function draw(){
      reset()
      const pass=token,index=+select.value
      save.textContent='生成中…';status.textContent='正在绘制星图…'
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
      if(pass!==token||!select.isConnected)return
      let canvas
      try{
        canvas=JourneyArt.render(d,j,report,index)
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
        if(pass!==token||!select.isConnected)return
        if(!blob)throw Error('png')
        url=URL.createObjectURL(blob)
        img.src=url;img.hidden=false
        save.href=url;save.download='旅途星图-'+(index?'第'+index+'年':'总览')+'.png'
        save.textContent='保存 PNG';save.removeAttribute('aria-disabled')
        const stat=index?report.years[index-1]:report.totals
        img.alt=(index?'旅途第 '+index+' 年':'旅途星图')+'，初遇 '+stat.meet+' 位，主线 '+stat.story+' 节，活动 '+stat.activities+' 场，羁绊礼装 '+stat.bond+' 张，成就 '+stat.awards+' 项。'
        status.textContent='可长按下图保存。图片不含御主名、工号和手记。'
      }catch{
        if(token===pass){status.textContent='图片生成失败，请重新选择年份或重试。';save.textContent='重试'}
      }finally{if(canvas)canvas.width=canvas.height=1}
    }
    select.onchange=draw
    save.onclick=e=>{if(!url){e.preventDefault();if(save.textContent==='重试')draw()}}
    dialog.addEventListener('close',reset,{once:true})
    draw()
  }
  return {open}
})()
