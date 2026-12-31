<template>
  <div class="ress-snel" data-veld="snel"><v-btn color="primary" prepend-icon="mdi-flash" @click="open">Snel instellen</v-btn>
    <span>Kies je omvormers en aansluiting; RESS vult de vermogens in.</span></div>
</template>
<script>
export default { methods: { open() { window.dispatchEvent(new CustomEvent('ress-open', { detail: 'omvormers' })); } } };
</script>
<style scoped>
.ress-snel { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; } .ress-snel > span { font-size: 12px; opacity: .75; flex: 1 1 180px; }
</style>
