<template>
  <div class="surface-card rounded-2xl border p-5 text-center">
    <img
      :src="ivImage(seed, 200, 200)"
      :alt="t(`team.${memberKey}.name`)"
      class="mx-auto h-20 w-20 rounded-full object-cover"
      loading="lazy"
    />
    <h3 class="mt-4 text-sm font-semibold text-heading">{{ t(`team.${memberKey}.name`) }}</h3>
    <p class="text-xs text-brand-600 dark:text-brand-400">{{ t(`team.${memberKey}.role`) }}</p>
    <p class="mt-2 text-xs text-muted">{{ t(`team.${memberKey}.bio`) }}</p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ivImage } from '@/data/mock'

defineProps<{
  memberKey: string
  seed: string
}>()

const { t } = useI18n()
</script>
