package com.teamflow.share.data.api

import com.teamflow.share.data.model.LeadDto
import com.teamflow.share.data.model.LeadsListResponse
import com.teamflow.share.data.model.CreateLeadRequest
import com.teamflow.share.data.model.LoginRequest
import com.teamflow.share.data.model.LoginResponse
import com.teamflow.share.data.model.MeResponse
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

interface TeamFlowApi {

    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<LoginResponse>

    @GET("auth/me")
    suspend fun getMe(): Response<MeResponse>

    @GET("leads")
    suspend fun searchLeads(
        @Query("search") search: String? = null,
        @Query("limit") limit: Int = 20
    ): Response<LeadsListResponse>

    @POST("leads")
    suspend fun createLead(@Body request: CreateLeadRequest): Response<LeadDto>
}
