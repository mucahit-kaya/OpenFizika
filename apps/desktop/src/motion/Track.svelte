<script lang="ts">
  // A fixed ruler: one metre spans 70% of the scene width. Only the
  // block and the attached end of the spring move when x changes.
  let { x, marks = true, caption = '', cover = false, decimal = '.' }: {
    x: number; marks?: boolean; caption?: string; cover?: boolean; decimal?: string
  } = $props()
  const id = $props.id()
  const center = $derived(370 + 448*x)
  const pitch = $derived((center - 146) / 13)
  // Project one continuous helix. The back half is darker than the front.
  function coils(step: number, front: boolean) {
    return Array.from({length:13}, (_,i) => {
      const x = 82 + (i + (front ? .5 : 0))*step
      const d = step/2, skew = front ? 18 : -18
      const y = front ? 205 : 143
      return 'M'+x+','+y+' C'+(x+skew)+','+y+' '+(x+d-skew)+','+(348-y)+' '+(x+d)+','+(348-y)
    }).join(' ')
  }
  const back = $derived(coils(pitch,false))
  const front = $derived(coils(pitch,true))
</script>

<defs>
  <linearGradient id={id+'-field'} x2=".15" y2="1">
    <stop stop-color="#92d2cb"/><stop offset="1" stop-color="#e6f4df"/>
  </linearGradient>
  <linearGradient id={id+'-steel'} x2=".12" y2="1">
    <stop stop-color="#88a8ac"/><stop offset=".27" stop-color="#f8ffff"/>
    <stop offset=".5" stop-color="#b9d1d6"/><stop offset="1" stop-color="#78979f"/>
  </linearGradient>
  <linearGradient id={id+'-block'} x2=".3" y2="1">
    <stop stop-color="#ffce72"/><stop offset=".4" stop-color="#f9aa4d"/>
    <stop offset="1" stop-color="#d4652b"/>
  </linearGradient>
  <pattern id={id+'-grid'} patternUnits="userSpaceOnUse" width="32" height="32">
    <path d="M32 0H0V32" fill="none" stroke="#32696a" stroke-width="1" opacity=".17"/>
  </pattern>
</defs>
<rect x="-600" y="-1400" width="1900" height="3200" fill={'url(#'+id+'-field)'}/>
<rect x="-600" y="-1400" width="1900" height="3200" fill={'url(#'+id+'-grid)'}/>
<path d="M-400 218H1200v23H-400" fill="#26465b"/>
<path d="M-400 217H1200v13H-400" fill={'url(#'+id+'-steel)'}/>
<rect x="35" y="106" width="25" height="111" fill="#26465b" rx="4"/>
<rect x="36" y="106" width="16" height="110" fill={'url(#'+id+'-steel)'} rx="3"/>
<g fill="none" stroke="#1b374a" stroke-linecap="round">
  <path d="M60 174H68 Q76 143 82 143 M{center-64} 143q8 0 12 31h9" stroke-width="6"/>
  <path d={back} stroke-width="6"/>
  <path d={back} stroke="#759eaa" stroke-width="2.5"/>
  <path d={front} stroke-width="7"/>
  <path d={front} stroke={'url(#'+id+'-steel)'} stroke-width="4"/>
</g>
{#if marks}
  <path d="M370 78V261" stroke="#164e54" stroke-width="2.6" stroke-dasharray="7 6"/>
  <path d="M362 75h16l-8 12Z" fill="#164e54"/>
  {#each Array(17) as _, i}
    <path d="M{370+(i-8)*22.4} 242v{i%4?8:17}" stroke="#164e54" stroke-width="2.2"/>
  {/each}
  {#if !cover}
    <g fill="#183848" font-weight="600" font-size="21" text-anchor="middle">
      <text x="370" y="62">{caption}</text>
      {#each [-.4,0,.4] as n}
        <text x={370+448*n} y="286">{String(n).replace('.',decimal).replace('-','−')} m</text>
      {/each}
    </g>
  {/if}
{/if}
<g transform={'translate('+center+' 174)'}>
  <rect x="-47" y="-43" width="94" height="86" rx="10" stroke="#753f2a" stroke-width="3" fill={'url(#'+id+'-block)'}/>
  <path d="M-40 -20v-11q0 -5 5 -5h70" stroke="#fff1b7" fill="none" stroke-width="4" stroke-linecap="round"/>
  <circle r="12" fill="#c46b33"/><circle r="8" fill="#ffefc0"/>
  <path d="M-8 30h16l-8 13Z" fill="#66371d"/>
</g>
