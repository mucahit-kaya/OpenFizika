<script lang="ts">
  let { width, height, angle, progress, metres = 8, marks = true, cover = false }: {
    width: number; height: number; angle: number; progress: number; metres?: number; marks?: boolean; cover?: boolean
  } = $props()
  const id = $props.id()
  const radians = $derived(angle*Math.PI/180)
  const c = $derived(Math.cos(radians))
  const s = $derived(Math.sin(radians))
  // The foot is a fixed pivot. Size the rail once for the full range of
  // angles. Only a resize should move the plinth or change the drawing scale.
  const side = $derived(Math.min(width*.102, height*.14, 64))
  const board = $derived(side*.34)
  const font = $derived(Math.min(19,Math.max(12,side*.34)))
  const base = $derived(Math.max(side*.50,font*1.62))
  const foot = $derived(height-base-board-Math.max(13,height*.078))
  const length = $derived(Math.max(1, Math.min(
    width-2.1*side-20, (foot-1.14*side-8)/(cover ? Math.sin(24*Math.PI/180) : Math.sin(Math.PI/3)))))
  const pin = $derived((width+length)/2 - side*.25)
  const x = $derived(pin - length*c)
  const y = $derived(foot - length*s)
  const labelX = $derived(-Math.min(length*.5,side*1.16))
</script>

<defs>
  <linearGradient id={id+'sky'} x2=".15" y2="1">
    <stop stop-color="#f8ca94"/><stop offset=".55" stop-color="#fff3cf"/><stop offset="1" stop-color="#f4b77a"/>
  </linearGradient>
  <linearGradient id={id+'wood'} x2="0" y2="1">
    <stop stop-color="#efb067"/><stop offset="1" stop-color="#bb6a39"/>
  </linearGradient>
  <linearGradient id={id+'paint'} x2=".24" y2="1">
    <stop stop-color="#ff9981"/><stop offset=".6" stop-color="#eb5948"/><stop offset="1" stop-color="#b83d30"/>
  </linearGradient>
</defs>
<rect {width} {height} fill={'url(#'+id+'sky)'}/>
<circle cx={width*.79} cy={height*.21} r={Math.min(width,height)*.099} fill="#fffde1"/>
<svg {width} {height} viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 180Q70 112 146 154T303 171T485 127T640 149V360H0Z" fill="#edb681"/>
  <path d="M0 188Q102 149 188 187T413 196T640 159V360H0Z" fill="#d58d63"/>
  <path d="M0 221Q130 172 293 236T640 202V360H0Z" fill="#a96c57"/>
  <path d="M0 262Q154 202 341 267T640 240V360H0Z" fill="#795251"/>
  <path d="M0 284Q298 286 640 265V360H0Z" fill="#f3bf80"/>
  <path d="M0 323Q251 277 640 298V360H0Z" fill="#d69461"/>
</svg>

<g transform={'translate('+pin+' '+foot+')'} data-ramp-pivot>
  <ellipse cx={-length/2} cy={base+board+2} rx={length/2+side*.94} ry={side*.11} fill="#572e25" opacity=".22"/>
  <rect x={-length-side*.64} y={board} width={length+side*1.28} height={base} rx="4"
    fill={'url(#'+id+'wood)'} stroke="#713f2c" stroke-width="2"/>
  <path d={'M'+(-length-side*.56)+' '+board+'h'+(length+1.12*side)} stroke="#ffe0a6" stroke-width="2"/>
</g>
<g transform={'translate('+x+' '+y+')'}>
  {#if angle > 0}
    <path d={'M0 0L'+length*c+' '+length*s+'V'+(length*s+board)+'H0Z'} fill={'url(#'+id+'wood)'} stroke="#925331" stroke-width="2"/>
    {#if length*s > side*1.4 && length*c > side*1.4}
      <path d={'M'+side*.25+' '+side*.68+'L'+(length*c-side*.7)+' '+(length*s-side*.22)+'H'+side*.25+'Z'}
        fill="#945236" stroke="#ffd99d" stroke-width="2" opacity=".75"/>
      <path d={'M'+side*.25+' '+side*.68+'V'+(length*s-side*.22)+' L'+(length*c-side*.7)+' '+(length*s-side*.22)}
        fill="none" stroke="#6b422d" stroke-width="3"/>
    {/if}
  {/if}
  <g transform={'rotate('+angle+')'} data-ramp-rail>
    <rect x={-side*.54} y="0" width={length+side*.54} height={board} rx="3" fill="#30495c"/>
    <path d={'M'+(-side*.54)+' 1h'+(length+side*.54)} stroke="#fefbda" stroke-width="3"/>
    {#if marks}
      {#each Array(2*metres+1) as _, i}
        <path d={'M'+(length*i/(2*metres))+' 2v'+(board*(i%2===0 ? .73 : .39))} stroke="#fff4d8" stroke-width={i%2===0 ? 2 : 1}/>
      {/each}
    {/if}
  </g>
</g>
<g transform={'translate('+pin+' '+foot+')'}>
  <path d={'M'+(-board)+' '+board+'V0h'+board*2+'V'+board+'Z'}
    fill="#30495c" stroke="#1b3141" stroke-width="1.5"/>
  <circle r={board*.59} fill="#d0dfeb" stroke="#152838" stroke-width="1.5"/>
  <circle r={board*.24} fill="#385672"/>
</g>
{#if marks && !cover}
  <g transform={'translate('+pin+' '+foot+')'}>
    <path d={'M0 0H'+(-Math.min(length*.6,side*1.8))} stroke="#fffae4" stroke-width="2" stroke-dasharray="4 4"/>
    {#if angle > 0}
      <path d={'M'+(-side*.83)+' 0A'+side*.83+' '+side*.83+' 0 0 1 '+(-side*.83*c)+' '+(-side*.83*s)}
        fill="none" stroke="#fff3c3" stroke-width="3"/>
    {/if}
    <rect x={labelX-font*1.18} y={board+base/2-font*.68} width={font*2.35} height={font*1.36} rx="6" fill="#22364c"/>
    <text x={labelX} y={board+base/2+font*.35} font-size={font} font-weight="650" fill="white" text-anchor="middle">{angle}°</text>
  </g>
{/if}
<g transform={'translate('+x+' '+y+') rotate('+angle+')'} data-ramp-block>
  <g transform={'translate('+progress*length+' 0) scale('+side/60+')'}>
    <rect x="-30" y="-60" width="60" height="59" rx="7" stroke="#882d29" stroke-width="2.5" fill={'url(#'+id+'paint)'}/>
    <path d="M-25 -15V-49Q-25 -55 -19 -55H19" stroke="#ffd7ae" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-7 -10H7L0 0Z" fill="#ffefc0"/>
    <circle cy="-32" r="10" fill="#912f29"/>
    <circle cy="-32" r="7" fill="#ffd797"/>
    <path d="M-4 -28L4 -36" stroke="#b65638" stroke-width="3"/>
  </g>
</g>
