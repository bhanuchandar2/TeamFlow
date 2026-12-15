package com.teamflow.share.data.repository

import com.google.gson.Gson
import com.teamflow.share.data.api.TeamFlowApi
import com.teamflow.share.data.model.ApiErrorResponse
import com.teamflow.share.data.model.LoginRequest
import com.teamflow.share.data.model.UserDto
import com.teamflow.share.data.storage.TokenStorage

class AuthRepository(
    private val api: TeamFlowApi,
    private val tokenStorage: TokenStorage
) {
    private val gson = Gson()

    suspend fun login(email: String, password: String): Result<UserDto> {
        return try {
            val response = api.login(LoginRequest(email.trim(), password))
            if (response.isSuccessful && response.body() != null) {
                val body = response.body()!!
                tokenStorage.saveSession(body.token, body.user)
                Result.success(body.user)
            } else {
                val msg = parseError(response.errorBody()?.string())
                    ?: "Login failed (HTTP ${response.code()})."
                Result.failure(IllegalStateException(msg))
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException("Network error: ${e.localizedMessage ?: "Unable to reach server"}"))
        }
    }

    suspend fun verifySession(): Result<UserDto> {
        if (!tokenStorage.isLoggedIn()) {
            return Result.failure(IllegalStateException("Not signed in."))
        }
        return try {
            val response = api.getMe()
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!.user)
            } else {
                if (response.code() == 401 || response.code() == 403) {
                    tokenStorage.clear()
                }
                val msg = parseError(response.errorBody()?.string())
                    ?: "Session expired. Please sign in again."
                Result.failure(IllegalStateException(msg))
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException("Network error: ${e.localizedMessage ?: "Unable to reach server"}"))
        }
    }

    fun logout() {
        tokenStorage.clear()
    }

    private fun parseError(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        return try {
            gson.fromJson(raw, ApiErrorResponse::class.java)?.message
        } catch (_: Exception) {
            null
        }
    }
}
