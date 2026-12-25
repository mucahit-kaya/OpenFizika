<script lang="ts">
  let { width, height }: { width: number; height: number } = $props()
  // Fixed coordinates keep every star still as the clock advances.
  const stars = Array.from({length: 131}, (_,i) => ({
    u: ((i+1)*.61803398875)%1, v: ((i+5)*.38107*Math.sqrt(i+5))%1,
    size: [.62,.86,.54,1,.6,1.3,.73][i%7], alpha: .32+.6*((i*.75488)%1)
  }))
</script>
<defs>
  <linearGradient id="lunar-air" x2="0" y2="1">
    <stop stop-color="#08152f"/><stop offset=".48" stop-color="#192b4d"/><stop offset=".77" stop-color="#34496b"/>
  </linearGradient>
  <radialGradient id="home-sea" cx=".28" cy=".29" r=".75">
    <stop stop-color="#b2ecf6"/><stop offset=".53" stop-color="#499de1"/><stop offset="1" stop-color="#20529c"/>
  </radialGradient>
  <radialGradient id="home-shadow" cx=".26" cy=".26" r=".78">
    <stop offset=".56" stop-color="#02142e" stop-opacity="0"/>
    <stop offset=".95" stop-color="#040f24" stop-opacity=".88"/>
    <stop offset="1" stop-color="#5897d5" stop-opacity=".65"/>
  </radialGradient>
  <clipPath id="home-disk"><circle r="49"/></clipPath>
  <linearGradient id="regolith" x2="0" y2="1">
    <stop stop-color="#acb6c8"/><stop offset="1" stop-color="#727c97"/>
  </linearGradient>
  <g id="crater">
    <path d="M-59 0Q-41-17 0-17T60-1Q35 13 0 14T-59 0" fill="#6c7693"/>
    <ellipse rx="53" ry="14" cy="-4" fill="#d4d8df"/>
    <ellipse rx="48" ry="11" cy="-4" fill="#434d6b"/>
    <path d="M-43 0Q-15-16 46-7Q52-1 32 4Q-4 12-43 0" fill="#8a94ac"/>
    <path d="M-36 3Q-7-8 43-2Q26 10-17 7Z" fill="#b9c3d2"/>
  </g>
  <g id="moonstone">
    <path d="M-2 0 47 5 61 2 22-4Z" fill="#353c5a" opacity=".8"/>
    <path d="M0 0 7-14 19-17 27-9 33 0Z" fill="#626982"/>
    <path d="M0 0 7-14 19-17 14-9 13-2Z" fill="#d0d5df"/>
    <path d="M14-9 19-17 27-9 33 0 22-2Z" fill="#414761"/>
  </g>
