<template>
  <PageHeader
    :title="t('settings.title')"
    :subtitle="t('settings.subtitle')"
    :crumbs="[
      { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
      { label: t('settings.title') },
    ]"
  />
  <div class="surface-card rounded-2xl border p-5 md:p-6">
    <Tabs v-model="tab" :tabs="tabs">
      <template #default="{ index }">
        <!-- Perfil -->
        <form v-if="index === 0" class="max-w-lg space-y-4" @submit.prevent="saveProfile">
          <h3 class="font-semibold text-heading">{{ t('settings.profile.title') }}</h3>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.name') }}</label>
            <input v-model="name" :class="input" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.email') }}</label>
            <input v-model="email" type="email" :class="input" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.profile.role') }}</label>
            <input :value="auth.user?.role ?? ''" disabled :class="`${input} opacity-60`" />
          </div>
          <button type="submit" :class="primaryBtn">{{ t('common.save') }}</button>
        </form>

        <!-- Empresa -->
        <form v-else-if="index === 1" class="max-w-2xl space-y-4" @submit.prevent="saveCompany">
          <h3 class="font-semibold text-heading">{{ t('settings.company.title') }}</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.company.name') }}</label>
              <input v-model="form.name" :class="input" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.company.legalName') }}
              </label>
              <input v-model="form.legalName" :class="input" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.company.taxId') }}</label>
              <input v-model="form.taxId" :class="input" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.company.logoText') }}
              </label>
              <input
                :maxlength="3"
                :value="form.logoText"
                :class="input"
                @input="form.logoText = ($event.target as HTMLInputElement).value.toUpperCase()"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.company.email') }}</label>
              <input v-model="form.email" type="email" :class="input" />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.company.phone') }}</label>
              <input v-model="form.phone" :class="input" />
            </div>
            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.company.address') }}
              </label>
              <input v-model="form.address" :class="input" />
            </div>
          </div>
          <button type="submit" :class="primaryBtn">{{ t('common.save') }}</button>
        </form>

        <!-- Numeração -->
        <form v-else-if="index === 2" class="max-w-lg space-y-4" @submit.prevent="saveNumbering">
          <h3 class="font-semibold text-heading">{{ t('settings.numbering.title') }}</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.numbering.prefix') }}
              </label>
              <input
                :value="form.invoicePrefix"
                :class="input"
                @input="form.invoicePrefix = ($event.target as HTMLInputElement).value.toUpperCase()"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.numbering.nextNumber') }}
              </label>
              <input
                type="number"
                :min="1"
                :value="form.nextNumber"
                :class="input"
                @input="form.nextNumber = Math.max(1, Number(($event.target as HTMLInputElement).value) || 1)"
              />
            </div>
          </div>
          <div class="rounded-xl border border-dashed border-themed p-4">
            <p class="text-xs text-muted">{{ t('settings.numbering.preview') }}</p>
            <p class="mt-1 text-lg font-bold text-heading">{{ nextInvoiceNumber(form) }}</p>
          </div>
          <p class="text-xs text-muted">{{ t('settings.numbering.hint') }}</p>
          <button type="submit" :class="primaryBtn">{{ t('common.save') }}</button>
        </form>

        <!-- Padrões -->
        <form v-else-if="index === 3" class="max-w-lg space-y-4" @submit.prevent="saveDefaults">
          <h3 class="font-semibold text-heading">{{ t('settings.defaults.title') }}</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.defaults.taxRate') }}
              </label>
              <input
                type="number"
                :min="0"
                :max="100"
                :step="0.5"
                :value="form.defaultTaxRate"
                :class="input"
                @input="
                  form.defaultTaxRate = Math.min(
                    100,
                    Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)
                  )
                "
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('settings.defaults.termDays') }}
              </label>
              <input
                type="number"
                :min="0"
                :max="180"
                :value="form.defaultTermDays"
                :class="input"
                @input="form.defaultTermDays = Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)"
              />
            </div>
          </div>
          <p class="text-xs text-muted">{{ t('settings.defaults.hint') }}</p>
          <button type="submit" :class="primaryBtn">{{ t('common.save') }}</button>
        </form>

        <!-- Preferências -->
        <div v-else class="max-w-lg space-y-1">
          <h3 class="mb-4 font-semibold text-heading">{{ t('settings.preferences.title') }}</h3>

          <div class="flex items-center justify-between border-b border-themed py-4">
            <div class="pr-4">
              <p class="text-sm font-medium text-heading">{{ t('settings.preferences.darkMode') }}</p>
              <p class="text-xs text-muted">{{ t('settings.preferences.darkModeDesc') }}</p>
            </div>
            <SwitchToggle :model-value="ui.darkMode" @update:model-value="ui.setDarkMode($event)" />
          </div>

          <div class="flex items-center justify-between border-b border-themed py-4">
            <div class="pr-4">
              <p class="text-sm font-medium text-heading">{{ t('settings.preferences.language') }}</p>
              <p class="text-xs text-muted">{{ t('settings.preferences.languageDesc') }}</p>
            </div>
            <select
              :value="locale"
              class="h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring"
              @change="onLanguage(($event.target as HTMLSelectElement).value as LanguageCode)"
            >
              <option v-for="lang in LANGUAGES" :key="lang.code" :value="lang.code">{{ lang.label }}</option>
            </select>
          </div>

          <div class="flex items-center justify-between py-4">
            <div class="pr-4">
              <p class="text-sm font-medium text-heading">{{ t('settings.preferences.resetData') }}</p>
              <p class="text-xs text-muted">{{ t('settings.preferences.resetDataDesc') }}</p>
            </div>
            <button
              type="button"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              @click="onReset"
            >
              <IconBase name="refresh-cw" :size="16" />
              {{ t('settings.preferences.resetButton') }}
            </button>
          </div>
        </div>
      </template>
    </Tabs>
  </div>
  <p class="mt-4 inline-flex items-center gap-2 text-xs text-muted">
    <IconBase name="info" :size="14" /> {{ t('auth.demoHint') }}
  </p>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useBillingStore } from '@/stores/billing'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import IconBase from '@/components/ui/IconBase.vue'
