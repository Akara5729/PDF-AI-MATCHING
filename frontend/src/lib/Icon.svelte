<script lang="ts">
  import { icons } from './icons';

  export let name: keyof typeof icons;
  export let className: string = 'w-6 h-6';
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  fill="none"
  viewBox="0 0 24 24"
  stroke-width="1.5"
  stroke="currentColor"
  class={className}
>
  <path stroke-linecap="round" stroke-linejoin="round" d={icons[name]} />
</svg>
