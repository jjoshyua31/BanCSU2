<script setup lang="ts">
import { ref } from 'vue'
import { beginGoogle } from '@/lib/memberApi'
const props = defineProps<{ intent: 'login' | 'register' }>()
const busy = ref(false)
const error = ref('')
async function start() {
  busy.value = true
  error.value = ''
  try { await beginGoogle(props.intent) }
  catch (e) {
    busy.value = false
    error.value = e instanceof Error ? e.message : 'Google is unavailable.'
  }
}
</script>
<template>
  <button class="google-entry" type="button" :disabled="busy" @click="start">
    {{ busy ? 'Opening Google…' : 'Continue with Google' }}
  </button>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
<style scoped>
.google-entry{display:block;margin:12px 0 22px;width:100%;background:white;border:1px solid #747775;color:#1f1f1f;font:500 15px system-ui;border-radius:24px;padding:12px;cursor:pointer}
.google-entry:hover{background:#f1f6ff}
</style>
