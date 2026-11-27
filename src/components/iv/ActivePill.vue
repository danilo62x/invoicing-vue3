<template>
  <Badge :color="active ? 'success' : 'gray'" dot>
    {{ t(active ? 'recurring.active' : 'recurring.paused') }}
  </Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'

defineProps<{ active: boolean }>()

const { t } = useI18n()
</script>
