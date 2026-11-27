<template>
  <div class="surface-card flex h-full flex-col rounded-2xl border p-6 transition hover:shadow-theme-md">
    <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
      <IconBase :name="icon" :size="22" />
    </span>
    <h3 class="mt-5 text-base font-semibold text-heading">{{ title }}</h3>
    <p class="mt-2 flex-1 text-sm text-muted">{{ description }}</p>
    <ul v-if="bullets && bullets.length > 0" class="mt-4 space-y-1.5">
      <li v-for="b in bullets" :key="b" class="flex items-start gap-2 text-sm text-muted">
        <IconBase name="check" :size="15" class-name="mt-0.5 shrink-0 text-success-500" />
        {{ b }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import IconBase from '@/components/ui/IconBase.vue'

defineProps<{
  icon: string
  title: string
  description: string
  bullets?: string[]
}>()
</script>
