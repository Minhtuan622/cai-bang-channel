(()=>{
 const grove=document.getElementById('grove')
 function paint(){
   let seed=404
   const rand=()=>((seed=seed*16807%2147483647)/2147483647)
   const dark=document.documentElement.classList.contains('night')
   const ink=dark?'#081421':'#25362c',fog=dark?'#7691a0':'#f9ebcf',fern=dark?'#193042':'#6a7958'
   let svg=`<svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
   <defs>
    <radialGradient id="mist" cx=".5" cy=".63" r=".7"><stop stop-color="${fog}"/><stop offset="1" stop-color="${dark?'#0d1a2c':'#909e77'}"/></radialGradient>
    <radialGradient id="flame"><stop stop-color="#fff4a5"/><stop offset="1" stop-color="#ed6a21" stop-opacity="0"/></radialGradient>
    <g id="sprig" fill="currentColor"><path d="M0 0Q60-34 132-26Q70-32 0 4"/>
    <path d="M15-6Q19-33 54-56Q28-15 15-6M38-14Q61-49 91-55Q56-19 38-14M69-22Q94-44 136-42Q94-28 69-22M103-26Q137-31 171-9Q132-14 103-26M78-23Q107-6 114 35Q91 7 78-23M50-17Q80 2 75 38Q59 11 50-17M28-10Q32 22 14 49Q13 11 28-10"/></g>
   </defs><path fill="url(#mist)" d="M0 0H1200V400H0Z"/>`
   for(let layer=0;layer<3;layer++){
     svg+=`<g fill="${fern}" opacity="${.17+layer*.1}">`
     for(let i=0;i<58;i++){
       const x=rand()*1200,y=260+layer*21+rand()*20
       if(layer===2&&Math.abs(x-600)<110)continue
       svg+=`<g transform="translate(${x} ${y}) rotate(${rand()*16-8})"><path d="M0 0l4-360h${3+rand()*7}L10 0Z"/><use href="#sprig" color="${fern}" transform="translate(0 -${110+rand()*220}) scale(.6)"/></g>`
     }
     svg+='</g>'
   }
   svg+=`<path fill="${fern}" opacity=".65" d="M0 190Q515 287 609 269T1200 190V400H0Z"/>
    <path fill="${fog}" opacity=".78" d="M641 265Q487 286 605 312Q733 347 437 400H773Q850 341 630 305Q526 287 658 265Z"/>
    <path fill="${ink}" d="M621 273v-55h112v55h-7v-48h-98v48Zm-30-57q55-4 85-44 29 39 88 43l-21 8H609Z"/>
    <path fill="${ink}" d="M641 271v-42h76v42h-27v-32h-22v32Z"/>
    <path fill="#ffce7e" d="M646 235h16v20h-16Zm49 0h16v20h-16Z"/>
    <path stroke="${ink}" stroke-width="3" d="M612 215v45m132-45v45"/>
    <g fill="#d05323"><ellipse cx="612" cy="237" rx="9" ry="13"/><ellipse cx="744" cy="237" rx="9" ry="13"/></g>
    <g fill="url(#flame)"><circle cx="612" cy="237" r="29"/><circle cx="744" cy="237" r="29"/></g>`
   for(const side of [-1,1]){
     for(let i=0;i<17;i++){
       const x=600+side*(169+rand()*490),y=319+rand()*120,w=7+rand()*23
       svg+=`<g transform="translate(${x} ${y}) rotate(${side*(rand()*21-14)})" fill="${ink}" color="${ink}" opacity="${.59+rand()*.4}">`
       for(let j=0;j<6;j++){
         svg+=`<path d="M0 0q3-43 0-88h${w}q-3 47 0 88Z"/><path fill="${fog}" opacity=".19" d="M3-2v-83l4 77Z"/><path d="M-2-90h${w+4}v4H-2Z"/>`
         if(j>=1&&rand()>.23)svg+=`<use href="#sprig" transform="translate(5 -88) rotate(${rand()*60-30}) scale(${rand()>.5?1:-1} 1)"/>`
         svg+='<g transform="translate(0 -90)">'
       }
       svg+='</g>'.repeat(7)
     }
   }
   for(let i=0;i<75;i++){
     const x=rand()*1200,y=300+rand()*100
     svg+=`<path transform="translate(${x} ${y}) rotate(${rand()*130})" fill="${i%4?ink:'#d69238'}" opacity=".57" d="M0 0q11-6 25 1Q12 4 0 0"/>`
   }
   grove.innerHTML=svg+'</svg>'
 }
 document.addEventListener('bang-theme',paint)
})()
