package com.teamflow.share.data.model

data class LoginRequest(
    val email: String,
    val password: String
)

data class UserDto(
    val _id: String,
    val name: String,
    val email: String,
    val role: String,
    val title: String? = null,
    val phone: String? = null,
    val isActive: Boolean = true
)

data class LoginResponse(
    val token: String,
    val user: UserDto
)

data class MeResponse(
    val user: UserDto
)
