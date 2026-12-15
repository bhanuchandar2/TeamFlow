package com.teamflow.share.parser

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class InstagramShareParserTest {

    @Test
    fun `parses instagram reel url and strips tracking params`() {
        val result = InstagramShareParser.parse(
            "https://www.instagram.com/reel/C9xAbCdEfGh/?igsh=MzRlODBiNWFlZA=="
        )
        assertTrue(result.isValid)
        assertEquals("https://www.instagram.com/reel/C9xAbCdEfGh/", result.sharedUrl)
        assertEquals(InstagramUrlType.REEL, result.urlType)
        assertNull(result.creatorProfileUrl)
        assertNull(result.suggestedUsername)
    }

    @Test
    fun `parses instagram profile url and extracts handle`() {
        val result = InstagramShareParser.parse(
            "Check out this profile: https://www.instagram.com/finedge_studio/?utm_source=ig_web_copy_link"
        )
        assertTrue(result.isValid)
        assertEquals("https://www.instagram.com/finedge_studio/", result.sharedUrl)
        assertEquals(InstagramUrlType.PROFILE, result.urlType)
        assertEquals("https://www.instagram.com/finedge_studio/", result.creatorProfileUrl)
        assertEquals("finedge_studio", result.suggestedUsername)
    }

    @Test
    fun `extracts explicit creator profile url when shared alongside reel`() {
        val result = InstagramShareParser.parse(
            "Reel: https://www.instagram.com/reel/ABC123/ Creator: https://www.instagram.com/rohan.dev/"
        )
        assertTrue(result.isValid)
        assertEquals("https://www.instagram.com/reel/ABC123/", result.sharedUrl)
        assertEquals(InstagramUrlType.REEL, result.urlType)
        assertEquals("https://www.instagram.com/rohan.dev/", result.creatorProfileUrl)
        assertEquals("rohan.dev", result.suggestedUsername)
    }

    @Test
    fun `rejects non-instagram url`() {
        val result = InstagramShareParser.parse("https://youtube.com/watch?v=12345")
        assertFalse(result.isValid)
        assertEquals("Shared link is not a valid Instagram URL.", result.errorMessage)
    }

    @Test
    fun `rejects empty or missing shared text`() {
        val result = InstagramShareParser.parse("   ")
        assertFalse(result.isValid)
        assertEquals("No shared text or URL was received.", result.errorMessage)
    }
}