</defs>
<rect {width} {height} fill="url(#lunar-air)"/>
{#each stars as star}
  {#if Math.abs(star.u-.51)>.055}
    <circle cx={star.u*width} cy={star.v*height*.7} r={star.size} fill="#f3f7ff" opacity={star.alpha}/>
  {/if}
{/each}
<g transform={'translate('+width*(width < 400 ? .888 : .825)+' '+height*.207+') scale('+Math.min(width,height)/(width < 400 ? 630 : 530)+')'}>
  <circle r="52" fill="#72bdfc" opacity=".13"/>
  <g clip-path="url(#home-disk)">
    <circle r="49" fill="url(#home-sea)"/>
    <g transform="rotate(-16)">
      <path fill="#66bb9e" d="M-55-39-29-35-32-30-13-34-18-26-26-24-30-13-36-14-42-5-51-7Z M-47-2-36-7-30-2-19 0-16 6-20 12-23 13-24 19-33 26-40 41-47 20-41 8Z"/>
      <path fill="#9cc891" d="M-5-46 6-44 1-38-11-34-15-40Z M4-27 9-35 22-33 44-41 59-15 41-6 34-10 29-8 24-12 16-14 11-11 0-16-5-14-4-20Z M-3-10 6-14 25-6 28 3 35 6 24 15 21 24 10 32 5 22 3 11-8 7-11-2Z"/>
      <path fill="#ebd397" d="M-5-9 5-12 24-5 28 4 9 2 2 4-9 2Z M29-5l11 6-6 4Z"/>
      <path fill="#fff" opacity=".9" d="M-53-26Q-26-13-9-24L-16-17Q-32-10-53-20Z M-36-38Q-17-44 0-40L-4-36-19-33Z M-22 8Q-12 14-2 12T21 13Q7 14 2 17T-22 8 M-40 19Q-20 31 1 32T39 25Q26 38 3 36T-40 19 M5-29Q14-24 27-27T52-21L34-21 25-23Q13-19 5-29 M-29 40Q-11 46 27 39L0 57Z"/>
    </g>
    <circle r="49" fill="url(#home-shadow)"/>
    <path d="M-48-2A49 49 0 0 1 28-40" fill="none" stroke="#e1fbff" stroke-width="4"/>
  </g>
</g>
<svg {width} {height} viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true">
  <path fill="#7989a9" d="M0 317 126 282 214 304 235 297 257 300 288 315 314 309 344 317 405 280 444 272 480 280 556 253 640 223V390H0Z"/>
  <path fill="#adb9cc" d="M301 322 355 308 405 280 444 272 424 284 410 284 368 310Z"/>
  <path fill="#687695" d="M0 270 42 261 78 271 131 235 164 226 179 231 204 253 212 267 249 280 269 297 282 303 307 328 386 349H0Z"/>
  <path fill="#c6cedb" d="M0 270 42 261 78 271 131 235 164 226 148 246 135 255 92 299 84 289 38 306Z M152 276l26-44 26 21-14-6-4 14-21 17-39 49Z"/>
  <path fill="#4a5678" d="M164 226 179 231 204 253 190 247 169 257 143 296 130 297 149 264Z M213 268 249 280 269 297 207 286 192 306Z M0 325 138 312 185 299 260 316 301 336 370 345H0Z"/>
  <path fill="#b5bfd0" d="M316 355 391 322 419 311 454 293 488 289 518 269 541 250 572 243 592 235 640 232V393Z"/>
  <path fill="#535f7e" d="M359 350 459 309 507 300 553 260 572 243 592 235 640 232V381Z"/>
  <path fill="#737e98" d="M461 358 505 312 552 297 610 248 640 240V376Z"/>
  <path fill="#ccd2dd" d="M475 334 509 309 530 308 568 282 614 248 593 274 577 279 540 311Z"/>
  <path fill="url(#regolith)" d="M0 330Q86 319 198 331T430 335Q559 319 640 284V500H0Z"/>
  <path fill="#656f8a" d="M640 311 568 331 461 343 520 337 457 354 387 358 502 362 640 347Z M0 328Q135 341 218 339L155 346 265 349 171 356 0 351Z"/>
  <path fill="#c4cbd7" d="M14 376Q126 362 224 372L341 368 386 363 460 371 363 370 224 378Z"/>
  {#each [[185,358,.52],[401,349,.32],[532,392,1.24],[225,409,.76],[126,428,.41],[430,438,.45],[367,377,.24],[63,378,.97]] as [x,y,k]}
    <use href="#crater" transform={'translate('+x+' '+y+') scale('+k+' '+k*.78+')'}/>
  {/each}
  <path fill="#646e89" d="M0 400 148 448 202 447 355 473 469 455 566 425 640 421V500H0Z"/>
  <path fill="#a2aabf" d="M0 395 128 430 177 451 235 454 321 478 443 454 593 443 640 411V500H0Z"/>
  <path fill="#78839e" d="M0 439 155 465 226 461 293 481 365 476 417 468 512 463 595 448 640 450V500H0Z"/>
  <path fill="#59627e" d="M0 463 96 442 221 484 347 492 471 479 526 461 572 468 640 443V500H0Z"/>
  <use href="#crater" transform="translate(511 490) scale(1.49 1.24)"/>
  {#each [[104,395,.38],[159,437,.57],[182,441,.26],[209,469,1.1],[248,476,.39],[371,462,.29],[455,430,.52],[584,457,1.7],[559,460,.55],[612,384,.46],[537,367,.23],[111,487,2.1],[26,462,1.62]] as [x,y,k]}
    <use href="#moonstone" transform={'translate('+x+' '+y+') scale('+k+')'}/>
  {/each}
</svg>
