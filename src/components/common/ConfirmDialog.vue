<script setup>
import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'

defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Confirm' },
  loading: { type: Boolean, default: false },
})

defineEmits(['confirm', 'cancel'])
</script>

<template>
  <Card :title="title" class="confirm-box" role="alertdialog" aria-modal="false">
    <p class="mut">{{ message }}</p>
    <div class="confirm-actions">
      <Button variant="outline" :disabled="loading" @click="$emit('cancel')">Cancel</Button>
      <Button :loading="loading" loading-label="Working..." @click="$emit('confirm')">
        {{ confirmLabel }}
      </Button>
    </div>
  </Card>
</template>

<style scoped>
.confirm-box {
  border-color: var(--g7);
}

.confirm-actions {
  display: flex;
  gap: var(--s3);
  margin-top: var(--s4);
  flex-wrap: wrap;
}
</style>
