<script lang="ts">
  let { width, height }: { width: number; height: number } = $props()
  const trees = [
    [0,480,132],[28,480,119],[48,478,85],[65,473,103],[90,472,78],[110,471,53],
    [134,475,74],[152,479,44],[176,477,37],[195,486,40],[213,484,25],
    [447,490,49],[465,481,36],[489,481,57],[514,477,83],[537,469,69],[560,474,125],
    [587,462,92],[611,481,157],[629,470,105],[642,468,113],
  ]
  const forest = Array.from({length: 118}, (_,i) => {
    const x = i * 5.5
    const k = Math.abs(x-307)/320
    return `translate(${x} ${383-58*k*k}) scale(${(.04+k*.13) * (1+.4*Math.sin(i*17.4))})`
  })
</script>

<defs>
  <linearGradient id="earth-air" x2="0" y2="1">
    <stop stop-color="#81c6f4"/><stop offset="0.55" stop-color="#d9f3fa"/>
    <stop offset=".78" stop-color="#fff5d5"/>
  </linearGradient>
  <radialGradient id="earth-light">
    <stop stop-color="#fffdec" stop-opacity=".85"/><stop offset=".46" stop-color="#fffae3" stop-opacity=".31"/>
    <stop offset="1" stop-color="#fff7da" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="earth-water" x2="0" y2="1">
    <stop stop-color="#aedfdc"/><stop offset=".75" stop-color="#66b9c9"/>
  </linearGradient>
  <linearGradient id="earth-range" x2="0" y2="1">
    <stop stop-color="#6497bd"/><stop offset="1" stop-color="#b2d8d8"/>
  </linearGradient>
  <path id="fir" d="M0 -100 -5 -84 -3 -85 -9 -73 -5 -74 -13 -60 -7 -62 -16 -46 -10 -48 -20 -30 -13 -32 -23 -14 -15 -16 -27 -1 -2 -5 -2 1 2 1 2 -5 26 -1 16 -14 22 -13 12 -32 18 -30 9 -49 15 -47 7 -62 12 -61 5 -74 9 -73 3 -85 5 -84Z"/>
</defs>
<rect {width} {height} fill="url(#earth-air)" />
<g transform={'translate(' + width*(width < 400 ? .888 : .832) + ' ' + height*.185 + ') scale(' + Math.min(width,height)/500 + ')'}>
  <circle r="150" fill="url(#earth-light)"/><circle r="42" fill="#ffffed" opacity=".21"/>
  <circle r="32" fill="#fff9d6"/>
