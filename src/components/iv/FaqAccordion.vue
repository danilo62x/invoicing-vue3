<template>
  <div class="divide-y divide-[color:var(--tx-border)] overflow-hidden rounded-2xl border border-themed surface-card">
    <div v-for="key in keys" :key="key">
      <button
        type="button"
        :aria-expanded="open === key"
        class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
        @click="open = open === key ? null : key"
      >
        <span class="text-sm font-medium text-heading">{{ t(`${prefix}.${key}.q`) }}</span>
        <IconBase
          name="chevron-down"
          :size="18"
          :class-name="`shrink-0 text-muted transition-transform ${open === key ? 'rotate-180' : ''}`"
        />
      </button>
      <p v-if="open === key" class="px-5 pb-5 text-sm text-muted">{{ t(`${prefix}.${key}.a`) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'

const props = withDefaults(
  defineProps<{
    keys: readonly string[]
    /** Prefixo das chaves de tradução, ex.: `faq` → `faq.nfe.q` / `faq.nfe.a`. */
    prefix?: string
  }>(),
  { prefix: 'faq' }
)

const { t } = useI18n()
const open = ref<string | null>(props.keys[0] ?? null)
</script>
