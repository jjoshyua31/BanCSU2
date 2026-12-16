<script setup lang="ts">
import { useReview, money } from '@/lib/review'
const {items,busy,error,refresh} = useReview('requests')
</script>
<template>
      <p v-if="error" role="alert">{{ error }}</p>
      <button class="btn small" :disabled="busy" @click="refresh()">{{ busy ? 'Loading…' : 'Refresh' }}</button>


      <section class="card">
        <div class="section-heading">
          <div>
            <h2>Pending financial requests</h2>
            <p class="muted">
              Approve or reject deposit and withdrawal requests.
            </p>
          </div>

          <span class="pill">
            {{ items.filter(r => r.status === 'pending').length }} pending
          </span>
        </div>

        <div
          v-for="request in items"
          :key="request.id"
          class="admin-row"
        >
          <div class="row-main">
            <strong>
              {{ request.kind }} · {{ money(request.amount) }}
            </strong>

            <small>
              {{ request.holder }} · {{ new Date(request.createdAt).toLocaleString() }}
            </small>
          </div>

          <span
            class="status"
            :class="request.status.toLowerCase()"
          >
            {{ request.status }}
          </span>

          <div
            v-if="request.status === 'pending'"
            class="row-actions"
          >
            <button
              class="btn small primary"
              :disabled="busy || !!error" @click="refresh(request, 'approve')"
            >
              Approve
            </button>

            <button
              class="btn small danger"
              :disabled="busy || !!error" @click="refresh(request, 'reject')"
            >
              Reject
            </button>
          </div>
        </div>

        <div v-if="!items.length" class="empty-state">
          No requests waiting for review.
        </div>
      </section>

</template>
