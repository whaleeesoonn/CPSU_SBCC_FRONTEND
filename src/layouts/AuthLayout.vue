<script setup>
import { ShieldCheck } from '@lucide/vue'
</script>

<template>
  <div class="auth">
    <aside class="info">
      <div class="brand">
        <span class="logo"><ShieldCheck :size="22" aria-hidden="true" /></span>
        <div>
          <b>CCS Compliance Checker</b>
          <small>Central Philippines State University</small>
        </div>
      </div>
      <h2>Check your capstone web system against the CCS security baseline.</h2>
      <p class="mut">A pass means the system met the baseline when scanned.</p>
    </aside>

    <main class="card-area">
      <div class="auth-card">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(320px, 5fr) 7fr;
}

.info {
  background: var(--mint);
  border-right: 1px solid var(--line);
  padding: var(--s7) var(--s8);
  display: flex;
  flex-direction: column;
  gap: var(--s6);
}

.info h2 {
  font-size: 28px;
  line-height: 40px;
  font-weight: 600;
  max-width: 420px;
}

.brand {
  display: flex;
  gap: var(--s3);
  align-items: center;
}

.brand b {
  display: block;
}

.brand small {
  display: block;
  color: var(--mut);
  font-size: 13px;
  line-height: 16px;
}

.logo {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-btn);
  background: var(--w);
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  color: var(--g7);
}

.card-area {
  display: grid;
  place-items: center;
  padding: var(--s5);
}

.auth-card {
  width: var(--auth-card-width);
  max-width: 100%;
  background: var(--w);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: var(--s6) var(--s7);
}

@media (max-width: 960px) {
  .auth {
    grid-template-columns: 1fr;
  }

  .info {
    border-right: none;
    border-bottom: 1px solid var(--line);
    padding: var(--s5);
  }
}
</style>
