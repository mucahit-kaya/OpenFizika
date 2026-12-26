<script lang="ts">
  import { Heart } from '@lucide/svelte'
</script>

<footer lang="en" class="of-signature">
  <svg aria-hidden="true" focusable="false" viewBox="0 0 410 79" fill="none" stroke="currentColor"
    stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <g opacity=".66">
      <path d="M9 61h49l3 2h48m-81 4h13m7 0h19m11 1h16m-4 5h17m21-5h35m-45 3h8m166-4h54m12-1h23m-51 6h12m-5-11h64M147 62h123m-92 6h10m8 0h26m11-1h35m-17 5h7m101-24q5-4 8 0 4-6 10-6"/>
      <path d="M15 61v-7l6-4 6 4v7m0-4h8m18 4h18m-15-1v-8l6-4 6 4v8m66 1v-8l7-4 7 4v8m0-4 6-4 7 4v4M110 63h25M327 60v-8h8V42h6v18m1-8 9-5 7 5v8m0-4h7v4"/>
    </g>
    <!-- Galata Tower. The roof and finial share the centre of the round gallery. -->
    <path d="M44 5v5M32 29 44 10 56 29Q44 32 32 29Z"/>
    <path d="M34 30v7m20-7v7M32 37Q44 40 56 37L53 42Q44 44 35 42ZM35 42v19m18-19v19"/>
    <path d="M38 34v2m6-2v3m6-3v2M40 47v3m8-3v3m-7 11v-4a3 3 0 0 1 6 0v4"/>
    <!-- A shallow central dome above a drum and two descending pairs of half-domes. -->
    <path d="M101 23v4M101 19a2 2 0 1 0 2 2M87 39a14 12 0 0 1 28 0H87ZM87 39v5m28-5v5M87 44h28"/>
    <path d="M77 50a10 9 0 0 1 10-9m28 0a10 9 0 0 1 10 9M76 50h12m26 0h12"/>
    <path d="M83 51a8 7 0 0 0-8 7v3m52 0v-3a8 7 0 0 0-8-7M84 61V50h6a11 6 0 0 1 22 0h6v11M90 50h22M90 55v3m22-3v3m-14 3v-4a3 3 0 0 1 6 0v4"/>
    {#each [72, 130] as x}
      <g transform={'translate(' + x + ' 0)'}>
        <path d="M-1.6 61V25L0 13l1.6 12v36M-2 25h4M-3.1 32h6.2m-6.2 9h6.2"/>
      </g>
    {/each}
    <path d="M135 28q4-1 8 3 2-6 8-7m8 13q3-1 6 2 2-4 6-4m-1-21q4 0 7 4 2-5 8-6"/>
    <path d="M175 54h48l-8 7h-33l-7-7Zm9 0v-6h27v6m-22-6v-5h16v5m-7-5v-6m-10 14h1m6 0h1m7 0h1"/>
    <path d="M212 41h151m-121 19V16h5v44m71 0V16h5v44M216 40q18-4 26-21m5 0q34 37 71 0m5 0q10 16 31 21M232 31v10m23-14v14m9-8v8m10-4v4m18-4v4m10-8v8m9-14v14m21-11v11"/>
  </svg>
  <div>Made in Istanbul with <Heart aria-hidden="true" size={14} fill="currentColor" strokeWidth={1.4} /><span class="of-sr">love</span></div>
</footer>