</g>
<svg {width} {height} viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true">
  <!-- Staggered cloud banks keep the drop corridor clear. -->
  <g fill="#fff" opacity=".76">
    <path d="M-20 132h30q7-17 30-16 5-11 20-10 5-24 31-23 23 0 31 24 24-5 30 12 23-5 38 13h34q5 0 6 4H-20Z"/>
    <path d="M130 148h88q8-11 21-8 9 1 15 8h12l6 3H127Z" opacity=".67"/>
    <path d="M418 173h29q15-13 28-10 7-14 25-12 9 0 16 7 11-27 39-27 27-1 35 23 24-3 31 10h28v12H415Z"/>
    <path d="M379 184h107l-5 3H367Z M46 188h63q19-15 38 0h18l10 4H30Z" opacity=".73"/>
  </g>
  <!-- Distant sky, broken snow line and sunlit faces. -->
  <path fill="#b4d7e4" d="M0 241l57-31 50 42 48 10 45-18 25 3 48 30 25-13 43 23 59-52 35 10 40-28 68 60 41-28 57-21v178H0Z"/>
  <path fill="#dff1f4" d="m348 282 52-47 35 10 40-28 37 32-37-22-13 19-4-7-22 14-37-11-3 10-12-1Z"/>
  <path fill="url(#earth-range)" d="M0 252 58 219 85 231 111 210 128 216 181 162 215 198 223 214 245 223 277 263 290 267 322 301 340 297 375 325V394H0Z"/>
  <path fill="#82b3ce" d="M181 162 189 203 174 227 174 243 131 293 215 261 219 270 263 285 316 311 277 263 245 223 223 214 215 198Z"/>
  <path fill="#effaff" d="m110 233 71-71 34 36 8 16 22 9 29 36-32-24-11 0-19-20-4 9-18-29-9 24-7-20-18 23-5-4-23 27 9-23Z"/>
  <path fill="#c6e2ec" d="m181 162-7 37-18 23 1-13-20 13-27 11Z M174 199l7 20 9-24-9-13Z"/>
  <path fill="#78a8c6" d="m265 371 60-51 26-10 52-53 34-13 22-27 18 5 31-28 29 26 18 10 21 24 43-34 25-16v180Z"/>
  <path fill="#97c6d6" d="m508 194 2 28-8 3-3 24 14 12-1 15 42 24 59-17-37-29-21-24-18-10Z"/>
  <path fill="#ecf8fa" d="m435 247 24-30 18 5 31-28 29 26 18 10 21 24-26-16-9 1-20-16-11-4-8 16-9-5-12 17-11-8-7 12-4-20Z"/>
  <path fill="#bcdfe8" d="m481 247 12-17 9 5 6-41-31 28-18-5 10 12Z"/>
  <path fill="#5793a7" d="M0 238 Q92 257 145 305L195 318 264 349 376 371 356 390H0Z"/>
  <path fill="#639fa6" d="M640 248 591 271Q571 294 517 301T426 339Q390 351 299 368L252 389H640Z"/>
  <path fill="#92c6b6" d="M182 357 256 354 328 364 Q418 357 447 343L505 332 556 386H160Z"/>
  <path fill="#498990" d="M0 280Q108 304 164 331T300 381H0Z"/>
  <path fill="#3c8586" d="M640 290Q581 303 534 335T382 381H640Z"/>
  <g fill="#377b7a">
    {#each forest as transform}
      <use href="#fir" {transform} />
    {/each}
  </g>
  <path fill="#377b7a" d="M0 321 Q294 445 640 318V397H0Z"/>
  <path fill="url(#earth-water)" d="M0 385Q210 377 313 380L640 383V500H0Z"/>
  <path fill="#eaf7eb" opacity=".75" d="m185 389 200-4 58 2-88 3Z M318 396l188-2-29 3Z M198 402h104l-66 3Z M393 410h100l-8 2H390Z M325 417l110-1-58 3Z M225 433l82-2 12 2Z M310 451h70l-14 2Z"/>
  <path fill="#519580" d="M0 348 108 364 231 395 260 400 195 403 0 403Z M640 352 510 371 417 402 385 407 513 407 640 404Z"/>
  <path fill="#7ab896" d="M0 366Q194 419 286 420L253 436H0Z M640 393Q494 423 361 445L640 451Z"/>
  <path fill="#40816e" d="M0 384Q142 397 277 457L357 466 640 409V500H0Z"/>
  <g fill="#275f5d">
    {#each trees as [x,y,size]}
      <use href="#fir" transform={'translate('+x+' '+y+') scale('+size/100+')'} />
    {/each}
  </g>
  <path fill="#549271" d="M0 441Q74 465 150 462T329 478Q473 462 510 470T640 437V500H0Z"/>
  <path fill="#84b96b" d="M0 469Q124 457 242 481T498 483Q564 472 640 480V500H0Z"/>
  <path fill="#c4d985" d="M0 493Q105 476 254 492T485 494Q590 481 640 485V500H0Z"/>
  <g fill="#204e50">
    {#each [[3,175],[35,122],[84,84],[129,104],[151,72],[184,52],[497,43],[526,78],[573,118],[606,84],[632,187]] as [x,size]}
      <use href="#fir" transform={'translate('+x+' 503) scale('+size/100+')'} />
    {/each}
  </g>
</svg>
