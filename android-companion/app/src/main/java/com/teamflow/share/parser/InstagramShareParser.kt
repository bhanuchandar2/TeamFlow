package com.teamflow.share.parser

import java.net.URI

enum class InstagramUrlType {
    REEL,
    PROFILE,
    POST,
    OTHER
}

data class ParsedInstagramShare(
    val isValid: Boolean,
    val sharedUrl: String = "",
    val urlType: InstagramUrlType = InstagramUrlType.OTHER,
    val creatorProfileUrl: String? = null,
    val suggestedUsername: String? = null,
    val rawText: String = "",
    val errorMessage: String? = null
)

object InstagramShareParser {
    private val URL_REGEX = Regex("""https?://[^\s<>"'()]+""", RegexOption.IGNORE_CASE)
    private val VALID_HOSTS = setOf("instagram.com", "www.instagram.com", "m.instagram.com", "instagr.am")
    private val RESERVED_SEGMENTS = setOf(
        "reel", "reels", "p", "tv", "stories", "explore", "accounts",
        "direct", "about", "legal", "privacy", "share", "s", "api"
    )
    private val USERNAME_REGEX = Regex("""^[A-Za-z0-9._]{1,30}$""")

    fun parse(sharedText: String?): ParsedInstagramShare {
        val raw = sharedText?.trim().orEmpty()
        if (raw.isEmpty()) {
            return ParsedInstagramShare(
                isValid = false,
                rawText = "",
                errorMessage = "No shared text or URL was received."
            )
        }

        val urls = URL_REGEX.findAll(raw)
            .map { it.value.trimEnd('.', ',', ';', ')', ']') }
            .toList()

        if (urls.isEmpty()) {
            return ParsedInstagramShare(
                isValid = false,
                rawText = raw,
                errorMessage = "No valid web URL found in the shared content."
            )
        }

        val instagramUrls = urls.mapNotNull { normalizeInstagramUrl(it) }
        if (instagramUrls.isEmpty()) {
            return ParsedInstagramShare(
                isValid = false,
                rawText = raw,
                errorMessage = "Shared link is not a valid Instagram URL."
            )
        }

        val primary = instagramUrls.first()
        val primaryType = classifyUrl(primary)

        // Only populate creatorProfileUrl if an explicit profile URL is present in the shared content.
        val explicitProfileUrl = when {
            primaryType == InstagramUrlType.PROFILE -> primary
            else -> instagramUrls.drop(1).firstOrNull { classifyUrl(it) == InstagramUrlType.PROFILE }
        }

        val suggestedUsername = explicitProfileUrl?.let { extractProfileUsername(it) }

        return ParsedInstagramShare(
            isValid = true,
            sharedUrl = primary,
            urlType = primaryType,
            creatorProfileUrl = explicitProfileUrl,
            suggestedUsername = suggestedUsername,
            rawText = raw
        )
    }

    fun isValidInstagramUrl(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        return normalizeInstagramUrl(url.trim()) != null
    }

    private fun normalizeInstagramUrl(rawUrl: String): String? {
        return try {
            val uri = URI(rawUrl)
            val host = uri.host?.lowercase() ?: return null
            if (host !in VALID_HOSTS) return null

            val scheme = uri.scheme?.lowercase()
            if (scheme != "https" && scheme != "http") return null

            val cleanPath = uri.path?.trimEnd('/')?.takeIf { it.isNotEmpty() } ?: ""
            if (cleanPath.isEmpty()) return null

            val normalizedHost = if (host == "instagr.am") "www.instagram.com" else host
            "https://$normalizedHost$cleanPath/"
        } catch (_: Exception) {
            null
        }
    }

    private fun classifyUrl(normalizedUrl: String): InstagramUrlType {
        val segments = pathSegments(normalizedUrl)
        if (segments.isEmpty()) return InstagramUrlType.OTHER
        val first = segments[0].lowercase()
        return when {
            first == "reel" || first == "reels" -> InstagramUrlType.REEL
            first == "p" || first == "tv" -> InstagramUrlType.POST
            first !in RESERVED_SEGMENTS && USERNAME_REGEX.matches(segments[0]) -> InstagramUrlType.PROFILE
            else -> InstagramUrlType.OTHER
        }
    }

    private fun extractProfileUsername(normalizedUrl: String): String? {
        val segments = pathSegments(normalizedUrl)
        if (segments.isEmpty()) return null
        val candidate = segments[0]
        if (candidate.lowercase() in RESERVED_SEGMENTS) return null
        return if (USERNAME_REGEX.matches(candidate)) candidate else null
    }

    private fun pathSegments(url: String): List<String> {
        return try {
            URI(url).path.orEmpty()
                .split('/')
                .filter { it.isNotBlank() }
        } catch (_: Exception) {
            emptyList()
        }
    }
}
