package com.teamflow.share.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ArrayAdapter
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.teamflow.share.R
import com.teamflow.share.data.api.ApiClient
import com.teamflow.share.data.model.CreateLeadRequest
import com.teamflow.share.data.repository.AuthRepository
import com.teamflow.share.data.repository.LeadRepository
import com.teamflow.share.data.repository.UnauthorizedException
import com.teamflow.share.data.storage.TokenStorage
import com.teamflow.share.databinding.ActivityShareReceiverBinding
import com.teamflow.share.parser.InstagramShareParser
import com.teamflow.share.parser.InstagramUrlType
import kotlinx.coroutines.launch

class ShareReceiverActivity : AppCompatActivity() {

    private lateinit var binding: ActivityShareReceiverBinding
    private lateinit var tokenStorage: TokenStorage
    private lateinit var authRepository: AuthRepository
    private lateinit var leadRepository: LeadRepository

    private val loginLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK && tokenStorage.isLoggedIn()) {
            checkDuplicateInBackground()
        } else if (!tokenStorage.isLoggedIn()) {
            showError("Please sign in to save leads to TeamFlow.")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityShareReceiverBinding.inflate(layoutInflater)
        setContentView(binding.root)

        tokenStorage = TokenStorage(this)
        val api = ApiClient.create(tokenStorage)
        authRepository = AuthRepository(api, tokenStorage)
        leadRepository = LeadRepository(api, tokenStorage)

        setupStatusSpinner()
        handleIncomingIntent(intent)

        binding.btnCancel.setOnClickListener { finish() }
        binding.btnSaveLead.setOnClickListener { saveLead() }

        if (!tokenStorage.isLoggedIn()) {
            launchLogin()
        } else {
            verifySessionAndCheckDuplicate()
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
        if (tokenStorage.isLoggedIn()) {
            checkDuplicateInBackground()
        }
    }

    private fun setupStatusSpinner() {
        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            LEAD_STATUSES
        )
        binding.spinnerStatus.adapter = adapter
    }

    private fun handleIncomingIntent(incoming: Intent?) {
        val sharedText = if (incoming?.action == Intent.ACTION_SEND && incoming.type == "text/plain") {
            val text = incoming.getStringExtra(Intent.EXTRA_TEXT)
            val subject = incoming.getStringExtra(Intent.EXTRA_SUBJECT)
            listOfNotNull(subject, text).joinToString(" ").trim()
        } else {
            ""
        }

        if (sharedText.isEmpty() && incoming?.action != Intent.ACTION_SEND) {
            binding.tvUrlTypeSubtitle.text = "Paste an Instagram Reel or Profile URL"
            return
        }

        val parsed = InstagramShareParser.parse(sharedText)
        if (!parsed.isValid) {
            showError(parsed.errorMessage ?: "Invalid shared Instagram content.")
            binding.etSharedUrl.setText(sharedText)
            return
        }

        hideBanner()
        binding.etSharedUrl.setText(parsed.sharedUrl)
        binding.etProfileUrl.setText(parsed.creatorProfileUrl.orEmpty())

        binding.tvUrlTypeSubtitle.text = when (parsed.urlType) {
            InstagramUrlType.REEL -> "Instagram Reel detected · Source: Instagram"
            InstagramUrlType.PROFILE -> "Instagram Profile detected · Source: Instagram"
            InstagramUrlType.POST -> "Instagram Post detected · Source: Instagram"
            InstagramUrlType.OTHER -> "Instagram Link detected · Source: Instagram"
        }

        val defaultContact = parsed.suggestedUsername?.let { "@$it" } ?: "Instagram Lead"
        if (binding.etContactName.text.isNullOrBlank()) {
            binding.etContactName.setText(defaultContact)
        }
    }

    private fun verifySessionAndCheckDuplicate() {
        lifecycleScope.launch {
            val session = authRepository.verifySession()
            if (session.isFailure) {
                launchLogin()
            } else {
                checkDuplicateInBackground()
            }
        }
    }

    private fun checkDuplicateInBackground() {
        val sharedUrl = binding.etSharedUrl.text?.toString().orEmpty().trim()
        val profileUrl = binding.etProfileUrl.text?.toString()?.trim()?.takeIf { it.isNotEmpty() }
        if (sharedUrl.isEmpty()) return

        lifecycleScope.launch {
            val existing = leadRepository.findPotentialDuplicate(sharedUrl, profileUrl)
            if (existing != null) {
                binding.tvDuplicateBanner.text =
                    "Possible duplicate found: ${existing.leadId} (${existing.contactName}). Review before saving."
                binding.tvDuplicateBanner.visibility = View.VISIBLE
            } else {
                binding.tvDuplicateBanner.visibility = View.GONE
            }
        }
    }

    private fun saveLead() {
        if (!tokenStorage.isLoggedIn()) {
            launchLogin()
            return
        }

        val sharedUrl = binding.etSharedUrl.text?.toString().orEmpty().trim()
        val profileUrl = binding.etProfileUrl.text?.toString().orEmpty().trim()
        val contactName = binding.etContactName.text?.toString().orEmpty().trim()

        if (!InstagramShareParser.isValidInstagramUrl(sharedUrl)) {
            showError("Please enter a valid Instagram Reel or Profile URL.")
            return
        }
        if (contactName.isEmpty()) {
            showError("Contact Name is required.")
            return
        }

        val formattedNotes = buildString {
            append("Shared Instagram URL: ").append(sharedUrl)
            if (profileUrl.isNotEmpty()) {
                append("\nCreator Profile URL: ").append(profileUrl)
            }
            val extra = binding.etNotes.text?.toString().orEmpty().trim()
            if (extra.isNotEmpty()) {
                append("\n\n").append(extra)
            }
        }

        val request = CreateLeadRequest(
            contactName = contactName,
            companyName = binding.etCompanyName.text?.toString().orEmpty().trim(),
            email = binding.etEmail.text?.toString().orEmpty().trim(),
            phone = binding.etPhone.text?.toString().orEmpty().trim(),
            source = "Instagram",
            serviceRequested = binding.etServiceRequested.text?.toString().orEmpty().trim(),
            status = binding.spinnerStatus.selectedItem?.toString() ?: "New Lead",
            notes = formattedNotes
        )

        setSaving(true)
        hideBanner()
        lifecycleScope.launch {
            val result = leadRepository.createLead(request)
            setSaving(false)
            result.onSuccess { created ->
                showSuccess("Saved ${created.leadId} (${created.contactName}) to TeamFlow CRM!")
                binding.btnSaveLead.isEnabled = false
            }.onFailure { err ->
                if (err is UnauthorizedException) {
                    launchLogin()
                } else {
                    showError(err.message ?: "Failed to save lead.")
                }
            }
        }
    }

    private fun launchLogin() {
        val intent = Intent(this, LoginActivity::class.java).apply {
            putExtra(LoginActivity.EXTRA_RETURN_TO_SHARE, true)
        }
        loginLauncher.launch(intent)
    }

    private fun setSaving(saving: Boolean) {
        binding.progressSave.visibility = if (saving) View.VISIBLE else View.GONE
        binding.btnSaveLead.isEnabled = !saving
    }

    private fun showError(message: String) {
        binding.tvStatusBanner.text = message
        binding.tvStatusBanner.setBackgroundColor(ContextCompat.getColor(this, R.color.error_bg))
        binding.tvStatusBanner.setTextColor(ContextCompat.getColor(this, R.color.error_text))
        binding.tvStatusBanner.visibility = View.VISIBLE
    }

    private fun showSuccess(message: String) {
        binding.tvStatusBanner.text = message
        binding.tvStatusBanner.setBackgroundColor(ContextCompat.getColor(this, R.color.success_bg))
        binding.tvStatusBanner.setTextColor(ContextCompat.getColor(this, R.color.success_text))
        binding.tvStatusBanner.visibility = View.VISIBLE
    }

    private fun hideBanner() {
        binding.tvStatusBanner.visibility = View.GONE
    }

    companion object {
        private val LEAD_STATUSES = listOf(
            "New Lead",
            "Contacted",
            "Interested",
            "Follow Up",
            "Negotiation"
        )
    }
}
