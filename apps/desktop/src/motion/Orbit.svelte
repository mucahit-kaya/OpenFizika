<script lang="ts">
  let { width, height, x, y, vx, vy, radius, arrows = true, marks = true, cover = false }: {
    width: number; height: number; x: number; y: number; vx: number; vy: number
    radius: number; arrows?: boolean; marks?: boolean; cover?: boolean
  } = $props()
  const id = $props.id()
  const size = $derived(Math.min(width,height))
  // Fixed units across radius changes. The coordinate system is viewed from above.
  const scale = $derived(size*(cover ? .12 : .113))
  const r = $derived(radius*scale)
  const bx = $derived(x*scale)
  const by = $derived(-y*scale)
  const ball = $derived(Math.max(6, Math.min(size*(cover ? .063 : .036), r*.44)))
  const tangent = $derived(Math.atan2(-vy,vx)*180/Math.PI)
  const inward = $derived(Math.atan2(-by,-bx)*180/Math.PI)
  const arrow = $derived(Math.min(108, size*.22))
  const font = $derived(Math.max(13,Math.min(21, size*.051)))
  const vectors = $derived([
    { angle: tangent, length: arrow, color: '#5bf5cc', label: 'v' },
    { angle: inward, length: r*.8, color: '#ffdb6b', label: 'a' },
  ])

  function arrowPath(length: number) {
    const tip = Math.min(10, length*.27)
    return 'M0 0H'+length+'l-'+tip+' -5m'+tip+' 5l-'+tip+' 5'
  }
</script>
<defs>
  <radialGradient id={id+'night'}>
    <stop stop-color="#23547c"/><stop offset="1" stop-color="#102841"/>
  </radialGradient>
  <radialGradient id={id+'orb'} cx=".29" cy=".2" r=".82">
    <stop stop-color="#fff1df"/><stop offset=".26" stop-color="#ffb28b"/><stop offset=".75" stop-color="#f66351"/><stop offset="1" stop-color="#b52d50"/>
  </radialGradient>
  <pattern id={id+'grid'} width="28" height="28" patternUnits="userSpaceOnUse">
    <path d="M28 0H0V28" stroke="#97e0f9" opacity=".13" fill="none"/>
  </pattern>
</defs>
<rect {width} {height} fill={'url(#'+id+'night)'}/>
<g transform={'translate('+width/2+' '+height/2+')'}>
  <rect x={-width/2} y={-height/2} {width} {height} fill={'url(#'+id+'grid)'}/>
  {#if marks}
    {#each [1,2,3] as n}
      <circle r={scale*n} stroke="#82c5e0" opacity=".36" stroke-dasharray="2 5" fill="none"/>
    {/each}
    {#each Array(60) as _,i}
      <path d={'M0 '+(-size*.393)+'v'+(i%5===0 ? size*.03 : size*.011)}
        stroke="#96d3ea" opacity={i%5===0 ? .8 : .3} stroke-width="1.6" transform={'rotate('+i*6+')'}/>
    {/each}
    <g stroke="#aecbdb" fill="none" opacity=".85">
      <path d={'M'+(-size*.413)+' 0h'+size*.826+'l-6 -4m6 4l-6 4'}/>
      <path d={'M0 '+size*.413+'v'+(-size*.826)+'l-4 6m4 -6l4 6'}/>
    </g>
    {#if !cover}
      <g fill="#e1f4ff" font-weight="600" font-size={font}>
        <text x={size*.431} y={font*.3}>x</text>
        <text x={font*.5} y={-size*.416}>y</text>
      </g>
    {/if}
  {/if}
  <circle {r} fill="none" stroke="#b5ecff" stroke-width={cover ? 4 : 2.4}/>
  <line x2={bx} y2={by} stroke="#f5fcff" stroke-width="1.5" stroke-dasharray="4 5"/>
  <circle r="4" fill="#fff" />
  <g transform={'translate('+bx+' '+by+')'}>
    {#if arrows}
      {#each vectors as item}
        <g transform={'rotate('+item.angle+')'} stroke={item.color} stroke-width={cover?6:3.5} stroke-linejoin="round" fill="none">
          <path d={arrowPath(item.length)}/>
          {#if !cover}
            <text transform={'translate('+item.length*.78+' '+(-font*.84)+') rotate('+(-item.angle)+')'}
              dy=".35em" text-anchor="middle" fill={item.color} font-size={font} font-weight="700"
              stroke="#153552" stroke-width="3" paint-order="stroke">{item.label}</text>
          {/if}
        </g>
      {/each}
    {/if}
    <circle r={ball} fill={'url(#'+id+'orb)'} stroke="#fff6e2" stroke-width={cover ? 3 : 1.8}/>
  </g>
</g>
