<script setup lang="ts">
import { useNotifications } from "~/composables/useNotifications";

const { notifications, remove } = useNotifications();
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <NotificationToast :notifications="notifications" :on-remove="remove" />
  <ModalDialog />
</template>
