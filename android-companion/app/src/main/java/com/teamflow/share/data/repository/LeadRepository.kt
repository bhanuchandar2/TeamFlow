package com.teamflow.share.data.repository

import com.google.gson.Gson
import com.teamflow.share.data.api.TeamFlowApi
import com.teamflow.share.data.model.ApiErrorResponse
import com.teamflow.share.data.model.CreateLeadRequest
import com.teamflow.share.data.model.LeadDto
import com.teamflow.share.data.storage.TokenStorage

class UnauthorizedException(message: String) : Exception(message)

class LeadRepository(
    private val api: TeamFlowApi,
    private val tokenStorage: TokenStorage
) {
    private val gson = Gson()

    suspend fun findPotentialDuplicate(sharedUrl: String, creatorProfileUrl: String?): LeadDto? {
        return try {
            val urlQuery = sharedUrl.trim()
            if (urlQuery.isNotEmpty()) {
                val res = api.searchLeads(search = urlQuery, limit = 5)
                if (res.isSuccessful) {
                    val match = res.body()?.leads?.firstOrNull {
                        it.notes?.contains(urlQuery, ignoreCase = true) == true
                    }
                    if (match != null) return match
                }
            }
            if (!creatorProfileUrl.isNullOrBlank()) {
                val res = api.searchLeads(search = creatorProfileUrl.trim(), limit = 5)
                if (res.isSuccessful) {
                    val match = res.body()?.leads?.firstOrNull {
                        it.notes?.contains(creatorProfileUrl.trim(), ignoreCase = true) == true
                    }
                    if (match != null) return match
                }
            }
            null
        } catch (_: Exception) {
            null
        }
    }

    suspend fun createLead(request: CreateLeadRequest): Result<LeadDto> {
        return try {
            val response = api.createLead(request)
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!)
            } else {
                val msg = parseError(response.errorBody()?.string())
                    ?: "Failed to save lead (HTTP ${response.code()})."
                if (response.code() == 401) {
                    tokenStorage.clear()
                    Result.failure(UnauthorizedException(msg))
                } else {
                    Result.failure(IllegalStateException(msg))
                }
            }
        } catch (e: Exception) {
            Result.failure(IllegalStateException("Network error: ${e.localizedMessage ?: "Unable to reach server"}"))
        }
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
