import { ref } from 'vue'
import { defineStore } from 'pinia'

import { fetchCurrentUser } from '@/api/auth'
import { signOut } from '@/services/authService'

const HTTP_UNAUTHORIZED = 401

// Holds the signed-in user in memory only. Nothing is written to localStorage or sessionStorage.
export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const hasLoaded = ref(false)

  async function loadCurrentUser() {
    try {
      user.value = await fetchCurrentUser()
    } catch (error) {
      user.value = null
      if (error.response?.status !== HTTP_UNAUTHORIZED) {
        console.error('Could not load the current session.')
      }
    } finally {
      hasLoaded.value = true
    }
  }

  function setUser(signedInUser) {
    user.value = signedInUser
    hasLoaded.value = true
  }

  function clearUser() {
    user.value = null
  }

  async function logout() {
    try {
      await signOut()
    } finally {
      // Even if the request fails, forget the user here. The server session expires on its own.
      clearUser()
    }
  }

  return { user, hasLoaded, loadCurrentUser, setUser, clearUser, logout }
})
