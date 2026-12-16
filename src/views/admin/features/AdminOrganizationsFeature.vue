<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminApi } from '@/lib/adminSession'

type Applicant = { id: number; fullName: string; email: string; google: boolean; createdAt: string }
type Organization = { id: number; orgName: string; contactName: string; email: string; status: string }
const pendingMembers = ref<Applicant[]>([])
const organizations = ref<Organization[]>([])
const message = ref('')
const error = ref('')
const loading = ref(false)

async function refresh() {
  const [members, orgs] = await Promise.all([
    adminApi<Applicant[]>('members/pending'),
    adminApi<Organization[]>('organizations'),
  ])
  pendingMembers.value = members
  organizations.value = orgs
}
async function run(action?: () => Promise<void>) {
  if (loading.value) return
  loading.value = true
  message.value = error.value = ''
  try {
    if (action) await action()
    await refresh()
  } catch (e) {
    const reason = e instanceof Error ? e.message : 'The API is unavailable.'
    error.value = reason + ' Refresh to check the current registration status.'
  } finally { loading.value = false }
}
function decide(group: 'members' | 'organizations', id: number, decision: 'approve' | 'reject', email: string) {
  if (!window.confirm((decision === 'approve' ? 'Approve ' : 'Reject ') + email + '?')) return
  void run(async () => {
    await adminApi(group + '/' + id + '/decision', { decision })
    message.value = email + (decision === 'approve' ? ' approved.' : ' rejected.')
  })
}
onMounted(() => run())
</script>

<template>
  <div class="space-y-6">
    <!-- FEEDBACK -->
    <div
      v-if="message"
      class="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
      role="status"
    >
      {{ message }}
    </div>

    <div
      v-if="error"
      class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
      role="alert"
    >
      {{ error }}
    </div>

    <!-- PERSONAL MEMBER APPROVALS -->
    <section class="card">
      <div class="section-heading">
        <div>
          <h2>Personal Member Registrations</h2>
          <p class="mt-1 text-sm text-gray-500">
            Review and approve new personal accounts before
            allowing members to log in.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <span class="pill">
            {{ pendingMembers.length }} pending
          </span>

          <button
            type="button"
            class="btn small"
            :disabled="loading"
            @click="run()"
          >
            {{ loading ? 'Refreshing...' : 'Refresh' }}
          </button>
        </div>
      </div>

      <div
        v-if="loading && pendingMembers.length === 0"
        class="empty-state"
      >
        Loading registrations...
      </div>

      <div
        v-for="member in pendingMembers"
        :key="member.id"
        class="admin-row"
      >
        <div class="row-main">
          <strong>{{ member.fullName }}</strong>
          <small>
            {{ member.google ? 'Google' : 'Email' }} · {{ member.email }}
          </small>
          <small>
            Applied {{ new Date(member.createdAt).toLocaleDateString('en-PH') }}
          </small>
        </div>

        <span class="status pending">
          Pending
        </span>

        <div class="row-actions">
          <button
            type="button"
            class="btn small primary"
            :disabled="loading || !!error"
            @click="decide('members', member.id, 'approve', member.email)"
          >
            Approve
          </button>

          <button
            type="button"
            class="btn small danger"
            :disabled="loading || !!error"
            @click="decide('members', member.id, 'reject', member.email)"
          >
            Reject
          </button>
        </div>
      </div>

      <div
        v-if="!loading && pendingMembers.length === 0 && !error"
        class="empty-state"
      >
        No pending personal member registrations.
      </div>
    </section>

    <!-- ORGANIZATION APPROVALS -->
    <section class="card">
      <div class="section-heading">
        <div>
          <h2>Organization Registrations</h2>
          <p class="mt-1 text-sm text-gray-500">
            Review and approve newly registered organizations.
          </p>
        </div>

        <span class="pill">
          {{ organizations.length }} total
        </span>
      </div>

      <div
        v-for="org in organizations"
        :key="org.id"
        class="admin-row"
      >
        <div class="row-main">
          <strong>{{ org.orgName }}</strong>
          <small>
            {{ org.contactName }} · {{ org.email }}
          </small>
        </div>

        <span
          class="status"
          :class="String(org.status).toLowerCase()"
        >
          {{ org.status }}
        </span>

        <div
          v-if="String(org.status).toLowerCase() === 'pending'"
          class="row-actions"
        >
          <button
            type="button"
            class="btn small primary"
            :disabled="loading || !!error"
            @click="decide('organizations', org.id, 'approve', org.email)"
          >
            Approve
          </button>

          <button
            type="button"
            class="btn small danger"
            :disabled="loading || !!error"
            @click="decide('organizations', org.id, 'reject', org.email)"
          >
            Reject
          </button>
        </div>
      </div>

      <div
        v-if="!loading && !error && !organizations.length"
        class="empty-state"
      >
        No organization registrations.
      </div>
    </section>
  </div>
</template>