import { LANGUAGES, setLanguage, type LanguageCode } from '@/i18n'
import { nextInvoiceNumber } from '@/data/query'
import type { CompanyProfile } from '@/data/types'

const { t, locale } = useI18n()
usePageTitle(() => t('settings.title'))

const auth = useAuthStore()
const ui = useUiStore()
const billing = useBillingStore()

const tab = ref(0)
const name = ref(auth.user?.name ?? '')
const email = ref(auth.user?.email ?? '')
const form = ref<CompanyProfile>({ ...billing.company })

const input = 'h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body focus-ring'
const primaryBtn =
  'h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600'

const tabs = computed(() => [
  { label: t('settings.tabs.profile'), icon: 'user' },
  { label: t('settings.tabs.company'), icon: 'store' },
  { label: t('settings.tabs.numbering'), icon: 'barcode' },
  { label: t('settings.tabs.defaults'), icon: 'percent' },
  { label: t('settings.tabs.preferences'), icon: 'settings' },
])

function saveProfile() {
  auth.updateProfile({ name: name.value, email: email.value })
  ui.notifySuccess(t('settings.profile.saved'))
}

function saveCompany() {
  billing.updateCompany({
    name: form.value.name,
    legalName: form.value.legalName,
    taxId: form.value.taxId,
    address: form.value.address,
    email: form.value.email,
    phone: form.value.phone,
    logoText: form.value.logoText,
  })
  ui.notifySuccess(t('settings.company.saved'))
}

function saveNumbering() {
  billing.updateCompany({ invoicePrefix: form.value.invoicePrefix, nextNumber: form.value.nextNumber })
  ui.notifySuccess(t('settings.numbering.saved'))
}

function saveDefaults() {
  billing.updateCompany({
    defaultTaxRate: form.value.defaultTaxRate,
    defaultTermDays: form.value.defaultTermDays,
  })
  ui.notifySuccess(t('settings.defaults.saved'))
}

function onLanguage(code: LanguageCode) {
  setLanguage(code)
  ui.notifySuccess(t('settings.saved'))
}

function onReset() {
  billing.reset()
  form.value = { ...billing.company }
  ui.notifySuccess(t('settings.preferences.resetDone'))
}
</script>
