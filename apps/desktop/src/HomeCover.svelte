<script lang="ts">
  import Mars from './landscapes/Mars.svelte'
  import Incline from './motion/Incline.svelte'
  import Orbit from './motion/Orbit.svelte'
  import Track from './motion/Track.svelte'
  import Earth from './landscapes/Earth.svelte'
  import Moon from './landscapes/Moon.svelte'
  import type { EntryId } from './home'

  let { kind, compact = false }: { kind: EntryId; compact?: boolean } = $props()
  const id = $props.id()
  const isFall = $derived(kind === 'free-fall')
  const H = $derived(compact ? 388 : 324)
  const r = $derived(compact ? 36 : 25)
  const y = $derived(H * .5022)
  const mount = $derived(.12 * H)
  const L = $derived(.62 * H)
  const angle = 37 * Math.PI / 180
  const X = (a: number) => 320 + L * Math.sin(a)
  const Y = (a: number) => mount + L * Math.cos(a)
  const ink = '#f7f6ec'
</script>

<svg class="of-illustration" viewBox={'0 0 640 ' + H} preserveAspectRatio="xMidYMid slice"
  aria-hidden="true" pointer-events="none">
  <defs>
    <radialGradient id={id+'-blue'} cx=".29" cy=".2" r=".82">
      <stop stop-color="#b6e4ff"/><stop offset=".35" stop-color="#369bff"/><stop offset=".77" stop-color="#1760e5"/><stop offset="1" stop-color="#083995"/>
    </radialGradient>
    <radialGradient id={id+'-gold'} cx=".31" cy=".2" r=".85">
      <stop stop-color="#fffad5"/><stop offset=".34" stop-color="#ffdc74"/><stop offset=".72" stop-color="#f6a125"/><stop offset="1" stop-color="#b4530a"/>
    </radialGradient>
    <linearGradient id={id+'-metal'} x2="0" y2="1">
      <stop stop-color="#fffffe"/><stop offset=".5" stop-color="#d7e5f5"/><stop offset="1" stop-color="#7291b4"/>
    </linearGradient>
  </defs>
  {#if isFall}
    <Earth width={640} height={H} />
    <ellipse cx="320" cy={H*.949} rx={r*1.17} ry={r*.19} fill="#143a44" opacity=".17" />
    {#each [.12, .13, .159, .208, .277, .365] as offset, i}
      <circle cx="320" cy={H * offset} r={r*(.17+.035*i)} fill="#0c58af" stroke="#fff"
        stroke-width="1.5" opacity={.24+i*.115} />
    {/each}
    <g transform={'translate('+(320+r*1.85)+' '+(y-r*.4)+')'} stroke-linecap="round" fill="none" stroke-linejoin="round">
      {#each ['#f3ffff','#0d577a'] as col,i}
        <path d="M0 -16 V34 M-11 23 L0 35 11 23" stroke={col} stroke-width={(i?4.8:8)*(compact?1.4:1)}/>
      {/each}
    </g>
    <g transform={'translate(320 '+y+')'}>
      <circle {r} fill={'url(#'+id+'-blue)'} stroke="white" stroke-width={compact?5:3.5}/>
      <ellipse cx={-.3*r} cy={-.39*r} rx={.19*r} ry={.125*r} fill="#fff" opacity=".66" transform="rotate(-25)"/>
    </g>
  {:else if kind === 'ramp'}
    <Incline width={640} height={H} angle={24} progress={.38} cover/>
  {:else if kind === 'circle'}
    <Orbit width={640} height={H} x={2} y={1.5} radius={2.5} vx={-1.5} vy={2} cover/>
  {:else if kind === 'projectile'}
    <Mars width={640} height={H}/>
    <g transform={'translate(0 '+(H-324)/2+')'}>
      <path d="M80 260Q320 -112 560 260" stroke="#fffbef" stroke-width="10" fill="none" opacity=".8"/>
      <path d="M80 260Q320 -112 560 260" stroke="#163958" stroke-width="4" stroke-dasharray="10 10" fill="none"/>
      {#each [0,.125,.25,.375,.5] as p,i}
        <circle cx={80+480*p} cy={260-744*p*(1-p)} r={6+i*2} fill="#1267c7" stroke="#fff" stroke-width="2" opacity={.4+i*.13}/>
      {/each}
      <circle cx="380" cy="85.625" {r} fill={'url(#'+id+'-blue)'} stroke="#fff" stroke-width="4"/>
    </g>
  {:else if kind === 'spring'}
    <g transform={'translate(0 '+(H-324)/2+')'}><Track x={.22} cover/></g>
  {:else}
    <Moon width={640} height={H} />
    <path d={'M '+X(-angle)+' '+Y(-angle)+' A '+L+' '+L+' 0 0 0 '+X(angle)+' '+Y(angle)}
      fill="none" stroke={ink} stroke-width={compact?4:2.6} stroke-dasharray="7 8" stroke-linecap="round" opacity=".82"/>
    <path d={'M320 '+mount+'v'+L} stroke={ink} stroke-width={compact?3:2} stroke-dasharray="6 7" opacity=".5"/>
    <circle cx={X(-angle)} cy={Y(-angle)} r={compact?8:5} fill={ink}/>
    <circle cx={X(angle)} cy={Y(angle)} r={compact?8:5} fill={ink}/>
    <path d={'M320 '+mount+' v70 A70 70 0 0 0 '+(320+70*Math.sin(angle))+' '+(mount+70*Math.cos(angle))+'Z'}
      fill="#ffd47a" fill-opacity=".12" stroke="#ffd47a" stroke-width="2.5"/>
    <line x1="320" y1={mount} x2={X(angle)} y2={Y(angle)} stroke={ink} stroke-width={compact?6:3.8}/>
    <g transform={'translate(320 '+mount+')'}>
      <path d="M-19 -12H19L10 6Q0 19 -10 6Z" fill={'url(#'+id+'-metal)'} stroke="#455d76" stroke-width="2"/>
      <rect x="-55" y="-23" rx="5" width="110" height="15" fill={'url(#'+id+'-metal)'} stroke="#455d76" stroke-width="2"/>
      <circle r="5" fill="#365576" stroke="#f4f6f8" stroke-width="1.5"/>
    </g>
    <circle cx={X(angle)} cy={Y(angle)} r={r*1.12} fill={'url(#'+id+'-gold)'} stroke="#fff5cd" stroke-width={compact?4:2.8}/>
  {/if}
</svg>
