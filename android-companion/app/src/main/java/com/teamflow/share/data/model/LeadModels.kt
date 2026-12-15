package com.teamflow.share.data.model

data class CreateLeadRequest(
    val contactName: String,
    val companyName: String = "",
    val email: String = "",
    val phone: String = "",
    val businessType: String = "",
    val source: String = "Instagram",
    val serviceRequested: String = "",
    val estimatedBudget: Double = 0.0,
    val status: String = "New Lead",
    val notes: String = "",
    val forceCreate: Boolean = false
)

data class LeadDto(
    val _id: String,
    val leadId: String,
    val contactName: String,
    val companyName: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val source: String? = null,
    val status: String? = null,
    val notes: String? = null
)

data class LeadsListResponse(
    val leads: List<LeadDto> = emptyList(),
    val total: Int = 0
)

data class ApiErrorResponse(
    val message: String? = null
)
