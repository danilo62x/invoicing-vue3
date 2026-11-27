<template>
  <Badge color="brand" variant="soft" icon="refresh-cw">{{ t(`cycles.${cycle}`) }}</Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'
import type { Cycle } from '@/data/types'

defineProps<{ cycle: Cycle }>()

const { t } = useI18n()
</script>
