<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { finishGoogle, sessionKey } from '@/lib/memberApi'
import { clearSession } from '@/lib/adminSession'
const route = useRoute()
const router = useRouter()
const pending = ref<{fullName:string,email:string}>()
const error = ref('')
onMounted(async () => {
  try {
    if (route.query.callback) {
      const code = String(route.query.code || '')
      clearSession()
      await router.replace('/member-access')
      const result = await finishGoogle(code)
      if (!('token' in result)) { pending.value = result; return }
      sessionStorage.setItem(sessionKey, result.token)
    }
    await router.replace('/home')
  } catch (e) { error.value = e instanceof Error ? e.message : 'Sign-in failed.' }
})
</script>
<template>
  <main class="access">
    <header><strong>BanCSU</strong><RouterLink to="/login?type=member">Back to login</RouterLink></header>
    <p role="alert" v-if="error">{{ error }}</p>
    <p role="status" v-else-if="!pending">Opening your dashboard…</p>
    <section v-if="pending">
      <small>MEMBER REGISTRATION</small>
      <h1>Awaiting admin approval</h1>
      <h2>{{ pending.fullName }}</h2><p>{{ pending.email }}</p>
      <p>Your application is on file. Once approved, choose Continue with Google on the member login page.</p>
    </section>
  </main>
</template>
<style scoped>
.access{margin:8vh auto;width:min(92%,620px);padding:24px;color:var(--text);background:var(--surface);border-radius:20px}
header{display:flex;justify-content:space-between;margin-bottom:32px}
p,h2{overflow-wrap:anywhere}
</style>
